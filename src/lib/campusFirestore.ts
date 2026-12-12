import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db } from './firebase';
import { handleFirestoreError, OperationType } from './firestoreError';
import {
  AVATARS,
  AnnouncementItem,
  AssignmentItem,
  CalendarEvent,
  ChecklistTask,
  ClubAnnouncement,
  ClubItem,
  ClubMessage,
  ClubSubGroup,
  ConversationItem,
  DirectMessage,
  INSTITUTIONS,
  NotificationItem,
  OpportunityItem,
  PageRoute,
  ResourceItem,
  SubjectItem,
  ThemeMode,
  TimetableSlot,
  UserProfile,
} from '../data/campusData';

export interface PrivateAccountSettings {
  uid: string;
  email: string;
  institutionId: string;
  institutionLocked: boolean;
  accountType: 'student' | 'teacher';
  themeMode: ThemeMode;
  autoDarkAfter8pm: boolean;
  showProfileInDirectory: boolean;
  allowDirectMessages: boolean;
  emailNotifications: boolean;
  savedOpportunityIds: string[];
}

export interface VerificationRecord {
  id: string;
  studentUid: string;
  studentName: string;
  program: string;
  submittedLabel: string;
  status: 'pending' | 'approved' | 'rejected';
  rollNumber?: string;
  hasIdCard?: boolean;
  idCardName?: string;
  idCardMime?: string;
  idCardSize?: number;
}

export interface ConnectionRecord {
  id: string;
  fromUid: string;
  toUid: string;
  participantUids: string[];
  status: 'pending' | 'connected';
}

export interface AdminEntry {
  uid: string;
  institutionId: string;
  name: string;
  email: string;
  department: string;
  designation: string;
  employeeId: string;
  grantedBy: string;
}

export interface AdminRequestRecord {
  uid: string;
  institutionId: string;
  name: string;
  email: string;
  department: string;
  designation: string;
  employeeId: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewedBy: string;
}

export const MAX_RESOURCE_FILE_BYTES = 512000; // 500 KB raw (~685 KB base64)

export const ALLOWED_RESOURCE_MIMES = [
  'application/pdf',
  'text/plain',
  'text/markdown',
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/zip',
] as const;

export const RESOURCE_FILE_ACCEPT =
  '.pdf,.png,.jpg,.jpeg,.webp,.txt,.md,.doc,.docx,.ppt,.pptx,.zip';

export const ALLOWED_ID_CARD_MIMES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const ID_CARD_FILE_ACCEPT = '.pdf,.jpg,.jpeg,.png,.webp';

const ID_CARD_EXT_TO_MIME: Record<string, (typeof ALLOWED_ID_CARD_MIMES)[number]> = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

const EXT_TO_MIME: Record<string, (typeof ALLOWED_RESOURCE_MIMES)[number]> = {
  pdf: 'application/pdf',
  txt: 'text/plain',
  md: 'text/markdown',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  zip: 'application/zip',
};

export interface ResourceAttachmentPayload {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  base64Data: string;
}

export function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  return kb < 10 ? `${kb.toFixed(1)} KB` : `${Math.round(kb)} KB`;
}

export function isInlinePreviewableMime(mimeType?: string): boolean {
  return (
    mimeType === 'application/pdf' ||
    mimeType === 'image/png' ||
    mimeType === 'image/jpeg' ||
    mimeType === 'image/webp'
  );
}

export async function readFileAsResourceAttachment(
  file: File
): Promise<ResourceAttachmentPayload> {
  if (!file || file.size <= 0) {
    throw new Error('Selected file is empty.');
  }
  if (file.size > MAX_RESOURCE_FILE_BYTES) {
    throw new Error('File exceeds the 500 KB upload limit. Please compress the file and try again.');
  }

  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const detectedMime =
    file.type && (ALLOWED_RESOURCE_MIMES as readonly string[]).includes(file.type)
      ? file.type
      : EXT_TO_MIME[ext];

  if (!detectedMime || !(ALLOWED_RESOURCE_MIMES as readonly string[]).includes(detectedMime)) {
    throw new Error(
      'Unsupported file type. Allowed formats: PDF, PNG, JPG, WEBP, TXT, MD, DOC/DOCX, PPT/PPTX, ZIP.'
    );
  }

  const base64Data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      if (commaIdx === -1) {
        reject(new Error('Could not read file contents.'));
        return;
      }
      resolve(result.slice(commaIdx + 1));
    };
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });

  if (!base64Data || base64Data.length > 720000) {
    throw new Error('Encoded file is too large to store. Please choose a file under 500 KB.');
  }

  return {
    fileName: clampStr(file.name, 140, 'attachment'),
    mimeType: detectedMime,
    sizeBytes: file.size,
    base64Data,
  };
}

export async function readFileAsIdCardAttachment(
  file: File
): Promise<ResourceAttachmentPayload> {
  if (!file || file.size <= 0) {
    throw new Error('Selected ID card file is empty.');
  }
  if (file.size > MAX_RESOURCE_FILE_BYTES) {
    throw new Error('ID card file exceeds the 500 KB limit. Please compress or resize it and try again.');
  }

  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const detectedMime =
    file.type && (ALLOWED_ID_CARD_MIMES as readonly string[]).includes(file.type)
      ? file.type
      : ID_CARD_EXT_TO_MIME[ext];

  if (!detectedMime || !(ALLOWED_ID_CARD_MIMES as readonly string[]).includes(detectedMime)) {
    throw new Error('Unsupported ID card format. Please upload a PDF, JPG, PNG, or WEBP file.');
  }

  const base64Data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      if (commaIdx === -1) {
        reject(new Error('Could not read selected ID card file.'));
        return;
      }
      resolve(result.slice(commaIdx + 1));
    };
    reader.onerror = () => reject(new Error('Failed to read selected ID card file.'));
    reader.readAsDataURL(file);
  });

  if (!base64Data || base64Data.length > 720000) {
    throw new Error('Encoded ID card file is too large. Please upload a file under 500 KB.');
  }

  return {
    fileName: clampStr(file.name, 140, 'student-id'),
    mimeType: detectedMime,
    sizeBytes: file.size,
    base64Data,
  };
}

export function attachmentToBlobUrl(attachment: ResourceAttachmentPayload): string {
  const binaryStr = window.atob(attachment.base64Data);
  const bytes = new Uint8Array(binaryStr.length);
  for (let i = 0; i < binaryStr.length; i += 1) {
    bytes[i] = binaryStr.charCodeAt(i);
  }
  const safeMime = (ALLOWED_RESOURCE_MIMES as readonly string[]).includes(attachment.mimeType)
    ? attachment.mimeType
    : 'application/octet-stream';
  const blob = new Blob([bytes], { type: safeMime });
  return URL.createObjectURL(blob);
}

export function triggerAttachmentDownload(attachment: ResourceAttachmentPayload): void {
  const url = attachmentToBlobUrl(attachment);
  const link = document.createElement('a');
  link.href = url;
  link.download = attachment.fileName || 'resource-file';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function uniCol(institutionId: string, ...segments: string[]) {
  return collection(db, 'universities', institutionId, ...(segments as [string, ...string[]]));
}

function uniDoc(institutionId: string, ...segments: string[]) {
  return doc(db, 'universities', institutionId, ...(segments as [string, ...string[]]));
}

export function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function makeConnectionPairId(uidA: string, uidB: string): string {
  return uidA < uidB ? `${uidA}__${uidB}` : `${uidB}__${uidA}`;
}

function clampStr(value: string | undefined | null, maxLen: number, fallback = ''): string {
  const cleaned = (value ?? fallback).trim();
  return cleaned.length > maxLen ? cleaned.slice(0, maxLen) : cleaned;
}

function isPermissionDeniedError(err: unknown): boolean {
  const code = (err as { code?: string })?.code || '';
  const msg = err instanceof Error ? err.message.toLowerCase() : '';
  return code === 'permission-denied' || msg.includes('missing or insufficient permissions');
}

function clampSafeUrl(value: string | undefined | null, maxLen = 500): string {
  const cleaned = (value ?? '').trim();
  if (!cleaned || cleaned.length > maxLen) return '';
  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol !== 'https:') return '';
    return cleaned;
  } catch {
    return '';
  }
}

function makeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'US';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (val && typeof val === 'object' && 'seconds' in val) {
    return Number((val as { seconds: number }).seconds) * 1000;
  }
  return 0;
}

// ---- Stage 1: Private Account Bootstrap (Cross-University Identity & Tenant Lock) ----

export async function ensureUserPrivateAccount(
  user: User,
  isSuperAdmin: boolean
): Promise<{
  privateAccount: PrivateAccountSettings;
  isFirstTimeAccount: boolean;
}> {
  const uid = user.uid;
  const email = clampStr(user.email || `${uid}@campus.edu`, 160);
  const privateRef = doc(db, 'users', uid, 'private', 'account');

  let privateSnap;
  try {
    privateSnap = await getDoc(privateRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}/private/account`);
  }

  if (!privateSnap.exists()) {
    const newPrivatePayload = {
      uid,
      email,
      institutionId: 'bcet',
      institutionLocked: false,
      accountType: isSuperAdmin ? ('teacher' as const) : ('student' as const),
      themeMode: 'light' as ThemeMode,
      autoDarkAfter8pm: true,
      showProfileInDirectory: true,
      allowDirectMessages: false,
      emailNotifications: true,
      savedOpportunityIds: [] as string[],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const starterTaskRef = doc(db, 'users', uid, 'tasks', 'starter_task_1');
    const starterNotifRef = doc(db, 'users', uid, 'notifications', 'starter_notif_1');
    try {
      const batch = writeBatch(db);
      batch.set(privateRef, newPrivatePayload);
      batch.set(starterTaskRef, {
        ownerUid: uid,
        label: 'Review semester syllabus and connect with classmates',
        done: false,
        badge: 'Starter task',
        badgeVariant: 'info',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(starterNotifRef, {
        recipientUid: uid,
        icon: 'verified',
        iconVariant: 'success',
        title: 'Welcome to your isolated Unisphere university workspace',
        meta: 'Workspace ready • Just now',
        unread: true,
        targetRoute: 'dashboard',
        memberId: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${uid}/private/account`);
    }

    return {
      isFirstTimeAccount: true,
      privateAccount: {
        uid,
        email,
        institutionId: 'bcet',
        institutionLocked: false,
        accountType: isSuperAdmin ? 'teacher' : 'student',
        themeMode: 'light',
        autoDarkAfter8pm: true,
        showProfileInDirectory: true,
        allowDirectMessages: false,
        emailNotifications: true,
        savedOpportunityIds: [],
      },
    };
  }

  const d = privateSnap.data();
  const validInst = d.institutionId === 'nitd' ? 'nitd' : 'bcet';
  const hasNewFields =
    typeof d.institutionLocked === 'boolean' &&
    (d.accountType === 'student' || d.accountType === 'teacher');

  const accountType: 'student' | 'teacher' = isSuperAdmin
    ? 'teacher'
    : d.accountType === 'teacher'
      ? 'teacher'
      : 'student';
  const institutionLocked = typeof d.institutionLocked === 'boolean' ? d.institutionLocked : false;

  // Seamlessly migrate legacy private account docs missing institutionLocked/accountType
  if (!hasNewFields) {
    try {
      await setDoc(privateRef, {
        uid,
        email: String(d.email || email),
        institutionId: validInst,
        institutionLocked,
        accountType,
        themeMode: (d.themeMode as ThemeMode) || 'light',
        autoDarkAfter8pm: Boolean(d.autoDarkAfter8pm ?? true),
        showProfileInDirectory: Boolean(d.showProfileInDirectory ?? true),
        allowDirectMessages: Boolean(d.allowDirectMessages ?? false),
        emailNotifications: Boolean(d.emailNotifications ?? true),
        savedOpportunityIds: Array.isArray(d.savedOpportunityIds)
          ? d.savedOpportunityIds.map(String).slice(0, 50)
          : [],
        createdAt: d.createdAt instanceof Timestamp ? d.createdAt : serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/private/account`);
    }
  }

  return {
    isFirstTimeAccount: false,
    privateAccount: {
      uid: String(d.uid || uid),
      email: String(d.email || email),
      institutionId: validInst,
      institutionLocked,
      accountType,
      themeMode: (d.themeMode as ThemeMode) || 'light',
      autoDarkAfter8pm: Boolean(d.autoDarkAfter8pm ?? true),
      showProfileInDirectory: Boolean(d.showProfileInDirectory ?? true),
      allowDirectMessages: Boolean(d.allowDirectMessages ?? false),
      emailNotifications: Boolean(d.emailNotifications ?? true),
      savedOpportunityIds: Array.isArray(d.savedOpportunityIds) ? d.savedOpportunityIds.map(String) : [],
    },
  };
}

export function subscribePrivateAccount(
  uid: string,
  fallbackEmail: string,
  isSuperAdmin: boolean,
  onData: (account: PrivateAccountSettings | null) => void
) {
  return onSnapshot(
    doc(db, 'users', uid, 'private', 'account'),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const d = snap.data();
      const validInst = d.institutionId === 'nitd' ? 'nitd' : 'bcet';
      const accountType: 'student' | 'teacher' = isSuperAdmin
        ? 'teacher'
        : d.accountType === 'teacher'
          ? 'teacher'
          : 'student';
      onData({
        uid: String(d.uid || uid),
        email: String(d.email || fallbackEmail),
        institutionId: validInst,
        institutionLocked: typeof d.institutionLocked === 'boolean' ? d.institutionLocked : false,
        accountType,
        themeMode: (d.themeMode as ThemeMode) || 'light',
        autoDarkAfter8pm: Boolean(d.autoDarkAfter8pm ?? true),
        showProfileInDirectory: Boolean(d.showProfileInDirectory ?? true),
        allowDirectMessages: Boolean(d.allowDirectMessages ?? false),
        emailNotifications: Boolean(d.emailNotifications ?? true),
        savedOpportunityIds: Array.isArray(d.savedOpportunityIds)
          ? d.savedOpportunityIds.map(String)
          : [],
      });
    },
    (err) => {
      if (isPermissionDeniedError(err)) {
        onData(null);
        return;
      }
      handleFirestoreError(err, OperationType.GET, `users/${uid}/private/account`);
    }
  );
}

// ---- Stage 2: University-Scoped Profile Bootstrap ----

export async function getOrCreateUniversityProfile(
  institutionId: string,
  user: User,
  opts: { isAdmin: boolean; autoCreate: boolean; roleOverride?: 'Student' | 'Faculty' | 'Alumni' }
): Promise<{ profile: UserProfile | null; created: boolean }> {
  const uid = user.uid;
  const profileRef = uniDoc(institutionId, 'profiles', uid);
  const instInfo = INSTITUTIONS.find((i) => i.id === institutionId) ?? INSTITUTIONS[0];

  let snap;
  try {
    snap = await getDoc(profileRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `universities/${institutionId}/profiles/${uid}`);
  }

  if (snap.exists()) {
    return { profile: mapProfileDoc(snap.id, snap.data()), created: false };
  }

  if (!opts.autoCreate) {
    return { profile: null, created: false };
  }

  const displayName = clampStr(user.displayName || user.email?.split('@')[0] || 'Campus Member', 80);
  const initials = makeInitials(displayName);
  const avatarUrl = clampSafeUrl(user.photoURL, 500);
  const role: 'Student' | 'Faculty' | 'Alumni' = opts.roleOverride ?? (opts.isAdmin ? 'Faculty' : 'Student');
  const subtitle =
    role === 'Faculty'
      ? `Faculty Administrator • Computer Science & Engineering • ${instInfo.shortName}`
      : `B.Tech Computer Science & Engineering • 3rd Year (Sem 5) • ${instInfo.shortName}`;

  const payload = {
    uid,
    visibility: 'campus' as const,
    institutionId,
    name: displayName,
    initials,
    avatarUrl,
    department: 'Computer Science & Engineering (CSE)',
    departmentCode: 'CSE',
    program: role === 'Faculty' ? 'Faculty' : 'B.Tech',
    admissionYear: '2024',
    currentYear: role === 'Faculty' ? 'Faculty' : '3rd Year',
    semester: role === 'Faculty' ? 'Administration' : 'Semester 5',
    role,
    subtitle,
    verified: opts.isAdmin,
    bio:
      role === 'Faculty'
        ? `Campus faculty administrator at ${instInfo.fullName}.`
        : `Member at ${instInfo.fullName}. Edit your bio, skills, and projects from My Profile.`,
    skills: role === 'Faculty' ? ['Academic Administration', 'Mentorship'] : ['TypeScript'],
    clubs: [],
    projects: [],
    onboarded: opts.isAdmin,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(profileRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `universities/${institutionId}/profiles/${uid}`);
  }

  return {
    created: true,
    profile: {
      id: uid,
      name: payload.name,
      initials: payload.initials,
      avatarUrl: payload.avatarUrl || undefined,
      department: payload.department,
      departmentCode: payload.departmentCode,
      program: payload.program,
      admissionYear: payload.admissionYear,
      currentYear: payload.currentYear,
      semester: payload.semester,
      role: payload.role,
      subtitle: payload.subtitle,
      verified: payload.verified,
      bio: payload.bio,
      skills: payload.skills,
      clubs: payload.clubs,
      mutualConnections: 0,
      totalConnections: 0,
      connectionStatus: 'connected',
      connectionDirection: 'connected',
      projects: [],
      onboarded: payload.onboarded,
      institutionId,
    },
  };
}

// ---- Per-University Guarded One-Time 1-Example-Per-Space Seed (University Admin Only) ----

export async function seedOneExampleCampusData(
  institutionId: string,
  adminUser: User
): Promise<boolean> {
  const bootstrapRef = uniDoc(institutionId, 'system', 'bootstrap');
  try {
    const snap = await getDoc(bootstrapRef);
    if (snap.exists() && snap.data().seeded === true) {
      return false;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `universities/${institutionId}/system/bootstrap`);
  }

  const uid = adminUser.uid;
  const adminName = clampStr(adminUser.displayName || 'Campus Admin', 80);
  const adminAvatar = clampSafeUrl(adminUser.photoURL, 500);
  const isNit = institutionId === 'nitd';
  const instShort = isNit ? 'NIT DGP' : 'BCET';

  const examplePeerId = isNit ? 'example_ananya_roy' : 'example_priya_sen';
  const examplePeerName = isNit ? 'Ananya Roy' : 'Priya Sen';
  const examplePeerInitials = isNit ? 'AR' : 'PS';
  const examplePeerAvatar = isNit ? AVATARS.ananya : AVATARS.priya;
  const exampleClubId = isNit ? 'example_nit_coding_soc' : 'example_bcet_coding_club';
  const exampleClubName = isNit ? 'NIT Durgapur Coding Society' : 'BCET Coding Club';
  const examplePairId = makeConnectionPairId(uid, examplePeerId);

  try {
    // Batch 1: Top-level university documents + connected example peer relationship
    const parentsBatch = writeBatch(db);

    // 1. One example peer profile
    parentsBatch.set(uniDoc(institutionId, 'profiles', examplePeerId), {
      uid: examplePeerId,
      visibility: 'campus',
      institutionId,
      name: examplePeerName,
      initials: examplePeerInitials,
      avatarUrl: examplePeerAvatar,
      department: 'Computer Science & Engineering (CSE)',
      departmentCode: 'CSE',
      program: 'B.Tech',
      admissionYear: '2024',
      currentYear: '3rd Year',
      semester: 'Semester 5',
      role: 'Student',
      subtitle: `B.Tech Computer Science & Engineering • 3rd Year (Sem 5) • ${instShort}`,
      verified: true,
      bio: isNit
        ? 'Third-year CSE student at NIT Durgapur researching compiler optimization and systems programming.'
        : 'Third-year CSE student at BCET exploring distributed systems, database internals, and open-source TypeScript tooling.',
      skills: isNit ? ['C++', 'Compilers', 'Linux'] : ['TypeScript', 'PostgreSQL', 'Operating Systems'],
      clubs: [exampleClubName],
      projects: [
        {
          title: isNit ? 'LLVM Toy Optimizer' : 'CPU Scheduling Simulator (Round Robin)',
          tag: isNit ? 'CS-304' : 'CS-503',
          description: isNit
            ? 'Static control-flow graph analyzer and dead-code elimination pass.'
            : 'Interactive process queue visualizer with Gantt chart export.',
        },
      ],
      onboarded: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // 2. One example subject
    parentsBatch.set(uniDoc(institutionId, 'subjects', 'example_sub1'), {
      visibility: 'campus',
      code: isNit ? 'CS-301' : 'CS-501',
      name: isNit ? 'Design & Analysis of Algorithms' : 'Database Management Systems',
      instructor: isNit ? 'Prof. R. Sengupta' : 'Prof. S. Mukherjee',
      credits: 4,
      semester: 'Semester 5 (Current)',
      actionLabel: 'View notes & PYQs →',
      targetRoute: 'resources',
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // 3. One example timetable slot
    parentsBatch.set(uniDoc(institutionId, 'timetableSlots', 'example_tt1'), {
      visibility: 'campus',
      time: '09:30 – 10:30',
      code: isNit ? 'CS-301' : 'CS-501',
      title: isNit
        ? 'CS-301 • Design & Analysis of Algorithms'
        : 'CS-501 • Database Management Systems',
      meta: isNit ? 'Prof. R. Sengupta • MAB-201' : 'Prof. S. Mukherjee • Room B-204',
      status: 'In progress',
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // 4. One example assignment
    parentsBatch.set(uniDoc(institutionId, 'assignments', 'example_asg1'), {
      visibility: 'campus',
      title: isNit ? 'Dynamic Programming Lab Set 4' : 'CPU Scheduling Simulator (Round Robin)',
      course: isNit
        ? 'CS-301 Algorithms • Individual Submission'
        : 'CS-503 Operating Systems • Group Submission',
      dueLabel: 'Dec 11',
      urgency: 'info',
      icon: 'code',
      hasTaskProgress: true,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // 5. One example campus announcement
    parentsBatch.set(uniDoc(institutionId, 'announcements', 'example_ann1'), {
      visibility: 'campus',
      category: 'Campus',
      variant: 'soft-blue',
      timeLabel: 'Today',
      title: isNit
        ? 'NIT Durgapur Winter Research & Systems Symposium'
        : 'BCET Robotics & IoT Guild: Winter Hardware Sprint',
      body: isNit
        ? 'Abstract submissions for undergraduate systems projects are open through Friday at the Main Academic Building.'
        : 'Team registrations are open for 2nd and 3rd year students. Orientation takes place Friday at Seminar Hall 1.',
      authorUid: uid,
      authorName: adminName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // 6. One example calendar event
    parentsBatch.set(uniDoc(institutionId, 'calendarEvents', 'example_ev1'), {
      ownerUid: uid,
      scope: 'campus',
      dayKey: 'mon7',
      dayNumber: 7,
      category: 'Classes',
      time: '09:30 AM',
      title: isNit ? 'CS-301 Algorithms Lecture' : 'CS-501 DBMS Lecture',
      location: isNit ? 'MAB-201' : 'Room B-204',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // 7. One example resource
    parentsBatch.set(uniDoc(institutionId, 'resources', 'example_res1'), {
      title: isNit
        ? 'CS-301 Algorithms Previous-Year Question Bank (2021–2024)'
        : 'CS-501 DBMS Previous-Year Question Set (2021–2024)',
      meta: `3rd Year • CSE • Sem 5 • Published by ${instShort} Admin`,
      year: '3rd Year',
      type: 'PYQs',
      badgeType: 'PYQ',
      status: 'approved',
      statusLabel: 'Approved',
      statusVariant: 'success',
      icon: 'picture_as_pdf',
      courseCode: isNit ? 'CS-301' : 'CS-501',
      summary: 'Compiled university exam question papers with unit-wise index and marking scheme highlights.',
      uploaderUid: uid,
      uploaderName: adminName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // 8. One example club (parent doc)
    parentsBatch.set(uniDoc(institutionId, 'clubs', exampleClubId), {
      visibility: 'campus',
      name: exampleClubName,
      icon: 'terminal',
      category: 'Technical Society',
      meta: '1 member • 1 group',
      description: `Official ${instShort} coding community for DSA prep, open-source sprints, and campus hackathons.`,
      memberCount: 1,
      groupCount: 1,
      leadManager: adminName,
      managerUid: uid,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // 9. One example opportunity
    parentsBatch.set(uniDoc(institutionId, 'opportunities', 'example_opp1'), {
      visibility: 'campus',
      category: 'Hackathon',
      closesLabel: 'Closes Dec 18',
      title: isNit ? 'NIT DGP Open-Source Winter Build' : 'BCET Campus Buildathon 2026',
      description: '36-hour team challenge focused on civic tech, campus utilities, and developer tools.',
      organizer: `${exampleClubName}`,
      location: `${instShort} • Hybrid`,
      requirements: ['Team of 2–4 students', 'Working prototype demo'],
      authorUid: uid,
      authorName: adminName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // 10. One example verification request
    parentsBatch.set(uniDoc(institutionId, 'verifications', 'example_ver1'), {
      studentUid: isNit ? 'example_nit_student' : 'example_soham_dey',
      studentName: isNit ? 'Rohan Verma' : 'Soham Dey',
      program: `B.Tech CSE (Sem 5) • ${instShort}`,
      submittedLabel: 'College ID uploaded • Pending verification',
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // 11. One connected example peer relationship (satisfies connection-gated messaging rule!)
    parentsBatch.set(uniDoc(institutionId, 'connections', examplePairId), {
      fromUid: uid,
      toUid: examplePeerId,
      participantUids: [uid, examplePeerId],
      status: 'connected',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await parentsBatch.commit();

    // Batch 2: Club child docs + official club announcement + connection-gated conversation
    const childrenBatch = writeBatch(db);

    childrenBatch.set(uniDoc(institutionId, 'clubs', exampleClubId, 'members', uid), {
      uid,
      clubId: exampleClubId,
      name: adminName,
      role: 'manager',
      joinedAt: serverTimestamp(),
    });

    childrenBatch.set(uniDoc(institutionId, 'clubs', exampleClubId, 'subgroups', 'example_dsa_prep'), {
      clubId: exampleClubId,
      initials: 'DS',
      name: 'DSA & Interview Prep',
      preview: 'Welcome to DSA & Interview Prep!',
      memberCount: 1,
      membersSummary: `1 member • ${adminName}`,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    childrenBatch.set(
      uniDoc(institutionId, 'clubs', exampleClubId, 'announcements', 'example_club_ann1'),
      {
        clubId: exampleClubId,
        title: `Welcome to ${exampleClubName}`,
        body: 'Weekly practice sheets and mock interview schedules will be posted here by your Student Manager. Join the sub-groups below to collaborate with peers.',
        authorUid: uid,
        authorName: adminName,
        authorRole: 'Student Manager',
        timeLabel: 'Today',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }
    );

    childrenBatch.set(uniDoc(institutionId, 'conversations', 'example_conv1'), {
      name: examplePeerName,
      initials: examplePeerInitials,
      avatarUrl: examplePeerAvatar,
      subtitle: `B.Tech CSE • 3rd Year (Sem 5) • ${instShort}`,
      lastMessage: 'All unit tests passed! Ready to review the report.',
      lastTime: '11:08 AM',
      isGroup: false,
      connectionPairId: examplePairId,
      participantUids: [uid, examplePeerId],
      memberSummaries: [
        { name: adminName, initials: makeInitials(adminName), avatarUrl: adminAvatar },
        { name: examplePeerName, initials: examplePeerInitials, avatarUrl: examplePeerAvatar },
      ],
      sharedFiles: [{ name: 'lab_report_v2.pdf', targetRoute: 'task' }],
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await childrenBatch.commit();

    // Batch 3: Grandchild messages + bootstrap sentinel
    const leafBatch = writeBatch(db);

    leafBatch.set(
      uniDoc(institutionId, 'clubs', exampleClubId, 'subgroups', 'example_dsa_prep', 'messages', 'example_cm1'),
      {
        clubId: exampleClubId,
        groupId: 'example_dsa_prep',
        senderUid: uid,
        senderName: adminName,
        senderMeta: `${adminName} • Student Manager`,
        senderAvatar: adminAvatar,
        timeLabel: '10:00 AM',
        text: `Welcome to the ${exampleClubName} DSA & Interview Prep channel. Share practice problems and discussion notes here.`,
        attachmentName: '',
        attachmentMeta: '',
        createdAt: serverTimestamp(),
      }
    );

    leafBatch.set(uniDoc(institutionId, 'conversations', 'example_conv1', 'messages', 'example_dm1'), {
      conversationId: 'example_conv1',
      senderUid: uid,
      senderName: adminName,
      senderAvatar: adminAvatar,
      timeLabel: '11:08 AM',
      text: 'All unit tests passed! Ready to review the lab report.',
      createdAt: serverTimestamp(),
    });

    leafBatch.set(bootstrapRef, {
      seeded: true,
      seededBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await leafBatch.commit();
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `universities/${institutionId}/system/bootstrap`);
  }
}

// ---- Document Mappers ----

export function mapProfileDoc(id: string, d: Record<string, unknown>): UserProfile {
  return {
    id,
    name: String(d.name || 'Campus Member'),
    initials: String(d.initials || 'CM'),
    avatarUrl: d.avatarUrl ? String(d.avatarUrl) : undefined,
    department: String(d.department || 'Computer Science & Engineering (CSE)'),
    departmentCode: String(d.departmentCode || 'CSE'),
    program: String(d.program || 'B.Tech'),
    admissionYear: String(d.admissionYear || '2024'),
    currentYear: String(d.currentYear || '3rd Year'),
    semester: String(d.semester || 'Semester 5'),
    role: (d.role as UserProfile['role']) || 'Student',
    subtitle: String(d.subtitle || 'B.Tech • Campus'),
    verified: Boolean(d.verified),
    bio: String(d.bio || ''),
    skills: Array.isArray(d.skills) ? d.skills.map(String) : [],
    clubs: Array.isArray(d.clubs) ? d.clubs.map(String) : [],
    mutualConnections: 0,
    totalConnections: 0,
    connectionStatus: 'connect',
    connectionDirection: 'none',
    projects: Array.isArray(d.projects)
      ? (d.projects as Array<{ title: string; tag: string; description: string }>)
      : [],
    onboarded: Boolean(d.onboarded),
    institutionId: String(d.institutionId || 'bcet'),
  };
}

// ---- Admin Governance Subscriptions & Mutations ----

export function subscribeUniversityAdminRecord(
  institutionId: string,
  uid: string,
  onData: (record: AdminEntry | null) => void
) {
  return onSnapshot(
    uniDoc(institutionId, 'admins', uid),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const d = snap.data();
      onData({
        uid: String(d.uid || uid),
        institutionId: String(d.institutionId || institutionId),
        name: String(d.name || 'Campus Admin'),
        email: String(d.email || ''),
        department: String(d.department || ''),
        designation: String(d.designation || 'Faculty'),
        employeeId: String(d.employeeId || ''),
        grantedBy: String(d.grantedBy || ''),
      });
    },
    () => onData(null)
  );
}

export function subscribeOwnAdminRequest(
  institutionId: string,
  uid: string,
  onData: (record: AdminRequestRecord | null) => void
) {
  return onSnapshot(
    uniDoc(institutionId, 'adminRequests', uid),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const d = snap.data();
      onData({
        uid: String(d.uid || uid),
        institutionId: String(d.institutionId || institutionId),
        name: String(d.name || ''),
        email: String(d.email || ''),
        department: String(d.department || ''),
        designation: String(d.designation || ''),
        employeeId: String(d.employeeId || ''),
        status: (d.status as AdminRequestRecord['status']) || 'pending',
        reviewedBy: String(d.reviewedBy || ''),
      });
    },
    (err) => {
      if (isPermissionDeniedError(err)) {
        onData(null);
        return;
      }
      handleFirestoreError(err, OperationType.GET, `universities/${institutionId}/adminRequests/${uid}`);
    }
  );
}

export function subscribeUniversityAdminRequests(
  institutionId: string,
  onData: (items: AdminRequestRecord[]) => void
) {
  const q = query(uniCol(institutionId, 'adminRequests'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((docSnap) => {
          const d = docSnap.data();
          return {
            uid: String(d.uid || docSnap.id),
            institutionId: String(d.institutionId || institutionId),
            name: String(d.name || ''),
            email: String(d.email || ''),
            department: String(d.department || ''),
            designation: String(d.designation || ''),
            employeeId: String(d.employeeId || ''),
            status: (d.status as AdminRequestRecord['status']) || 'pending',
            reviewedBy: String(d.reviewedBy || ''),
            _ts: toMillis(d.updatedAt || d.createdAt),
          };
        })
        .sort((a, b) => b._ts - a._ts)
        .map(({ _ts: _, ...rest }) => rest);
      onData(list);
    },
    (err) => {
      if (isPermissionDeniedError(err)) {
        onData([]);
        return;
      }
      handleFirestoreError(err, OperationType.LIST, `universities/${institutionId}/adminRequests`);
    }
  );
}

export function subscribeUniversityAdmins(
  institutionId: string,
  onData: (items: AdminEntry[]) => void
) {
  const q = query(uniCol(institutionId, 'admins'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          uid: String(d.uid || docSnap.id),
          institutionId: String(d.institutionId || institutionId),
          name: String(d.name || 'Faculty Admin'),
          email: String(d.email || ''),
          department: String(d.department || ''),
          designation: String(d.designation || 'Faculty'),
          employeeId: String(d.employeeId || ''),
          grantedBy: String(d.grantedBy || ''),
        };
      });
      onData(list);
    },
    (err) => {
      if (isPermissionDeniedError(err)) {
        onData([]);
        return;
      }
      handleFirestoreError(err, OperationType.LIST, `universities/${institutionId}/admins`);
    }
  );
}

export async function submitAdminOnboardingRequest(
  institutionId: string,
  uid: string,
  input: {
    name: string;
    email: string;
    department: string;
    designation: string;
    employeeId: string;
  }
) {
  const reqRef = uniDoc(institutionId, 'adminRequests', uid);
  try {
    const existing = await getDoc(reqRef);
    if (existing.exists()) {
      await updateDoc(reqRef, {
        name: clampStr(input.name, 80),
        email: clampStr(input.email, 160),
        department: clampStr(input.department, 100),
        designation: clampStr(input.designation, 80),
        employeeId: clampStr(input.employeeId, 60),
        status: 'pending',
        reviewedBy: '',
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(reqRef, {
        uid,
        institutionId,
        name: clampStr(input.name, 80),
        email: clampStr(input.email, 160),
        department: clampStr(input.department, 100),
        designation: clampStr(input.designation, 80),
        employeeId: clampStr(input.employeeId, 60),
        status: 'pending',
        reviewedBy: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `universities/${institutionId}/adminRequests/${uid}`
    );
  }
}

export async function decideAdminRequest(
  institutionId: string,
  reviewerUid: string,
  req: AdminRequestRecord,
  decision: 'approved' | 'rejected'
) {
  const instInfo = INSTITUTIONS.find((i) => i.id === institutionId) ?? INSTITUTIONS[0];
  try {
    const batch = writeBatch(db);
    batch.update(uniDoc(institutionId, 'adminRequests', req.uid), {
      status: decision,
      reviewedBy: reviewerUid,
      updatedAt: serverTimestamp(),
    });

    if (decision === 'approved') {
      batch.set(uniDoc(institutionId, 'admins', req.uid), {
        uid: req.uid,
        institutionId,
        name: clampStr(req.name, 80),
        email: clampStr(req.email, 160),
        department: clampStr(req.department, 100),
        designation: clampStr(req.designation, 80),
        employeeId: clampStr(req.employeeId, 60),
        grantedBy: reviewerUid,
        createdAt: serverTimestamp(),
      });

      const profileRef = uniDoc(institutionId, 'profiles', req.uid);
      const profileSnap = await getDoc(profileRef);
      const deptCode = req.department.match(/\(([^)]+)\)/)?.[1] || 'CSE';
      if (profileSnap.exists()) {
        batch.update(profileRef, {
          role: 'Faculty',
          verified: true,
          department: clampStr(req.department, 100),
          departmentCode: clampStr(deptCode, 16),
          program: clampStr(req.designation, 40),
          currentYear: 'Faculty',
          semester: 'Administration',
          subtitle: clampStr(`${req.designation} • ${deptCode} • ${instInfo.shortName}`, 160),
          onboarded: true,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(profileRef, {
          uid: req.uid,
          visibility: 'campus',
          institutionId,
          name: clampStr(req.name, 80),
          initials: makeInitials(req.name),
          avatarUrl: '',
          department: clampStr(req.department, 100),
          departmentCode: clampStr(deptCode, 16),
          program: clampStr(req.designation, 40),
          admissionYear: '2024',
          currentYear: 'Faculty',
          semester: 'Administration',
          role: 'Faculty',
          subtitle: clampStr(`${req.designation} • ${deptCode} • ${instInfo.shortName}`, 160),
          verified: true,
          bio: `${req.designation} in ${req.department} at ${instInfo.fullName}.`,
          skills: ['Teaching', 'Academic Administration'],
          clubs: [],
          projects: [],
          onboarded: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      const notifId = makeSafeId('notif');
      batch.set(doc(db, 'users', req.uid, 'notifications', notifId), {
        recipientUid: req.uid,
        icon: 'admin_panel_settings',
        iconVariant: 'success',
        title: `Your Teacher / Admin access for ${instInfo.shortName} was approved`,
        meta: 'Admin Portal unlocked • Just now',
        unread: true,
        targetRoute: 'admin',
        memberId: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `universities/${institutionId}/adminRequests/${req.uid}`
    );
  }
}

export async function revokeUniversityAdmin(institutionId: string, targetUid: string) {
  const instInfo = INSTITUTIONS.find((i) => i.id === institutionId) ?? INSTITUTIONS[0];
  try {
    const batch = writeBatch(db);
    batch.delete(uniDoc(institutionId, 'admins', targetUid));

    const reqRef = uniDoc(institutionId, 'adminRequests', targetUid);
    const reqSnap = await getDoc(reqRef);
    if (reqSnap.exists()) {
      batch.delete(reqRef);
    }

    const profileRef = uniDoc(institutionId, 'profiles', targetUid);
    const profileSnap = await getDoc(profileRef);
    if (profileSnap.exists()) {
      const p = profileSnap.data();
      const deptCode = clampStr(String(p.departmentCode || 'CSE'), 16, 'CSE');
      batch.update(profileRef, {
        role: 'Student',
        verified: false,
        program: 'B.Tech',
        currentYear: '3rd Year',
        semester: 'Semester 5',
        subtitle: clampStr(`B.Tech ${deptCode} • 3rd Year (Sem 5) • ${instInfo.shortName}`, 160),
        updatedAt: serverTimestamp(),
      });
    }

    if (!targetUid.startsWith('example_')) {
      const notifId = makeSafeId('notif');
      batch.set(doc(db, 'users', targetUid, 'notifications', notifId), {
        recipientUid: targetUid,
        icon: 'admin_panel_settings',
        iconVariant: 'primary',
        title: `Your Teacher / Admin access for ${instInfo.shortName} was revoked`,
        meta: 'Campus Administration • Just now',
        unread: true,
        targetRoute: 'profile',
        memberId: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `universities/${institutionId}/admins/${targetUid}`
    );
  }
}

// ---- University-Isolated Live Subscriptions ----

export function subscribeCampusProfiles(
  institutionId: string,
  onData: (profiles: UserProfile[]) => void
) {
  const q = query(uniCol(institutionId, 'profiles'), where('visibility', '==', 'campus'), limit(60));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((docSnap) => mapProfileDoc(docSnap.id, docSnap.data())));
    },
    (err) => {
      if (isPermissionDeniedError(err)) {
        onData([]);
        return;
      }
      handleFirestoreError(err, OperationType.LIST, `universities/${institutionId}/profiles`);
    }
  );
}

export function subscribeSubjects(institutionId: string, onData: (items: SubjectItem[]) => void) {
  const q = query(uniCol(institutionId, 'subjects'), where('visibility', '==', 'campus'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            code: String(d.code || ''),
            name: String(d.name || ''),
            instructor: String(d.instructor || ''),
            credits: Number(d.credits || 3),
            semester: String(d.semester || 'Semester 5 (Current)'),
            actionLabel: String(d.actionLabel || 'View notes & PYQs →'),
            targetRoute: (d.targetRoute as PageRoute) || 'resources',
            _ts: toMillis(d.createdAt),
          };
        })
        .sort((a, b) => a._ts - b._ts)
        .map(({ _ts: _, ...rest }) => rest);
      onData(items);
    },
    (err) => {
      if (isPermissionDeniedError(err)) {
        onData([]);
        return;
      }
      handleFirestoreError(err, OperationType.LIST, `universities/${institutionId}/subjects`);
    }
  );
}

export function subscribeTimetableSlots(
  institutionId: string,
  onData: (items: TimetableSlot[]) => void
) {
  const q = query(
    uniCol(institutionId, 'timetableSlots'),
    where('visibility', '==', 'campus'),
    limit(30)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            time: String(d.time || ''),
            code: String(d.code || ''),
            title: String(d.title || ''),
            meta: String(d.meta || ''),
            status: (d.status as TimetableSlot['status']) || 'Up next',
            _ts: toMillis(d.createdAt),
          };
        })
        .sort((a, b) => a._ts - b._ts)
        .map(({ _ts: _, ...rest }) => rest);
      onData(items);
    },
    (err) => {
      if (isPermissionDeniedError(err)) {
        onData([]);
        return;
      }
      handleFirestoreError(err, OperationType.LIST, `universities/${institutionId}/timetableSlots`);
    }
  );
}

export function subscribeAssignments(
  institutionId: string,
  onData: (items: AssignmentItem[]) => void
) {
  const q = query(
    uniCol(institutionId, 'assignments'),
    where('visibility', '==', 'campus'),
    limit(30)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            title: String(d.title || ''),
            course: String(d.course || ''),
            dueLabel: String(d.dueLabel || ''),
            urgency: (d.urgency as AssignmentItem['urgency']) || 'info',
            icon: String(d.icon || 'assignment'),
            hasTaskProgress: Boolean(d.hasTaskProgress),
            _ts: toMillis(d.createdAt),
          };
        })
        .sort((a, b) => b._ts - a._ts)
        .map(({ _ts: _, ...rest }) => rest);
      onData(items);
    },
    (err) => {
      if (isPermissionDeniedError(err)) {
        onData([]);
        return;
      }
      handleFirestoreError(err, OperationType.LIST, `universities/${institutionId}/assignments`);
    }
  );
}

export function subscribeAnnouncements(
  institutionId: string,
  onData: (items: AnnouncementItem[]) => void
) {
  const q = query(
    uniCol(institutionId, 'announcements'),
    where('visibility', '==', 'campus'),
    limit(30)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            category: String(d.category || 'Campus'),
            variant: (d.variant as AnnouncementItem['variant']) || 'soft-blue',
            time: String(d.timeLabel || 'Today'),
            title: String(d.title || ''),
            body: String(d.body || ''),
            authorUid: String(d.authorUid || ''),
            _ts: toMillis(d.createdAt),
          };
        })
        .sort((a, b) => b._ts - a._ts)
        .map(({ _ts: _, ...rest }) => rest);
      onData(items);
    },
    (err) => {
      if (isPermissionDeniedError(err)) {
        onData([]);
        return;
      }
      handleFirestoreError(err, OperationType.LIST, `universities/${institutionId}/announcements`);
    }
  );
}

export function subscribeUserTasks(uid: string, onData: (items: ChecklistTask[]) => void) {
  const q = query(collection(db, 'users', uid, 'tasks'), orderBy('createdAt', 'asc'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            label: String(d.label || ''),
            done: Boolean(d.done),
            badge: String(d.badge || 'To do'),
            badgeVariant: (d.badgeVariant as ChecklistTask['badgeVariant']) || 'info',
          };
        })
      );
    },
    (err) => {
      if (isPermissionDeniedError(err)) {
        onData([]);
        return;
      }
      handleFirestoreError(err, OperationType.LIST, `users/${uid}/tasks`);
    }
  );
}

export function subscribeUserNotifications(uid: string, onData: (items: NotificationItem[]) => void) {
  const q = query(
    collection(db, 'users', uid, 'notifications'),
    orderBy('createdAt', 'desc'),
    limit(40)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            icon: String(d.icon || 'notifications'),
            iconVariant: (d.iconVariant as NotificationItem['iconVariant']) || 'primary',
            title: String(d.title || ''),
            meta: String(d.meta || ''),
            unread: Boolean(d.unread),
            targetRoute: (d.targetRoute as PageRoute) || 'dashboard',
            memberId: d.memberId ? String(d.memberId) : undefined,
          };
        })
      );
    },
    (err) => {
      if (isPermissionDeniedError(err)) {
        onData([]);
        return;
      }
      handleFirestoreError(err, OperationType.LIST, `users/${uid}/notifications`);
    }
  );
}

export function subscribeCalendarEvents(
  institutionId: string,
  uid: string,
  onData: (items: CalendarEvent[]) => void
) {
  let campusList: CalendarEvent[] = [];
  let personalList: CalendarEvent[] = [];

  const emit = () => {
    const map = new Map<string, CalendarEvent>();
    for (const item of [...campusList, ...personalList]) {
      map.set(item.id, item);
    }
    onData(Array.from(map.values()));
  };

  const mapEv = (docSnap: { id: string; data: () => Record<string, unknown> }): CalendarEvent => {
    const d = docSnap.data();
    return {
      id: docSnap.id,
      dayKey: (d.dayKey as CalendarEvent['dayKey']) || 'mon7',
      dayNumber: Number(d.dayNumber || 7),
      category: (d.category as CalendarEvent['category']) || 'Classes',
      time: String(d.time || '09:30 AM'),
      title: String(d.title || ''),
      location: d.location ? String(d.location) : undefined,
      ownerUid: String(d.ownerUid || ''),
      scope: (d.scope as 'campus' | 'personal') || 'personal',
    };
  };

  const unsubCampus = onSnapshot(
    query(uniCol(institutionId, 'calendarEvents'), where('scope', '==', 'campus'), limit(50)),
    (snap) => {
      campusList = snap.docs.map(mapEv);
      emit();
    },
    (err) => {
      if (isPermissionDeniedError(err)) {
        campusList = [];
        emit();
        return;
      }
      handleFirestoreError(err, OperationType.LIST, `universities/${institutionId}/calendarEvents`);
    }
  );

  const unsubPersonal = onSnapshot(
    query(uniCol(institutionId, 'calendarEvents'), where('ownerUid', '==', uid), limit(50)),
    (snap) => {
      personalList = snap.docs.map(mapEv);
      emit();
    },
    (err) => {
      if (isPermissionDeniedError(err)) {
        personalList = [];
        emit();
        return;
      }
      handleFirestoreError(err, OperationType.LIST, `universities/${institutionId}/calendarEvents`);
    }
  );

  return () => {
    unsubCampus();
    unsubPersonal();
  };
}

export function subscribeResources(
  institutionId: string,
  uid: string,
  isAdmin: boolean,
  onData: (items: ResourceItem[]) => void
) {
  const mapRes = (docSnap: { id: string; data: () => Record<string, unknown> }): ResourceItem & { _ts: number } => {
    const d = docSnap.data();
    return {
      id: docSnap.id,
      title: String(d.title || ''),
      meta: String(d.meta || ''),
      year: String(d.year || '3rd Year'),
      type: (d.type as ResourceItem['type']) || 'Notes',
      badgeType: String(d.badgeType || 'Notes'),
      status: (d.status as ResourceItem['status']) || 'approved',
      statusLabel: String(d.statusLabel || 'Approved'),
      statusVariant: (d.statusVariant as ResourceItem['statusVariant']) || 'success',
      icon: String(d.icon || 'description'),
      courseCode: String(d.courseCode || 'CS-501'),
      summary: String(d.summary || ''),
      uploaderUid: String(d.uploaderUid || ''),
      uploaderName: String(d.uploaderName || ''),
      hasAttachment: Boolean(d.hasAttachment),
      attachmentName: d.attachmentName ? String(d.attachmentName) : undefined,
      attachmentMime: d.attachmentMime ? String(d.attachmentMime) : undefined,
      attachmentSize: typeof d.attachmentSize === 'number' ? d.attachmentSize : undefined,
      _ts: toMillis(d.createdAt),
    };
  };

  if (isAdmin) {
    return onSnapshot(
      query(uniCol(institutionId, 'resources'), limit(80)),
      (snap) => {
        const list = snap.docs
          .map(mapRes)
          .sort((a, b) => b._ts - a._ts)
          .map(({ _ts: _, ...rest }) => rest);
        onData(list);
      },
      (err) => {
        if (isPermissionDeniedError(err)) {
          onData([]);
          return;
        }
        handleFirestoreError(err, OperationType.LIST, `universities/${institutionId}/resources`);
      }
    );
  }

  let publicRes: Array<ResourceItem & { _ts: number }> = [];
  let myRes: Array<ResourceItem & { _ts: number }> = [];
  const emit = () => {
    const map = new Map<string, ResourceItem & { _ts: number }>();
    for (const item of [...publicRes, ...myRes]) {
      map.set(item.id, item);
    }
    onData(
      Array.from(map.values())
        .sort((a, b) => b._ts - a._ts)
        .map(({ _ts: _, ...rest }) => rest)
    );
  };

  const unsubPub = onSnapshot(
    query(uniCol(institutionId, 'resources'), where('status', 'in', ['approved', 'published']), limit(60)),
    (snap) => {
      publicRes = snap.docs.map(mapRes);
      emit();
    },
    (err) => {
      if (isPermissionDeniedError(err)) {
        publicRes = [];
        emit();
        return;
      }
      handleFirestoreError(err, OperationType.LIST, `universities/${institutionId}/resources`);
    }
  );

  const unsubMine = onSnapshot(
    query(uniCol(institutionId, 'resources'), where('uploaderUid', '==', uid), limit(30)),
    (snap) => {
      myRes = snap.docs.map(mapRes);
      emit();
    },
    (err) => {
      if (isPermissionDeniedError(err)) {
        myRes = [];
        emit();
        return;
      }
      handleFirestoreError(err, OperationType.LIST, `universities/${institutionId}/resources`);
    }
  );

  return () => {
    unsubPub();
    unsubMine();
  };
}

export function subscribeClubs(
  institutionId: string,
  uid: string,
  onData: (items: ClubItem[]) => void
) {
  const q = query(uniCol(institutionId, 'clubs'), where('visibility', '==', 'campus'), limit(40));
  return onSnapshot(
    q,
    async (snap) => {
      const clubsRaw = snap.docs
        .map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            name: String(d.name || ''),
            icon: String(d.icon || 'groups'),
            category: String(d.category || 'Technical Society'),
            meta: String(d.meta || ''),
            description: String(d.description || ''),
            memberCount: Number(d.memberCount || 0),
            groupCount: Number(d.groupCount || 0),
            leadManager: String(d.leadManager || ''),
            managerUid: String(d.managerUid || ''),
            _ts: toMillis(d.createdAt),
          };
        })
        .sort((a, b) => b._ts - a._ts);

      const enriched: ClubItem[] = await Promise.all(
        clubsRaw.map(async ({ _ts: _, ...club }) => {
          let isJoined = club.managerUid === uid;
          if (!isJoined) {
            try {
              const memberSnap = await getDoc(
                uniDoc(institutionId, 'clubs', club.id, 'members', uid)
              );
              isJoined = memberSnap.exists();
            } catch {
              isJoined = false;
            }
          }
          return {
            ...club,
            status: isJoined ? 'joined' : 'join',
          };
        })
      );
      onData(enriched);
    },
    (err) => {
      if (isPermissionDeniedError(err)) {
        onData([]);
        return;
      }
      handleFirestoreError(err, OperationType.LIST, `universities/${institutionId}/clubs`);
    }
  );
}

export function subscribeClubAnnouncements(
  institutionId: string,
  clubId: string,
  onData: (items: ClubAnnouncement[]) => void
) {
  const q = query(
    uniCol(institutionId, 'clubs', clubId, 'announcements'),
    orderBy('createdAt', 'desc'),
    limit(40)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            clubId,
            title: String(d.title || 'Announcement'),
            body: String(d.body || ''),
            authorUid: String(d.authorUid || ''),
            authorName: String(d.authorName || 'Student Manager'),
            authorRole: (d.authorRole as ClubAnnouncement['authorRole']) || 'Student Manager',
            time: String(d.timeLabel || 'Just now'),
          };
        })
      );
    },
    (err) => {
      if (isPermissionDeniedError(err)) {
        onData([]);
        return;
      }
      handleFirestoreError(
        err,
        OperationType.LIST,
        `universities/${institutionId}/clubs/${clubId}/announcements`
      );
    }
  );
}

export function subscribeClubSubGroups(
  institutionId: string,
  clubId: string,
  onData: (items: ClubSubGroup[]) => void
) {
  const q = query(
    uniCol(institutionId, 'clubs', clubId, 'subgroups'),
    orderBy('createdAt', 'asc'),
    limit(40)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            initials: String(d.initials || 'CG'),
            name: String(d.name || ''),
            preview: String(d.preview || ''),
            unread: 0,
            memberCount: Number(d.memberCount || 1),
            membersSummary: String(d.membersSummary || ''),
          };
        })
      );
    },
    (err) => {
      if (isPermissionDeniedError(err)) {
        onData([]);
        return;
      }
      handleFirestoreError(
        err,
        OperationType.LIST,
        `universities/${institutionId}/clubs/${clubId}/subgroups`
      );
    }
  );
}

export function subscribeClubMessages(
  institutionId: string,
  clubId: string,
  groupId: string,
  currentUid: string,
  onData: (items: ClubMessage[]) => void
) {
  const q = query(
    uniCol(institutionId, 'clubs', clubId, 'subgroups', groupId, 'messages'),
    orderBy('createdAt', 'asc'),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((docSnap) => {
          const d = docSnap.data();
          const senderUid = String(d.senderUid || '');
          const attachmentName = String(d.attachmentName || '');
          const attachmentMeta = String(d.attachmentMeta || '');
          return {
            id: docSnap.id,
            groupId,
            senderName: String(d.senderName || 'Member'),
            senderMeta: d.senderMeta ? String(d.senderMeta) : undefined,
            senderAvatar: d.senderAvatar ? String(d.senderAvatar) : undefined,
            isMe: senderUid === currentUid,
            time: String(d.timeLabel || ''),
            text: String(d.text || ''),
            attachment: attachmentName ? { name: attachmentName, meta: attachmentMeta } : undefined,
          };
        })
      );
    },
    (err) => {
      if (isPermissionDeniedError(err)) {
        onData([]);
        return;
      }
      handleFirestoreError(
        err,
        OperationType.LIST,
        `universities/${institutionId}/clubs/${clubId}/subgroups/${groupId}/messages`
      );
    }
  );
}

export function subscribeConnections(
  institutionId: string,
  uid: string,
  onData: (items: ConnectionRecord[]) => void
) {
  const q = query(
    uniCol(institutionId, 'connections'),
    where('participantUids', 'array-contains', uid),
    limit(60)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            fromUid: String(d.fromUid || ''),
            toUid: String(d.toUid || ''),
            participantUids: Array.isArray(d.participantUids) ? d.participantUids.map(String) : [],
            status: (d.status as 'pending' | 'connected') || 'pending',
          };
        })
      );
    },
    (err) => {
      if (isPermissionDeniedError(err)) {
        onData([]);
        return;
      }
      handleFirestoreError(err, OperationType.LIST, `universities/${institutionId}/connections`);
    }
  );
}

export function subscribeConversations(
  institutionId: string,
  uid: string,
  onData: (items: ConversationItem[]) => void
) {
  const q = query(
    uniCol(institutionId, 'conversations'),
    where('participantUids', 'array-contains', uid),
    limit(40)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            name: String(d.name || 'Conversation'),
            initials: String(d.initials || 'CH'),
            avatarUrl: d.avatarUrl ? String(d.avatarUrl) : undefined,
            subtitle: String(d.subtitle || ''),
            lastMessage: String(d.lastMessage || ''),
            lastTime: String(d.lastTime || ''),
            unread: 0,
            isGroup: Boolean(d.isGroup),
            connectionPairId: d.connectionPairId ? String(d.connectionPairId) : undefined,
            members: Array.isArray(d.memberSummaries)
              ? (d.memberSummaries as ConversationItem['members'])
              : [],
            sharedFiles: Array.isArray(d.sharedFiles)
              ? (d.sharedFiles as ConversationItem['sharedFiles'])
              : [],
            participantUids: Array.isArray(d.participantUids) ? d.participantUids.map(String) : [],
            _ts: toMillis(d.updatedAt),
          };
        })
        .sort((a, b) => b._ts - a._ts)
        .map(({ _ts: _, ...rest }) => rest);
      onData(list);
    },
    (err) => {
      if (isPermissionDeniedError(err)) {
        onData([]);
        return;
      }
      handleFirestoreError(err, OperationType.LIST, `universities/${institutionId}/conversations`);
    }
  );
}

export function subscribeDirectMessages(
  institutionId: string,
  conversationId: string,
  currentUid: string,
  onData: (items: DirectMessage[]) => void
) {
  const q = query(
    uniCol(institutionId, 'conversations', conversationId, 'messages'),
    orderBy('createdAt', 'asc'),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            conversationId,
            senderName: String(d.senderName || 'Member'),
            senderAvatar: d.senderAvatar ? String(d.senderAvatar) : undefined,
            isMe: String(d.senderUid || '') === currentUid,
            time: String(d.timeLabel || ''),
            text: String(d.text || ''),
          };
        })
      );
    },
    (err) => {
      if (isPermissionDeniedError(err)) {
        onData([]);
        return;
      }
      handleFirestoreError(
        err,
        OperationType.LIST,
        `universities/${institutionId}/conversations/${conversationId}/messages`
      );
    }
  );
}

export function subscribeOpportunities(
  institutionId: string,
  savedIds: string[],
  onData: (items: OpportunityItem[]) => void
) {
  const savedSet = new Set(savedIds);
  const q = query(
    uniCol(institutionId, 'opportunities'),
    where('visibility', '==', 'campus'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            category: (d.category as OpportunityItem['category']) || 'Hackathon',
            closesLabel: String(d.closesLabel || 'Rolling'),
            title: String(d.title || ''),
            description: String(d.description || ''),
            saved: savedSet.has(docSnap.id),
            organizer: String(d.organizer || ''),
            location: String(d.location || ''),
            requirements: Array.isArray(d.requirements) ? d.requirements.map(String) : [],
            authorUid: String(d.authorUid || ''),
            authorName: String(d.authorName || ''),
            _ts: toMillis(d.createdAt),
          };
        })
        .sort((a, b) => b._ts - a._ts)
        .map(({ _ts: _, ...rest }) => rest);
      onData(list);
    },
    (err) => {
      if (isPermissionDeniedError(err)) {
        onData([]);
        return;
      }
      handleFirestoreError(err, OperationType.LIST, `universities/${institutionId}/opportunities`);
    }
  );
}

export function subscribeVerifications(
  institutionId: string,
  uid: string,
  isAdmin: boolean,
  onData: (items: VerificationRecord[]) => void
) {
  const q = isAdmin
    ? query(uniCol(institutionId, 'verifications'), limit(50))
    : query(uniCol(institutionId, 'verifications'), where('studentUid', '==', uid), limit(10));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            studentUid: String(d.studentUid || ''),
            studentName: String(d.studentName || ''),
            program: String(d.program || ''),
            submittedLabel: String(d.submittedLabel || ''),
            status: (d.status as VerificationRecord['status']) || 'pending',
            rollNumber: typeof d.rollNumber === 'string' ? d.rollNumber : '',
            hasIdCard: Boolean(d.hasIdCard),
            idCardName: typeof d.idCardName === 'string' ? d.idCardName : '',
            idCardMime: typeof d.idCardMime === 'string' ? d.idCardMime : '',
            idCardSize: typeof d.idCardSize === 'number' ? d.idCardSize : 0,
            _ts: toMillis(d.createdAt),
          };
        })
        .sort((a, b) => b._ts - a._ts)
        .map(({ _ts: _, ...rest }) => rest);
      onData(list);
    },
    (err) => {
      if (isPermissionDeniedError(err)) {
        onData([]);
        return;
      }
      handleFirestoreError(err, OperationType.LIST, `universities/${institutionId}/verifications`);
    }
  );
}

// ---- Role-Protected CRUD Mutations ----

export async function updateOwnProfile(
  institutionId: string,
  uid: string,
  updates: Partial<{
    name: string;
    department: string;
    departmentCode: string;
    program: string;
    admissionYear: string;
    currentYear: string;
    semester: string;
    subtitle: string;
    bio: string;
    skills: string[];
    clubs: string[];
    projects: Array<{ title: string; tag: string; description: string }>;
    onboarded: boolean;
  }>
) {
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updates.name !== undefined) {
    const cleanName = clampStr(updates.name, 80, 'Campus Member');
    payload.name = cleanName;
    payload.initials = makeInitials(cleanName);
  }
  if (updates.department !== undefined) payload.department = clampStr(updates.department, 100);
  if (updates.departmentCode !== undefined) payload.departmentCode = clampStr(updates.departmentCode, 16);
  if (updates.program !== undefined) payload.program = clampStr(updates.program, 40);
  if (updates.admissionYear !== undefined) payload.admissionYear = clampStr(updates.admissionYear, 12);
  if (updates.currentYear !== undefined) payload.currentYear = clampStr(updates.currentYear, 30);
  if (updates.semester !== undefined) payload.semester = clampStr(updates.semester, 40);
  if (updates.subtitle !== undefined) payload.subtitle = clampStr(updates.subtitle, 160);
  if (updates.bio !== undefined) payload.bio = clampStr(updates.bio, 600);
  if (updates.skills !== undefined) {
    payload.skills = updates.skills.map((s) => clampStr(s, 60)).filter(Boolean).slice(0, 15);
  }
  if (updates.clubs !== undefined) {
    payload.clubs = updates.clubs.map((c) => clampStr(c, 80)).filter(Boolean).slice(0, 15);
  }
  if (updates.projects !== undefined) {
    payload.projects = updates.projects.slice(0, 10).map((p) => ({
      title: clampStr(p.title, 100),
      tag: clampStr(p.tag, 30),
      description: clampStr(p.description, 300),
    }));
  }
  if (updates.onboarded !== undefined) payload.onboarded = Boolean(updates.onboarded);

  try {
    await updateDoc(uniDoc(institutionId, 'profiles', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `universities/${institutionId}/profiles/${uid}`);
  }
}

export async function updatePrivateSettings(
  uid: string,
  updates: Partial<Omit<PrivateAccountSettings, 'uid'>>
) {
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updates.institutionId !== undefined) payload.institutionId = updates.institutionId === 'nitd' ? 'nitd' : 'bcet';
  if (updates.institutionLocked !== undefined) payload.institutionLocked = Boolean(updates.institutionLocked);
  if (updates.accountType !== undefined) payload.accountType = updates.accountType;
  if (updates.themeMode !== undefined) payload.themeMode = updates.themeMode;
  if (updates.autoDarkAfter8pm !== undefined) payload.autoDarkAfter8pm = Boolean(updates.autoDarkAfter8pm);
  if (updates.showProfileInDirectory !== undefined)
    payload.showProfileInDirectory = Boolean(updates.showProfileInDirectory);
  if (updates.allowDirectMessages !== undefined)
    payload.allowDirectMessages = Boolean(updates.allowDirectMessages);
  if (updates.emailNotifications !== undefined)
    payload.emailNotifications = Boolean(updates.emailNotifications);
  if (updates.savedOpportunityIds !== undefined) {
    payload.savedOpportunityIds = updates.savedOpportunityIds.slice(0, 50);
  }
  try {
    await updateDoc(doc(db, 'users', uid, 'private', 'account'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/private/account`);
  }
}

// Personal Tasks
export async function addUserTask(uid: string, label: string) {
  const id = makeSafeId('task');
  try {
    await setDoc(doc(db, 'users', uid, 'tasks', id), {
      ownerUid: uid,
      label: clampStr(label, 160),
      done: false,
      badge: 'To do',
      badgeVariant: 'info',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${uid}/tasks/${id}`);
  }
}

export async function updateUserTask(
  uid: string,
  taskId: string,
  updates: Partial<{ label: string; done: boolean; badge: string; badgeVariant: ChecklistTask['badgeVariant'] }>
) {
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updates.label !== undefined) payload.label = clampStr(updates.label, 160);
  if (updates.done !== undefined) payload.done = updates.done;
  if (updates.badge !== undefined) payload.badge = clampStr(updates.badge, 30);
  if (updates.badgeVariant !== undefined) payload.badgeVariant = updates.badgeVariant;
  try {
    await updateDoc(doc(db, 'users', uid, 'tasks', taskId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/tasks/${taskId}`);
  }
}

export async function deleteUserTask(uid: string, taskId: string) {
  try {
    await deleteDoc(doc(db, 'users', uid, 'tasks', taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}/tasks/${taskId}`);
  }
}

// Subjects / Timetable / Assignments / Campus Announcements (Admin CRUD)
export async function saveSubject(
  institutionId: string,
  adminUid: string,
  input: Omit<SubjectItem, 'id'>,
  existingId?: string
) {
  const id = existingId || makeSafeId('sub');
  try {
    if (existingId) {
      await updateDoc(uniDoc(institutionId, 'subjects', id), {
        code: clampStr(input.code, 20),
        name: clampStr(input.name, 100),
        instructor: clampStr(input.instructor, 80),
        credits: Math.max(1, Math.min(10, Math.round(input.credits))),
        semester: clampStr(input.semester, 40),
        actionLabel: clampStr(input.actionLabel, 60),
        targetRoute: input.targetRoute === 'task' || input.targetRoute === 'calendar' ? input.targetRoute : 'resources',
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(uniDoc(institutionId, 'subjects', id), {
        visibility: 'campus',
        code: clampStr(input.code, 20),
        name: clampStr(input.name, 100),
        instructor: clampStr(input.instructor, 80),
        credits: Math.max(1, Math.min(10, Math.round(input.credits))),
        semester: clampStr(input.semester, 40),
        actionLabel: clampStr(input.actionLabel, 60),
        targetRoute: input.targetRoute === 'task' || input.targetRoute === 'calendar' ? input.targetRoute : 'resources',
        createdBy: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existingId ? OperationType.UPDATE : OperationType.CREATE,
      `universities/${institutionId}/subjects/${id}`
    );
  }
}

export async function deleteSubject(institutionId: string, id: string) {
  try {
    await deleteDoc(uniDoc(institutionId, 'subjects', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `universities/${institutionId}/subjects/${id}`);
  }
}

export async function saveTimetableSlot(
  institutionId: string,
  adminUid: string,
  input: Omit<TimetableSlot, 'id'>,
  existingId?: string
) {
  const id = existingId || makeSafeId('tt');
  try {
    if (existingId) {
      await updateDoc(uniDoc(institutionId, 'timetableSlots', id), {
        time: clampStr(input.time, 40),
        code: clampStr(input.code, 20),
        title: clampStr(input.title, 120),
        meta: clampStr(input.meta, 120),
        status: input.status,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(uniDoc(institutionId, 'timetableSlots', id), {
        visibility: 'campus',
        time: clampStr(input.time, 40),
        code: clampStr(input.code, 20),
        title: clampStr(input.title, 120),
        meta: clampStr(input.meta, 120),
        status: input.status,
        createdBy: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existingId ? OperationType.UPDATE : OperationType.CREATE,
      `universities/${institutionId}/timetableSlots/${id}`
    );
  }
}

export async function deleteTimetableSlot(institutionId: string, id: string) {
  try {
    await deleteDoc(uniDoc(institutionId, 'timetableSlots', id));
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `universities/${institutionId}/timetableSlots/${id}`
    );
  }
}

export async function saveAssignment(
  institutionId: string,
  adminUid: string,
  input: Omit<AssignmentItem, 'id'>,
  existingId?: string
) {
  const id = existingId || makeSafeId('asg');
  try {
    if (existingId) {
      await updateDoc(uniDoc(institutionId, 'assignments', id), {
        title: clampStr(input.title, 140),
        course: clampStr(input.course, 140),
        dueLabel: clampStr(input.dueLabel, 40),
        urgency: input.urgency,
        icon: clampStr(input.icon || 'assignment', 40),
        hasTaskProgress: Boolean(input.hasTaskProgress),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(uniDoc(institutionId, 'assignments', id), {
        visibility: 'campus',
        title: clampStr(input.title, 140),
        course: clampStr(input.course, 140),
        dueLabel: clampStr(input.dueLabel, 40),
        urgency: input.urgency,
        icon: clampStr(input.icon || 'assignment', 40),
        hasTaskProgress: Boolean(input.hasTaskProgress),
        createdBy: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existingId ? OperationType.UPDATE : OperationType.CREATE,
      `universities/${institutionId}/assignments/${id}`
    );
  }
}

export async function deleteAssignment(institutionId: string, id: string) {
  try {
    await deleteDoc(uniDoc(institutionId, 'assignments', id));
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `universities/${institutionId}/assignments/${id}`
    );
  }
}

export async function saveAnnouncement(
  institutionId: string,
  adminUid: string,
  adminName: string,
  input: { category: string; variant: 'soft-blue' | 'tertiary'; title: string; body: string },
  existingId?: string
) {
  const id = existingId || makeSafeId('ann');
  try {
    if (existingId) {
      await updateDoc(uniDoc(institutionId, 'announcements', id), {
        category: clampStr(input.category, 40),
        variant: input.variant,
        timeLabel: 'Updated',
        title: clampStr(input.title, 140),
        body: clampStr(input.body, 600),
        authorName: clampStr(adminName, 80),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(uniDoc(institutionId, 'announcements', id), {
        visibility: 'campus',
        category: clampStr(input.category, 40),
        variant: input.variant,
        timeLabel: 'Just now',
        title: clampStr(input.title, 140),
        body: clampStr(input.body, 600),
        authorUid: adminUid,
        authorName: clampStr(adminName, 80),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existingId ? OperationType.UPDATE : OperationType.CREATE,
      `universities/${institutionId}/announcements/${id}`
    );
  }
}

export async function deleteAnnouncement(institutionId: string, id: string) {
  try {
    await deleteDoc(uniDoc(institutionId, 'announcements', id));
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `universities/${institutionId}/announcements/${id}`
    );
  }
}

// Calendar Events
export async function saveCalendarEvent(
  institutionId: string,
  uid: string,
  isAdmin: boolean,
  input: Omit<CalendarEvent, 'id' | 'ownerUid'>,
  existingId?: string
) {
  const id = existingId || makeSafeId('ev');
  const scope: 'campus' | 'personal' = isAdmin && input.scope === 'campus' ? 'campus' : 'personal';
  try {
    if (existingId) {
      await updateDoc(uniDoc(institutionId, 'calendarEvents', id), {
        dayKey: input.dayKey,
        dayNumber: input.dayNumber,
        category: input.category,
        time: clampStr(input.time, 30),
        title: clampStr(input.title, 120),
        location: clampStr(input.location || '', 120),
        ...(isAdmin ? { scope } : {}),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(uniDoc(institutionId, 'calendarEvents', id), {
        ownerUid: uid,
        scope,
        dayKey: input.dayKey,
        dayNumber: input.dayNumber,
        category: input.category,
        time: clampStr(input.time, 30),
        title: clampStr(input.title, 120),
        location: clampStr(input.location || '', 120),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existingId ? OperationType.UPDATE : OperationType.CREATE,
      `universities/${institutionId}/calendarEvents/${id}`
    );
  }
}

export async function deleteCalendarEvent(institutionId: string, id: string) {
  try {
    await deleteDoc(uniDoc(institutionId, 'calendarEvents', id));
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `universities/${institutionId}/calendarEvents/${id}`
    );
  }
}

// Resources & File Attachments
export async function getResourceAttachment(
  institutionId: string,
  resourceId: string
): Promise<ResourceAttachmentPayload | null> {
  try {
    const snap = await getDoc(uniDoc(institutionId, 'resources', resourceId, 'files', 'main'));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      fileName: String(d.fileName || 'attachment'),
      mimeType: String(d.mimeType || 'application/octet-stream'),
      sizeBytes: Number(d.sizeBytes || 0),
      base64Data: String(d.base64Data || ''),
    };
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.GET,
      `universities/${institutionId}/resources/${resourceId}/files/main`
    );
  }
}

export async function saveResource(
  institutionId: string,
  uid: string,
  uploaderName: string,
  isAdmin: boolean,
  input: Omit<ResourceItem, 'id' | 'status' | 'uploaderUid' | 'uploaderName'>,
  opts?: {
    existingId?: string;
    publishDirect?: boolean;
    attachment?: ResourceAttachmentPayload | null;
    removeAttachment?: boolean;
  }
) {
  const id = opts?.existingId || makeSafeId('res');
  const publishDirect = isAdmin && Boolean(opts?.publishDirect);
  const status = publishDirect ? 'published' : 'pending';
  const statusLabel = publishDirect ? 'Admin Published' : 'Pending review';
  const statusVariant = publishDirect ? 'navy' : 'warning';
  const att = opts?.attachment ?? null;

  try {
    if (opts?.existingId) {
      const updatePayload: Record<string, unknown> = {
        title: clampStr(input.title, 160),
        meta: clampStr(input.meta, 200),
        year: input.year,
        type: input.type,
        badgeType: clampStr(input.badgeType, 40),
        icon: clampStr(input.icon || 'description', 40),
        courseCode: clampStr(input.courseCode, 24),
        summary: clampStr(input.summary, 600),
        updatedAt: serverTimestamp(),
      };
      if (att) {
        updatePayload.hasAttachment = true;
        updatePayload.attachmentName = clampStr(att.fileName, 140);
        updatePayload.attachmentMime = att.mimeType;
        updatePayload.attachmentSize = att.sizeBytes;
      } else if (opts?.removeAttachment) {
        updatePayload.hasAttachment = false;
        updatePayload.attachmentName = '';
        updatePayload.attachmentMime = '';
        updatePayload.attachmentSize = 0;
      }
      await updateDoc(uniDoc(institutionId, 'resources', id), updatePayload);
    } else {
      await setDoc(uniDoc(institutionId, 'resources', id), {
        title: clampStr(input.title, 160),
        meta: clampStr(input.meta, 200),
        year: input.year,
        type: input.type,
        badgeType: clampStr(input.badgeType, 40),
        status,
        statusLabel,
        statusVariant,
        icon: clampStr(input.icon || 'description', 40),
        courseCode: clampStr(input.courseCode, 24),
        summary: clampStr(input.summary, 600),
        uploaderUid: uid,
        uploaderName: clampStr(uploaderName, 80),
        hasAttachment: Boolean(att),
        attachmentName: att ? clampStr(att.fileName, 140) : '',
        attachmentMime: att ? att.mimeType : '',
        attachmentSize: att ? att.sizeBytes : 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    if (att) {
      await setDoc(uniDoc(institutionId, 'resources', id, 'files', 'main'), {
        resourceId: id,
        fileName: clampStr(att.fileName, 140),
        mimeType: att.mimeType,
        sizeBytes: att.sizeBytes,
        base64Data: att.base64Data,
        uploaderUid: uid,
        createdAt: serverTimestamp(),
      });
    } else if (opts?.removeAttachment && opts?.existingId) {
      try {
        await deleteDoc(uniDoc(institutionId, 'resources', id, 'files', 'main'));
      } catch {
        // Ignore if file subdoc does not exist
      }
    }
  } catch (error) {
    handleFirestoreError(
      error,
      opts?.existingId ? OperationType.UPDATE : OperationType.CREATE,
      `universities/${institutionId}/resources/${id}`
    );
  }
}

export async function approveOrRejectResource(
  institutionId: string,
  resourceId: string,
  decision: 'approved' | 'rejected',
  uploaderUid?: string,
  resourceTitle?: string
) {
  try {
    const batch = writeBatch(db);
    batch.update(uniDoc(institutionId, 'resources', resourceId), {
      status: decision,
      statusLabel: decision === 'approved' ? 'Approved' : 'Rejected',
      statusVariant: decision === 'approved' ? 'success' : 'warning',
      updatedAt: serverTimestamp(),
    });
    if (uploaderUid && !uploaderUid.startsWith('example_')) {
      const notifId = makeSafeId('notif');
      batch.set(doc(db, 'users', uploaderUid, 'notifications', notifId), {
        recipientUid: uploaderUid,
        icon: decision === 'approved' ? 'check_circle' : 'info',
        iconVariant: decision === 'approved' ? 'success' : 'primary',
        title:
          decision === 'approved'
            ? `Your resource "${clampStr(resourceTitle || 'Upload', 80)}" was approved`
            : `Your resource "${clampStr(resourceTitle || 'Upload', 80)}" was not approved`,
        meta: 'Moderation update • Just now',
        unread: true,
        targetRoute: 'resources',
        memberId: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `universities/${institutionId}/resources/${resourceId}`
    );
  }
}

export async function deleteResource(institutionId: string, id: string) {
  try {
    try {
      await deleteDoc(uniDoc(institutionId, 'resources', id, 'files', 'main'));
    } catch {
      // Ignore if no attachment subdocument exists
    }
    await deleteDoc(uniDoc(institutionId, 'resources', id));
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `universities/${institutionId}/resources/${id}`
    );
  }
}

// Clubs, Official Club Announcements & Sub-groups
export async function createClubByAdmin(
  institutionId: string,
  adminUid: string,
  input: {
    name: string;
    category: string;
    description: string;
    leadManager: string;
    managerUid: string;
    icon?: string;
  }
) {
  const clubId = makeSafeId('club');
  const managerUid = clampStr(input.managerUid || adminUid, 128);
  try {
    await setDoc(uniDoc(institutionId, 'clubs', clubId), {
      visibility: 'campus',
      name: clampStr(input.name, 80),
      icon: clampStr(input.icon || 'groups', 40),
      category: clampStr(input.category, 50),
      meta: `1 member • ${clampStr(input.category, 30)}`,
      description: clampStr(input.description, 400),
      memberCount: 1,
      groupCount: 1,
      leadManager: clampStr(input.leadManager, 80),
      managerUid,
      createdBy: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const childBatch = writeBatch(db);
    childBatch.set(uniDoc(institutionId, 'clubs', clubId, 'members', managerUid), {
      uid: managerUid,
      clubId,
      name: clampStr(input.leadManager, 80),
      role: 'manager',
      joinedAt: serverTimestamp(),
    });
    childBatch.set(uniDoc(institutionId, 'clubs', clubId, 'subgroups', makeSafeId('grp')), {
      clubId,
      initials: 'GN',
      name: 'General Discussion',
      preview: `Welcome to ${clampStr(input.name, 60)}`,
      memberCount: 1,
      membersSummary: `1 member • ${clampStr(input.leadManager, 60)}`,
      createdBy: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    childBatch.set(uniDoc(institutionId, 'clubs', clubId, 'announcements', makeSafeId('cann')), {
      clubId,
      title: `Welcome to ${clampStr(input.name, 80)}`,
      body: clampStr(input.description, 500),
      authorUid: adminUid,
      authorName: clampStr(input.leadManager, 80),
      authorRole: 'Campus Admin',
      timeLabel: 'Just now',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await childBatch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `universities/${institutionId}/clubs/${clubId}`
    );
  }
}

export async function updateClubDetails(
  institutionId: string,
  clubId: string,
  updates: { name: string; category: string; description: string; icon?: string; meta?: string }
) {
  try {
    await updateDoc(uniDoc(institutionId, 'clubs', clubId), {
      name: clampStr(updates.name, 80),
      category: clampStr(updates.category, 50),
      description: clampStr(updates.description, 400),
      icon: clampStr(updates.icon || 'groups', 40),
      meta: clampStr(updates.meta || updates.category, 100),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `universities/${institutionId}/clubs/${clubId}`
    );
  }
}

export async function updateClubManagerByAdmin(
  institutionId: string,
  clubId: string,
  leadManager: string,
  managerUid: string
) {
  const cleanManagerUid = clampStr(managerUid, 128);
  const cleanLead = clampStr(leadManager, 80);
  try {
    await updateDoc(uniDoc(institutionId, 'clubs', clubId), {
      leadManager: cleanLead,
      managerUid: cleanManagerUid,
      updatedAt: serverTimestamp(),
    });
    // Ensure the delegated Student Manager has a manager membership doc too
    const memberRef = uniDoc(institutionId, 'clubs', clubId, 'members', cleanManagerUid);
    const memberSnap = await getDoc(memberRef);
    if (memberSnap.exists()) {
      await updateDoc(memberRef, { role: 'manager', name: cleanLead });
    } else {
      await setDoc(memberRef, {
        uid: cleanManagerUid,
        clubId,
        name: cleanLead,
        role: 'manager',
        joinedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `universities/${institutionId}/clubs/${clubId}`
    );
  }
}

export async function createClubAnnouncement(
  institutionId: string,
  clubId: string,
  author: { uid: string; name: string; role: 'Student Manager' | 'Campus Admin' },
  input: { title: string; body: string }
) {
  const id = makeSafeId('cann');
  const timeLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  try {
    await setDoc(uniDoc(institutionId, 'clubs', clubId, 'announcements', id), {
      clubId,
      title: clampStr(input.title, 140),
      body: clampStr(input.body, 2000),
      authorUid: author.uid,
      authorName: clampStr(author.name, 80),
      authorRole: author.role,
      timeLabel,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `universities/${institutionId}/clubs/${clubId}/announcements/${id}`
    );
  }
}

export async function deleteClubAnnouncement(
  institutionId: string,
  clubId: string,
  announcementId: string
) {
  try {
    await deleteDoc(uniDoc(institutionId, 'clubs', clubId, 'announcements', announcementId));
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `universities/${institutionId}/clubs/${clubId}/announcements/${announcementId}`
    );
  }
}

export async function joinClubAtomic(
  institutionId: string,
  club: ClubItem,
  uid: string,
  memberName: string
) {
  try {
    const batch = writeBatch(db);
    const nextCount = club.memberCount + 1;
    batch.set(uniDoc(institutionId, 'clubs', club.id, 'members', uid), {
      uid,
      clubId: club.id,
      name: clampStr(memberName, 80),
      role: 'member',
      joinedAt: serverTimestamp(),
    });
    batch.update(uniDoc(institutionId, 'clubs', club.id), {
      memberCount: nextCount,
      meta: `${nextCount} member${nextCount === 1 ? '' : 's'} • ${club.groupCount} group${club.groupCount === 1 ? '' : 's'}`,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `universities/${institutionId}/clubs/${club.id}/members/${uid}`
    );
  }
}

export async function createClubSubGroup(
  institutionId: string,
  club: ClubItem,
  creatorUid: string,
  creatorName: string,
  groupName: string
) {
  const groupId = makeSafeId('grp');
  const initials = makeInitials(groupName);
  try {
    const batch = writeBatch(db);
    batch.set(uniDoc(institutionId, 'clubs', club.id, 'subgroups', groupId), {
      clubId: club.id,
      initials,
      name: clampStr(groupName, 80),
      preview: 'New group created',
      memberCount: 1,
      membersSummary: `1 member • ${clampStr(creatorName, 60)}`,
      createdBy: creatorUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(uniDoc(institutionId, 'clubs', club.id), {
      groupCount: club.groupCount + 1,
      meta: `${club.memberCount} member${club.memberCount === 1 ? '' : 's'} • ${club.groupCount + 1} groups`,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `universities/${institutionId}/clubs/${club.id}/subgroups/${groupId}`
    );
  }
}

export async function sendClubGroupMessage(
  institutionId: string,
  clubId: string,
  groupId: string,
  sender: { uid: string; name: string; meta: string; avatarUrl?: string },
  text: string
) {
  const msgId = makeSafeId('cm');
  const cleanText = clampStr(text, 2000);
  const timeLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  try {
    const batch = writeBatch(db);
    batch.set(uniDoc(institutionId, 'clubs', clubId, 'subgroups', groupId, 'messages', msgId), {
      clubId,
      groupId,
      senderUid: sender.uid,
      senderName: clampStr(sender.name, 80),
      senderMeta: clampStr(sender.meta, 100),
      senderAvatar: clampSafeUrl(sender.avatarUrl, 500),
      timeLabel,
      text: cleanText,
      attachmentName: '',
      attachmentMeta: '',
      createdAt: serverTimestamp(),
    });
    batch.update(uniDoc(institutionId, 'clubs', clubId, 'subgroups', groupId), {
      preview: clampStr(`${sender.name}: ${cleanText}`, 160),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `universities/${institutionId}/clubs/${clubId}/subgroups/${groupId}/messages/${msgId}`
    );
  }
}

// ---- Directional Peer Connections (Deterministic Pair IDs) ----

export async function sendConnectionRequest(
  institutionId: string,
  fromUid: string,
  toUid: string
) {
  const pairId = makeConnectionPairId(fromUid, toUid);
  try {
    await setDoc(uniDoc(institutionId, 'connections', pairId), {
      fromUid,
      toUid,
      participantUids: [fromUid, toUid],
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `universities/${institutionId}/connections/${pairId}`
    );
  }
}

export async function acceptConnectionRequest(institutionId: string, pairId: string) {
  try {
    await updateDoc(uniDoc(institutionId, 'connections', pairId), {
      status: 'connected',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `universities/${institutionId}/connections/${pairId}`
    );
  }
}

export async function removeConnection(institutionId: string, pairId: string) {
  try {
    await deleteDoc(uniDoc(institutionId, 'connections', pairId));
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `universities/${institutionId}/connections/${pairId}`
    );
  }
}

// ---- Connection-Gated Direct Messages & Conversations ----

export async function startDirectConversation(
  institutionId: string,
  currentUser: UserProfile,
  targetMember: UserProfile
): Promise<string> {
  const convId = makeSafeId('conv');
  const pairId = makeConnectionPairId(currentUser.id, targetMember.id);
  try {
    await setDoc(uniDoc(institutionId, 'conversations', convId), {
      name: clampStr(targetMember.name, 100),
      initials: clampStr(targetMember.initials, 4),
      avatarUrl: clampSafeUrl(targetMember.avatarUrl, 500),
      subtitle: clampStr(targetMember.subtitle, 120),
      lastMessage: 'Started a new conversation',
      lastTime: 'Just now',
      isGroup: false,
      connectionPairId: pairId,
      participantUids: [currentUser.id, targetMember.id],
      memberSummaries: [
        {
          name: currentUser.name,
          initials: currentUser.initials,
          avatarUrl: currentUser.avatarUrl || '',
        },
        {
          name: targetMember.name,
          initials: targetMember.initials,
          avatarUrl: targetMember.avatarUrl || '',
        },
      ],
      sharedFiles: [],
      createdBy: currentUser.id,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return convId;
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `universities/${institutionId}/conversations/${convId}`
    );
  }
}

export async function sendDirectMessage(
  institutionId: string,
  conversationId: string,
  sender: { uid: string; name: string; avatarUrl?: string },
  text: string
) {
  const msgId = makeSafeId('dm');
  const cleanText = clampStr(text, 2000);
  const timeLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  try {
    const batch = writeBatch(db);
    batch.set(uniDoc(institutionId, 'conversations', conversationId, 'messages', msgId), {
      conversationId,
      senderUid: sender.uid,
      senderName: clampStr(sender.name, 80),
      senderAvatar: clampSafeUrl(sender.avatarUrl, 500),
      timeLabel,
      text: cleanText,
      createdAt: serverTimestamp(),
    });
    batch.update(uniDoc(institutionId, 'conversations', conversationId), {
      lastMessage: clampStr(`${sender.name}: ${cleanText}`, 200),
      lastTime: timeLabel,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `universities/${institutionId}/conversations/${conversationId}/messages/${msgId}`
    );
  }
}

// Opportunities
export async function saveOpportunity(
  institutionId: string,
  authorUid: string,
  authorName: string,
  input: Omit<OpportunityItem, 'id' | 'saved' | 'authorUid' | 'authorName'>,
  existingId?: string
) {
  const id = existingId || makeSafeId('opp');
  const cleanReqs = input.requirements.map((r) => clampStr(r, 100)).filter(Boolean).slice(0, 10);
  try {
    if (existingId) {
      await updateDoc(uniDoc(institutionId, 'opportunities', id), {
        category: input.category,
        closesLabel: clampStr(input.closesLabel, 40),
        title: clampStr(input.title, 140),
        description: clampStr(input.description, 600),
        organizer: clampStr(input.organizer, 120),
        location: clampStr(input.location, 120),
        requirements: cleanReqs,
        authorName: clampStr(authorName, 80),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(uniDoc(institutionId, 'opportunities', id), {
        visibility: 'campus',
        category: input.category,
        closesLabel: clampStr(input.closesLabel, 40),
        title: clampStr(input.title, 140),
        description: clampStr(input.description, 600),
        organizer: clampStr(input.organizer, 120),
        location: clampStr(input.location, 120),
        requirements: cleanReqs,
        authorUid,
        authorName: clampStr(authorName, 80),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existingId ? OperationType.UPDATE : OperationType.CREATE,
      `universities/${institutionId}/opportunities/${id}`
    );
  }
}

export async function deleteOpportunity(institutionId: string, id: string) {
  try {
    await deleteDoc(uniDoc(institutionId, 'opportunities', id));
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `universities/${institutionId}/opportunities/${id}`
    );
  }
}

// Notifications
export async function markNotificationRead(uid: string, notifId: string) {
  try {
    await updateDoc(doc(db, 'users', uid, 'notifications', notifId), {
      unread: false,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/notifications/${notifId}`);
  }
}

export async function markAllNotificationsRead(uid: string, unreadIds: string[]) {
  if (unreadIds.length === 0) return;
  try {
    const batch = writeBatch(db);
    for (const id of unreadIds.slice(0, 40)) {
      batch.update(doc(db, 'users', uid, 'notifications', id), {
        unread: false,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/notifications`);
  }
}

// Student Verifications
export async function submitVerificationRequest(
  institutionId: string,
  userProfile: UserProfile,
  options?: {
    rollNumber?: string;
    idCardAttachment?: ResourceAttachmentPayload | null;
  }
) {
  const id = makeSafeId('ver');
  const rollNumber = clampStr(options?.rollNumber, 60);
  const att = options?.idCardAttachment ?? null;
  const labelParts: string[] = [];
  if (rollNumber) labelParts.push(`ID: ${rollNumber}`);
  if (att) labelParts.push('ID card attached');
  labelParts.push('Just now');

  try {
    const batch = writeBatch(db);
    batch.set(uniDoc(institutionId, 'verifications', id), {
      studentUid: userProfile.id,
      studentName: clampStr(userProfile.name, 80),
      program: clampStr(`${userProfile.program} ${userProfile.departmentCode} (${userProfile.semester})`, 80),
      submittedLabel: clampStr(labelParts.join(' • '), 120, 'Verification requested • Just now'),
      status: 'pending',
      rollNumber,
      hasIdCard: Boolean(att),
      idCardName: att ? clampStr(att.fileName, 140) : '',
      idCardMime: att ? att.mimeType : '',
      idCardSize: att ? att.sizeBytes : 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (att) {
      batch.set(uniDoc(institutionId, 'verifications', id, 'files', 'idcard'), {
        verificationId: id,
        fileName: clampStr(att.fileName, 140, 'student-id'),
        mimeType: att.mimeType,
        sizeBytes: att.sizeBytes,
        base64Data: att.base64Data,
        studentUid: userProfile.id,
        createdAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `universities/${institutionId}/verifications/${id}`
    );
  }
}

export async function getVerificationIdCard(
  institutionId: string,
  verificationId: string
): Promise<ResourceAttachmentPayload | null> {
  try {
    const snap = await getDoc(
      uniDoc(institutionId, 'verifications', verificationId, 'files', 'idcard')
    );
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      fileName: String(d.fileName || 'student-id'),
      mimeType: String(d.mimeType || 'application/pdf'),
      sizeBytes: Number(d.sizeBytes || 0),
      base64Data: String(d.base64Data || ''),
    };
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.GET,
      `universities/${institutionId}/verifications/${verificationId}/files/idcard`
    );
  }
}

export async function decideVerification(
  institutionId: string,
  ver: VerificationRecord,
  decision: 'approved' | 'rejected'
) {
  try {
    const batch = writeBatch(db);
    batch.update(uniDoc(institutionId, 'verifications', ver.id), {
      status: decision,
      updatedAt: serverTimestamp(),
    });
    if (decision === 'approved' && !ver.studentUid.startsWith('example_')) {
      const profileRef = uniDoc(institutionId, 'profiles', ver.studentUid);
      const profileSnap = await getDoc(profileRef);
      if (profileSnap.exists()) {
        batch.update(profileRef, {
          verified: true,
          updatedAt: serverTimestamp(),
        });
      }
      const notifId = makeSafeId('notif');
      batch.set(doc(db, 'users', ver.studentUid, 'notifications', notifId), {
        recipientUid: ver.studentUid,
        icon: 'verified_user',
        iconVariant: 'success',
        title: 'Your campus ID verification has been approved',
        meta: 'Campus Admin • Just now',
        unread: true,
        targetRoute: 'profile',
        memberId: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `universities/${institutionId}/verifications/${ver.id}`
    );
  }
}

// ---- Judge / Reviewer Invite Code (Temporary for Project Evaluation — safe to delete after judging) ----

export interface JudgeInviteStatus {
  enabled: boolean;
  updatedAtLabel: string;
}

export function generateStrongJudgeCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  const chars = Array.from(bytes, (b) => alphabet[b % alphabet.length]);
  return `UNI-${chars.slice(0, 4).join('')}-${chars.slice(4, 8).join('')}-${chars.slice(8, 12).join('')}`;
}

async function hashJudgeInviteCode(institutionId: string, rawCode: string): Promise<string> {
  const normalized = rawCode.trim();
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(normalized),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: enc.encode(`unisphere-judge-pbkdf2-v1:${institutionId}`),
      iterations: 120000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return Array.from(new Uint8Array(derivedBits))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function subscribeJudgeInviteStatus(
  institutionId: string,
  onData: (status: JudgeInviteStatus) => void
) {
  return onSnapshot(
    uniDoc(institutionId, 'system', 'judgeInvite'),
    (snap) => {
      if (!snap.exists()) {
        onData({ enabled: false, updatedAtLabel: '' });
        return;
      }
      const d = snap.data();
      const ts = toMillis(d.updatedAt);
      onData({
        enabled: Boolean(d.enabled),
        updatedAtLabel: ts ? new Date(ts).toLocaleString() : '',
      });
    },
    () => {
      onData({ enabled: false, updatedAtLabel: '' });
    }
  );
}

export async function activateJudgeInviteCode(
  institutionIds: string[],
  adminUid: string,
  rawCode: string
): Promise<void> {
  const cleaned = rawCode.trim();
  if (cleaned.length < 12) {
    throw new Error('Invite code must be at least 12 characters long.');
  }

  for (const instId of institutionIds) {
    const codeHash = await hashJudgeInviteCode(instId, cleaned);
    const ref = uniDoc(instId, 'system', 'judgeInvite');
    const existingSnap = await getDoc(ref);
    try {
      if (existingSnap.exists()) {
        await updateDoc(ref, {
          enabled: true,
          codeHash,
          updatedBy: adminUid,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          enabled: true,
          codeHash,
          updatedBy: adminUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(
        error,
        existingSnap.exists() ? OperationType.UPDATE : OperationType.CREATE,
        `universities/${instId}/system/judgeInvite`
      );
    }
  }
}

export async function disableJudgeInviteCode(
  institutionIds: string[],
  adminUid: string
): Promise<void> {
  for (const instId of institutionIds) {
    const ref = uniDoc(instId, 'system', 'judgeInvite');
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) continue;
    try {
      await updateDoc(ref, {
        enabled: false,
        codeHash: '',
        updatedBy: adminUid,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.UPDATE,
        `universities/${instId}/system/judgeInvite`
      );
    }
  }
}

export async function redeemJudgeInviteCode(
  institutionId: string,
  uid: string,
  userInfo: { name: string; email: string },
  rawCode: string
): Promise<void> {
  const cleaned = rawCode.trim();
  if (cleaned.length < 12) {
    throw new Error('Invalid or inactive invite code. Please check the code and try again.');
  }

  const existingRedemption = await getDoc(uniDoc(institutionId, 'judgeRedemptions', uid));
  if (existingRedemption.exists()) {
    throw new Error(
      'Your Judge / Reviewer access has been revoked. You can no longer use a judge invite code with this account.'
    );
  }

  const proofHash = await hashJudgeInviteCode(institutionId, cleaned);
  const batch = writeBatch(db);
  batch.set(uniDoc(institutionId, 'judgeRedemptions', uid), {
    uid,
    institutionId,
    proofHash,
    createdAt: serverTimestamp(),
  });
  batch.set(uniDoc(institutionId, 'admins', uid), {
    uid,
    institutionId,
    name: clampStr(userInfo.name, 80, 'Project Reviewer'),
    email: clampStr(userInfo.email, 160, 'reviewer@unisphere.app'),
    department: 'Administration & Dean Office',
    designation: 'Project Reviewer / Judge',
    employeeId: 'JUDGE-REVIEWER',
    grantedBy: 'judge-invite',
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message.toLowerCase() : '';
    const code = (err as { code?: string })?.code || '';
    if (code === 'permission-denied' || msg.includes('permission') || msg.includes('insufficient')) {
      throw new Error('Invalid or inactive invite code. Please check the code and try again.');
    }
    throw new Error('Unable to verify invite code right now. Please try again.');
  }
}


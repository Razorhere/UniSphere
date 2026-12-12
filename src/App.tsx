import { useEffect, useMemo, useState } from 'react';
import {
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
  Institution,
  NotificationItem,
  OpportunityItem,
  PageRoute,
  ResourceItem,
  SubjectItem,
  ThemeMode,
  TimetableSlot,
  UserProfile,
} from './data/campusData';
import { useAuth } from './lib/authContext';
import {
  AdminEntry,
  AdminRequestRecord,
  ConnectionRecord,
  PrivateAccountSettings,
  ResourceAttachmentPayload,
  VerificationRecord,
  acceptConnectionRequest,
  addUserTask,
  createClubAnnouncement,
  createClubSubGroup,
  deleteAnnouncement,
  deleteAssignment,
  deleteCalendarEvent,
  deleteClubAnnouncement,
  deleteOpportunity,
  deleteResource,
  deleteSubject,
  deleteTimetableSlot,
  deleteUserTask,
  ensureUserPrivateAccount,
  getOrCreateUniversityProfile,
  joinClubAtomic,
  makeConnectionPairId,
  markAllNotificationsRead,
  markNotificationRead,
  removeConnection,
  saveAnnouncement,
  saveAssignment,
  saveCalendarEvent,
  saveOpportunity,
  saveResource,
  saveSubject,
  saveTimetableSlot,
  seedOneExampleCampusData,
  sendClubGroupMessage,
  sendConnectionRequest,
  sendDirectMessage,
  startDirectConversation,
  submitVerificationRequest,
  subscribeAnnouncements,
  subscribeAssignments,
  subscribeCalendarEvents,
  subscribeCampusProfiles,
  subscribeClubAnnouncements,
  subscribeClubMessages,
  subscribeClubSubGroups,
  subscribeClubs,
  subscribeConnections,
  subscribeConversations,
  subscribeDirectMessages,
  subscribeOpportunities,
  subscribePrivateAccount,
  subscribeResources,
  subscribeSubjects,
  subscribeTimetableSlots,
  subscribeUniversityAdminRecord,
  subscribeUniversityAdminRequests,
  subscribeUniversityAdmins,
  subscribeUserNotifications,
  subscribeUserTasks,
  subscribeVerifications,
  updateClubDetails,
  updateOwnProfile,
  updatePrivateSettings,
  updateUserTask,
} from './lib/campusFirestore';
import { AppShell } from './components/AppShell';
import { DashboardView } from './components/DashboardView';
import { AcademicsView } from './components/AcademicsView';
import { TaskProgressView } from './components/TaskProgressView';
import { CalendarView } from './components/CalendarView';
import { CampusNetworkView } from './components/CampusNetworkView';
import { MemberProfileView } from './components/MemberProfileView';
import { MyProfileView } from './components/MyProfileView';
import { MessagesView } from './components/MessagesView';
import { ClubsView } from './components/ClubsView';
import { ClubDetailView } from './components/ClubDetailView';
import { ResourcesView } from './components/ResourcesView';
import { OpportunitiesView } from './components/OpportunitiesView';
import { SignInView } from './components/SignInView';
import { OnboardingView } from './components/OnboardingView';
import { NotificationsView } from './components/NotificationsView';
import { SettingsView } from './components/SettingsView';
import { AdminLoginView } from './components/AdminLoginView';
import { AdminPanelView } from './components/AdminPanelView';
import { AddCalendarEventModal, UploadResourceModal } from './components/Modals';

function buildDraftProfile(
  uid: string,
  displayName: string | null,
  email: string | null,
  photoURL: string | null,
  institution: Institution
): UserProfile {
  const cleanName = (displayName || email?.split('@')[0] || 'Campus Member').trim();
  const initials =
    cleanName
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('') || 'US';
  return {
    id: uid,
    name: cleanName,
    initials,
    avatarUrl: photoURL || undefined,
    department: 'Computer Science & Engineering (CSE)',
    departmentCode: 'CSE',
    program: 'B.Tech',
    admissionYear: '2024',
    currentYear: '3rd Year',
    semester: 'Semester 5',
    role: 'Student',
    subtitle: `B.Tech Computer Science & Engineering • 3rd Year (Sem 5) • ${institution.shortName}`,
    verified: false,
    bio: `Student at ${institution.fullName}.`,
    skills: ['TypeScript'],
    clubs: [],
    mutualConnections: 0,
    totalConnections: 0,
    connectionStatus: 'connected',
    connectionDirection: 'connected',
    projects: [],
    onboarded: false,
    institutionId: institution.id,
  };
}

export default function App() {
  const {
    firebaseUser,
    authReady,
    isSuperAdmin,
    signingIn,
    authError,
    clearAuthError,
    signInWithGoogle,
    signOutUser,
  } = useAuth();

  const [route, setRoute] = useState<PageRoute>('dashboard');
  const [accountReady, setAccountReady] = useState(false);
  const [universityReady, setUniversityReady] = useState(false);

  // User, Private Settings, & University-Scoped Admin Status
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [privateAccount, setPrivateAccount] = useState<PrivateAccountSettings | null>(null);
  const [activeInstitution, setActiveInstitution] = useState<Institution>(INSTITUTIONS[0]);
  const [universityAdminRecord, setUniversityAdminRecord] = useState<AdminEntry | null>(null);
  const [adminRecordChecked, setAdminRecordChecked] = useState(false);

  const [themeMode, setThemeMode] = useState<ThemeMode>('light');
  const [autoDarkAfter8pm, setAutoDarkAfter8pm] = useState<boolean>(true);

  // Live University-Isolated Firestore Collections
  const [rawProfiles, setRawProfiles] = useState<UserProfile[]>([]);
  const [connections, setConnections] = useState<ConnectionRecord[]>([]);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [timetableSlots, setTimetableSlots] = useState<TimetableSlot[]>([]);
  const [assignments, setAssignments] = useState<AssignmentItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [checklistTasks, setChecklistTasks] = useState<ChecklistTask[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [clubs, setClubs] = useState<ClubItem[]>([]);
  const [clubAnnouncements, setClubAnnouncements] = useState<ClubAnnouncement[]>([]);
  const [clubSubGroups, setClubSubGroups] = useState<ClubSubGroup[]>([]);
  const [clubMessages, setClubMessages] = useState<ClubMessage[]>([]);
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [directMessages, setDirectMessages] = useState<DirectMessage[]>([]);
  const [rawOpportunities, setRawOpportunities] = useState<OpportunityItem[]>([]);
  const [verifications, setVerifications] = useState<VerificationRecord[]>([]);
  const [adminRequests, setAdminRequests] = useState<AdminRequestRecord[]>([]);
  const [campusAdmins, setCampusAdmins] = useState<AdminEntry[]>([]);

  // Active Selections & Modals
  const [selectedMemberId, setSelectedMemberId] = useState<string>('');
  const [selectedClubId, setSelectedClubId] = useState<string>('');
  const [activeClubGroupId, setActiveClubGroupId] = useState<string | null>(null);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);

  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [editingResource, setEditingResource] = useState<ResourceItem | null>(null);
  const [addEventModalOpen, setAddEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);

  const institutionId = activeInstitution.id;
  const isAdmin =
    isSuperAdmin ||
    Boolean(
      firebaseUser &&
        universityAdminRecord &&
        universityAdminRecord.uid === firebaseUser.uid &&
        universityAdminRecord.institutionId === institutionId
    );
  const privateAccountMatchesUser = Boolean(
    firebaseUser && privateAccount && privateAccount.uid === firebaseUser.uid
  );
  const institutionLocked = Boolean(privateAccountMatchesUser && privateAccount?.institutionLocked);
  const canAccessUniversityData = Boolean(
    privateAccountMatchesUser &&
      privateAccount &&
      (isSuperAdmin ||
        isAdmin ||
        (privateAccount.institutionLocked && privateAccount.institutionId === institutionId))
  );

  // Apply Light / Dark / System theme to document root
  useEffect(() => {
    const applyTheme = () => {
      const systemDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
      const isNight = autoDarkAfter8pm && new Date().getHours() >= 20;
      const shouldBeDark =
        themeMode === 'dark' || (themeMode === 'system' && (systemDark || isNight));
      document.documentElement.classList.toggle('dark', shouldBeDark);
    };

    applyTheme();
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    media?.addEventListener?.('change', applyTheme);
    return () => {
      media?.removeEventListener?.('change', applyTheme);
    };
  }, [themeMode, autoDarkAfter8pm]);

  // Stage 1: Bootstrap Private Account (Cross-University Identity & Tenant Lock)
  useEffect(() => {
    if (!authReady) return;
    if (!firebaseUser) {
      setCurrentUser(null);
      setPrivateAccount(null);
      setUniversityAdminRecord(null);
      setAccountReady(false);
      setUniversityReady(false);
      setAdminRecordChecked(false);
      return;
    }

    let cancelled = false;
    let unsubPrivate: (() => void) | null = null;
    setAccountReady(false);

    (async () => {
      const { privateAccount: priv } = await ensureUserPrivateAccount(firebaseUser, isSuperAdmin);
      if (cancelled) return;

      setPrivateAccount(priv);
      setThemeMode(priv.themeMode);
      setAutoDarkAfter8pm(priv.autoDarkAfter8pm);
      const matchedInst = INSTITUTIONS.find((i) => i.id === priv.institutionId) ?? INSTITUTIONS[0];
      setActiveInstitution(matchedInst);
      setAccountReady(true);

      unsubPrivate = subscribePrivateAccount(
        firebaseUser.uid,
        firebaseUser.email || '',
        isSuperAdmin,
        (livePriv) => {
          if (cancelled) return;
          if (!livePriv) {
            setPrivateAccount(null);
            setUniversityReady(false);
            return;
          }
          setPrivateAccount(livePriv);
          setThemeMode(livePriv.themeMode);
          setAutoDarkAfter8pm(livePriv.autoDarkAfter8pm);
        }
      );
    })();

    return () => {
      cancelled = true;
      unsubPrivate?.();
    };
  }, [authReady, firebaseUser, isSuperAdmin]);

  // Stage 2: Watch University-Scoped Admin Record for Active University
  useEffect(() => {
    if (!authReady || !firebaseUser || !accountReady) {
      setUniversityAdminRecord(null);
      setAdminRecordChecked(false);
      return;
    }
    setUniversityAdminRecord(null);
    setAdminRecordChecked(false);
    const unsub = subscribeUniversityAdminRecord(institutionId, firebaseUser.uid, (rec) => {
      setUniversityAdminRecord(rec);
      setAdminRecordChecked(true);
    });
    return () => unsub();
  }, [authReady, firebaseUser, accountReady, institutionId]);

  // Redirect gracefully if an active admin's privileges are revoked in real time
  useEffect(() => {
    if (route === 'admin' && accountReady && adminRecordChecked && !isAdmin) {
      setRoute(canAccessUniversityData ? 'dashboard' : 'admin-login');
    }
  }, [route, accountReady, adminRecordChecked, isAdmin, canAccessUniversityData]);

  // Keep locked non-admin users aligned with their assigned university so listeners never query another tenant
  useEffect(() => {
    if (
      accountReady &&
      adminRecordChecked &&
      privateAccountMatchesUser &&
      privateAccount &&
      !isSuperAdmin &&
      !isAdmin &&
      privateAccount.institutionLocked &&
      privateAccount.institutionId !== institutionId
    ) {
      const lockedInst = INSTITUTIONS.find((i) => i.id === privateAccount.institutionId);
      if (lockedInst) {
        setActiveInstitution(lockedInst);
      }
    }
  }, [
    accountReady,
    adminRecordChecked,
    privateAccountMatchesUser,
    privateAccount,
    isSuperAdmin,
    isAdmin,
    institutionId,
  ]);

  // Stage 3: Bootstrap Active University Profile & Per-University 1-Example Seed
  useEffect(() => {
    if (
      !authReady ||
      !firebaseUser ||
      !accountReady ||
      !adminRecordChecked ||
      !privateAccount ||
      !privateAccountMatchesUser
    ) {
      return;
    }
    if (
      !isSuperAdmin &&
      !isAdmin &&
      privateAccount.institutionLocked &&
      privateAccount.institutionId !== institutionId
    ) {
      setUniversityReady(false);
      return;
    }

    let cancelled = false;
    setUniversityReady(false);

    // Clear all university-scoped collections immediately on university switch so no cross-campus flash occurs
    setRawProfiles([]);
    setConnections([]);
    setSubjects([]);
    setTimetableSlots([]);
    setAssignments([]);
    setAnnouncements([]);
    setCalendarEvents([]);
    setResources([]);
    setClubs([]);
    setClubAnnouncements([]);
    setClubSubGroups([]);
    setClubMessages([]);
    setConversations([]);
    setDirectMessages([]);
    setRawOpportunities([]);
    setVerifications([]);
    setAdminRequests([]);
    setCampusAdmins([]);
    setSelectedClubId('');
    setActiveClubGroupId(null);
    setActiveConvId(null);

    (async () => {
      // If teacher was approved in this university while unlocked (or same locked university), mark teacher
      if (
        !isSuperAdmin &&
        universityAdminRecord &&
        (!privateAccount.institutionLocked ||
          (privateAccount.institutionId === institutionId &&
            privateAccount.accountType !== 'teacher'))
      ) {
        const nextUpdates = !privateAccount.institutionLocked
          ? {
              institutionId,
              institutionLocked: true,
              accountType: 'teacher' as const,
            }
          : { accountType: 'teacher' as const };
        await updatePrivateSettings(firebaseUser.uid, nextUpdates);
        if (cancelled) return;
        setPrivateAccount((prev) => (prev ? { ...prev, ...nextUpdates } : prev));
      }

      const unlockedStudent = !isSuperAdmin && !privateAccount.institutionLocked && !universityAdminRecord;
      if (unlockedStudent) {
        setCurrentUser(
          buildDraftProfile(
            firebaseUser.uid,
            firebaseUser.displayName,
            firebaseUser.email,
            firebaseUser.photoURL,
            activeInstitution
          )
        );
        setRoute((cur) => (cur === 'admin-login' ? cur : 'onboarding'));
        setUniversityReady(true);
        return;
      }

      const { profile } = await getOrCreateUniversityProfile(institutionId, firebaseUser, {
        isAdmin,
        autoCreate: true,
        roleOverride: isAdmin ? 'Faculty' : 'Student',
      });
      if (cancelled) return;

      if (profile) {
        setCurrentUser(profile);
        if (!profile.onboarded && !isAdmin) {
          setRoute((cur) => (cur === 'admin-login' || cur === 'admin' ? cur : 'onboarding'));
        }
      }

      if (isAdmin) {
        await seedOneExampleCampusData(institutionId, firebaseUser);
      }
      if (cancelled) return;

      setUniversityReady(true);
    })();

    return () => {
      cancelled = true;
    };
  }, [
    authReady,
    firebaseUser,
    accountReady,
    adminRecordChecked,
    privateAccountMatchesUser,
    institutionId,
    isSuperAdmin,
    isAdmin,
    universityAdminRecord?.uid,
    privateAccount?.institutionLocked,
    privateAccount?.institutionId,
  ]);

  // Stage 4a: User-Private Subscriptions (Tasks & Notifications)
  useEffect(() => {
    if (!authReady || !firebaseUser || !accountReady) return;
    const uid = firebaseUser.uid;
    const unsubTasks = subscribeUserTasks(uid, setChecklistTasks);
    const unsubNotifs = subscribeUserNotifications(uid, setNotifications);
    return () => {
      unsubTasks();
      unsubNotifs();
    };
  }, [authReady, firebaseUser, accountReady]);

  // Stage 4b: University-Isolated Live Subscriptions
  useEffect(() => {
    if (
      !authReady ||
      !firebaseUser ||
      !accountReady ||
      !adminRecordChecked ||
      !universityReady ||
      !canAccessUniversityData
    ) {
      return;
    }
    const uid = firebaseUser.uid;

    const unsubs = [
      subscribeCampusProfiles(institutionId, (profiles) => {
        setRawProfiles(profiles);
        const me = profiles.find((p) => p.id === uid);
        if (me) setCurrentUser(me);
      }),
      subscribeSubjects(institutionId, setSubjects),
      subscribeTimetableSlots(institutionId, setTimetableSlots),
      subscribeAssignments(institutionId, setAssignments),
      subscribeAnnouncements(institutionId, setAnnouncements),
      subscribeCalendarEvents(institutionId, uid, setCalendarEvents),
      subscribeResources(institutionId, uid, isAdmin, setResources),
      subscribeClubs(institutionId, uid, setClubs),
      subscribeConnections(institutionId, uid, setConnections),
      subscribeConversations(institutionId, uid, setConversations),
      subscribeOpportunities(institutionId, [], setRawOpportunities),
      subscribeVerifications(institutionId, uid, isAdmin, setVerifications),
    ];

    if (isAdmin) {
      unsubs.push(subscribeUniversityAdminRequests(institutionId, setAdminRequests));
      unsubs.push(subscribeUniversityAdmins(institutionId, setCampusAdmins));
    } else {
      setAdminRequests([]);
      setCampusAdmins([]);
    }

    return () => {
      unsubs.forEach((unsub) => unsub());
    };
  }, [
    authReady,
    firebaseUser,
    accountReady,
    adminRecordChecked,
    universityReady,
    canAccessUniversityData,
    institutionId,
    isAdmin,
  ]);

  // Derived Selected Club & Scoped Announcements / Sub-Group / Message Listeners
  const selectedClub = useMemo(
    () => clubs.find((c) => c.id === selectedClubId) ?? clubs[0] ?? null,
    [clubs, selectedClubId]
  );

  useEffect(() => {
    if (
      !authReady ||
      !firebaseUser ||
      !universityReady ||
      !canAccessUniversityData ||
      route !== 'club-detail' ||
      !selectedClub
    ) {
      setClubAnnouncements([]);
      setClubSubGroups([]);
      setClubMessages([]);
      return;
    }
    const unsubAnnouncements = subscribeClubAnnouncements(
      institutionId,
      selectedClub.id,
      setClubAnnouncements
    );
    const unsubGroups = subscribeClubSubGroups(institutionId, selectedClub.id, (groups) => {
      setClubSubGroups(groups);
      setActiveClubGroupId((prev) =>
        prev && groups.some((g) => g.id === prev) ? prev : (groups[0]?.id ?? null)
      );
    });
    return () => {
      unsubAnnouncements();
      unsubGroups();
    };
  }, [authReady, firebaseUser, universityReady, canAccessUniversityData, institutionId, route, selectedClub?.id]);

  const canReadClubMessages = Boolean(
    selectedClub &&
      firebaseUser &&
      (selectedClub.status === 'joined' || isAdmin || selectedClub.managerUid === firebaseUser.uid)
  );

  useEffect(() => {
    if (
      !authReady ||
      !firebaseUser ||
      !universityReady ||
      !canAccessUniversityData ||
      route !== 'club-detail' ||
      !selectedClub ||
      !activeClubGroupId ||
      !canReadClubMessages
    ) {
      setClubMessages([]);
      return;
    }
    return subscribeClubMessages(
      institutionId,
      selectedClub.id,
      activeClubGroupId,
      firebaseUser.uid,
      setClubMessages
    );
  }, [
    authReady,
    firebaseUser,
    universityReady,
    canAccessUniversityData,
    institutionId,
    route,
    selectedClub?.id,
    activeClubGroupId,
    canReadClubMessages,
  ]);

  // Scoped Active Direct Conversation Listener
  const resolvedConvId = useMemo(() => {
    if (activeConvId && conversations.some((c) => c.id === activeConvId)) return activeConvId;
    return conversations[0]?.id ?? null;
  }, [activeConvId, conversations]);

  useEffect(() => {
    if (
      !authReady ||
      !firebaseUser ||
      !universityReady ||
      !canAccessUniversityData ||
      route !== 'messages' ||
      !resolvedConvId
    ) {
      setDirectMessages([]);
      return;
    }
    return subscribeDirectMessages(institutionId, resolvedConvId, firebaseUser.uid, setDirectMessages);
  }, [authReady, firebaseUser, universityReady, canAccessUniversityData, institutionId, route, resolvedConvId]);

  // Merge directional connections into university profiles
  const members = useMemo<UserProfile[]>(() => {
    if (!firebaseUser) return rawProfiles;
    const uid = firebaseUser.uid;
    return rawProfiles.map((profile) => {
      if (profile.id === uid) {
        return {
          ...profile,
          connectionStatus: 'connected',
          connectionDirection: 'connected',
        };
      }
      const conn = connections.find(
        (c) => c.participantUids.includes(uid) && c.participantUids.includes(profile.id)
      );
      if (!conn) {
        return {
          ...profile,
          connectionStatus: 'connect',
          connectionDirection: 'none',
        };
      }
      if (conn.status === 'connected') {
        return {
          ...profile,
          connectionStatus: 'connected',
          connectionDirection: 'connected',
        };
      }
      return {
        ...profile,
        connectionStatus: 'pending',
        connectionDirection: conn.fromUid === uid ? 'outgoing_pending' : 'incoming_pending',
      };
    });
  }, [rawProfiles, connections, firebaseUser]);

  // Merge private savedOpportunityIds into opportunities
  const opportunities = useMemo<OpportunityItem[]>(() => {
    const savedSet = new Set(privateAccount?.savedOpportunityIds ?? []);
    return rawOpportunities.map((o) => ({ ...o, saved: savedSet.has(o.id) }));
  }, [rawOpportunities, privateAccount?.savedOpportunityIds]);

  const handleNavigate = (
    nextRoute: PageRoute,
    opts?: { memberId?: string; clubId?: string }
  ) => {
    if (opts?.memberId) setSelectedMemberId(opts.memberId);
    if (opts?.clubId) setSelectedClubId(opts.clubId);
    if (nextRoute === 'admin' && !isAdmin) {
      setRoute('admin-login');
    } else {
      setRoute(nextRoute);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSignOut = async () => {
    await signOutUser();
    setRoute('signin');
  };

  // Super-Admin only campus switching
  const handleSelectInstitution = async (inst: Institution) => {
    if (!isSuperAdmin && institutionLocked) return;
    if (firebaseUser) {
      await updatePrivateSettings(firebaseUser.uid, { institutionId: inst.id });
      setPrivateAccount((prev) => (prev ? { ...prev, institutionId: inst.id } : prev));
    }
    setActiveInstitution(inst);
  };

  const handleEnterAdminPanel = async (targetInstId: string) => {
    const matched = INSTITUTIONS.find((i) => i.id === targetInstId) ?? INSTITUTIONS[0];
    if (firebaseUser) {
      if (isSuperAdmin) {
        await updatePrivateSettings(firebaseUser.uid, { institutionId: matched.id });
        setPrivateAccount((prev) => (prev ? { ...prev, institutionId: matched.id } : prev));
      } else if (
        !privateAccount?.institutionLocked ||
        (privateAccount.institutionId === matched.id && privateAccount.accountType !== 'teacher')
      ) {
        const nextUpdates = !privateAccount?.institutionLocked
          ? {
              institutionId: matched.id,
              institutionLocked: true,
              accountType: 'teacher' as const,
            }
          : { accountType: 'teacher' as const };
        await updatePrivateSettings(firebaseUser.uid, nextUpdates);
        setPrivateAccount((prev) => (prev ? { ...prev, ...nextUpdates } : prev));
      }
    }
    setActiveInstitution(matched);
    setRoute('admin');
  };

  const handleCompleteOnboarding = async (
    chosenInstitutionId: string,
    profileUpdates: Partial<UserProfile>,
    verificationSubmission?: {
      rollNumber?: string;
      idCardAttachment?: ResourceAttachmentPayload | null;
    } | null
  ) => {
    if (!firebaseUser) return;
    const effectiveInstId =
      !isSuperAdmin && privateAccount?.institutionLocked
        ? privateAccount.institutionId
        : chosenInstitutionId;
    const matchedInst = INSTITUTIONS.find((i) => i.id === effectiveInstId) ?? INSTITUTIONS[0];
    const uid = firebaseUser.uid;

    // 1. Lock private account to the selected university first (enables university-isolated rules)
    if (!isSuperAdmin && !privateAccount?.institutionLocked) {
      await updatePrivateSettings(uid, {
        institutionId: matchedInst.id,
        institutionLocked: true,
      });
      setPrivateAccount((prev) =>
        prev ? { ...prev, institutionId: matchedInst.id, institutionLocked: true } : prev
      );
    } else if (isSuperAdmin && activeInstitution.id !== matchedInst.id) {
      await updatePrivateSettings(uid, { institutionId: matchedInst.id });
      setPrivateAccount((prev) => (prev ? { ...prev, institutionId: matchedInst.id } : prev));
    }
    setActiveInstitution(matchedInst);

    // 2. Ensure university profile doc exists, then apply user's onboarding details
    const { profile } = await getOrCreateUniversityProfile(matchedInst.id, firebaseUser, {
      isAdmin,
      autoCreate: true,
      roleOverride: isAdmin ? 'Faculty' : 'Student',
    });

    await updateOwnProfile(matchedInst.id, uid, {
      name: profileUpdates.name,
      department: profileUpdates.department,
      departmentCode: profileUpdates.departmentCode,
      program: profileUpdates.program,
      admissionYear: profileUpdates.admissionYear,
      currentYear: profileUpdates.currentYear,
      semester: profileUpdates.semester,
      subtitle: profileUpdates.subtitle,
      bio: profileUpdates.bio,
      skills: profileUpdates.skills,
      onboarded: true,
    });

    const mergedProfile: UserProfile = {
      ...(profile ?? buildDraftProfile(uid, firebaseUser.displayName, firebaseUser.email, firebaseUser.photoURL, matchedInst)),
      ...profileUpdates,
      institutionId: matchedInst.id,
      onboarded: true,
    };
    setCurrentUser(mergedProfile);

    // 3. Optionally submit ID verification request inside this university
    if (verificationSubmission) {
      await submitVerificationRequest(matchedInst.id, mergedProfile, verificationSubmission);
    }

    setRoute('dashboard');
  };

  const handleChangeThemeMode = async (mode: ThemeMode) => {
    setThemeMode(mode);
    if (!firebaseUser) return;
    setPrivateAccount((prev) => (prev ? { ...prev, themeMode: mode } : prev));
    await updatePrivateSettings(firebaseUser.uid, { themeMode: mode });
  };

  const handleToggleAutoDark = async (enabled: boolean) => {
    setAutoDarkAfter8pm(enabled);
    if (!firebaseUser) return;
    setPrivateAccount((prev) => (prev ? { ...prev, autoDarkAfter8pm: enabled } : prev));
    await updatePrivateSettings(firebaseUser.uid, { autoDarkAfter8pm: enabled });
  };

  const handleUpdatePrivateSettings = async (
    updates: Partial<Omit<PrivateAccountSettings, 'uid'>>
  ) => {
    if (!firebaseUser) return;
    setPrivateAccount((prev) => (prev ? { ...prev, ...updates } : prev));
    await updatePrivateSettings(firebaseUser.uid, updates);
  };

  const handleUpdateProfile = async (updates: Partial<UserProfile>) => {
    if (!firebaseUser) return;
    setCurrentUser((prev) => (prev ? { ...prev, ...updates } : prev));
    await updateOwnProfile(institutionId, firebaseUser.uid, {
      name: updates.name,
      department: updates.department,
      departmentCode: updates.departmentCode,
      program: updates.program,
      admissionYear: updates.admissionYear,
      currentYear: updates.currentYear,
      semester: updates.semester,
      subtitle: updates.subtitle,
      bio: updates.bio,
      skills: updates.skills,
      clubs: updates.clubs,
      projects: updates.projects,
      onboarded: updates.onboarded,
    });
  };

  const handleRequestVerification = async (payload?: {
    rollNumber?: string;
    idCardAttachment?: ResourceAttachmentPayload | null;
  }) => {
    if (!currentUser) return;
    await submitVerificationRequest(institutionId, currentUser, payload);
  };

  // Directional Connection Handlers
  const handleSendConnectionRequest = async (memberId: string) => {
    if (!firebaseUser || memberId === firebaseUser.uid) return;
    await sendConnectionRequest(institutionId, firebaseUser.uid, memberId);
  };

  const handleAcceptConnectionRequest = async (memberId: string) => {
    if (!firebaseUser || memberId === firebaseUser.uid) return;
    const pairId = makeConnectionPairId(firebaseUser.uid, memberId);
    await acceptConnectionRequest(institutionId, pairId);
  };

  const handleRemoveConnection = async (memberId: string) => {
    if (!firebaseUser || memberId === firebaseUser.uid) return;
    const pairId = makeConnectionPairId(firebaseUser.uid, memberId);
    await removeConnection(institutionId, pairId);
  };

  const handleToggleChecklistTask = async (taskId: string) => {
    if (!firebaseUser) return;
    const target = checklistTasks.find((t) => t.id === taskId);
    if (!target) return;
    const done = !target.done;
    await updateUserTask(firebaseUser.uid, taskId, {
      done,
      badge: done ? 'Done' : 'To do',
      badgeVariant: done ? 'success' : 'info',
    });
  };

  const handleAddChecklistTask = async (label: string) => {
    if (!firebaseUser) return;
    await addUserTask(firebaseUser.uid, label);
  };

  const handleEditChecklistTask = async (taskId: string, label: string) => {
    if (!firebaseUser) return;
    await updateUserTask(firebaseUser.uid, taskId, { label });
  };

  const handleDeleteChecklistTask = async (taskId: string) => {
    if (!firebaseUser) return;
    await deleteUserTask(firebaseUser.uid, taskId);
  };

  // Club Handlers (including live Club Student Manager Announcements)
  const handleToggleJoinClub = async (clubId: string) => {
    if (!firebaseUser || !currentUser) return;
    const club = clubs.find((c) => c.id === clubId);
    if (!club || club.status === 'joined') return;
    await joinClubAtomic(institutionId, club, firebaseUser.uid, currentUser.name);
  };

  const handlePostClubAnnouncement = async (input: { title: string; body: string }) => {
    if (!firebaseUser || !currentUser || !selectedClub) return;
    const authorRole: 'Student Manager' | 'Campus Admin' =
      selectedClub.managerUid === firebaseUser.uid && !isAdmin
        ? 'Student Manager'
        : 'Campus Admin';
    await createClubAnnouncement(
      institutionId,
      selectedClub.id,
      {
        uid: firebaseUser.uid,
        name: currentUser.name,
        role: authorRole,
      },
      input
    );
  };

  const handleDeleteClubAnnouncement = async (announcementId: string) => {
    if (!selectedClub) return;
    await deleteClubAnnouncement(institutionId, selectedClub.id, announcementId);
  };

  const handleSendClubMessage = async (groupId: string, text: string) => {
    if (!firebaseUser || !currentUser || !selectedClub) return;
    await sendClubGroupMessage(
      institutionId,
      selectedClub.id,
      groupId,
      {
        uid: firebaseUser.uid,
        name: currentUser.name,
        meta: `${currentUser.name} • ${currentUser.departmentCode}`,
        avatarUrl: currentUser.avatarUrl,
      },
      text
    );
  };

  const handleCreateClubGroup = async (name: string) => {
    if (!firebaseUser || !currentUser || !selectedClub) return;
    await createClubSubGroup(institutionId, selectedClub, firebaseUser.uid, currentUser.name, name);
  };

  const handleEditClub = async (updates: {
    name: string;
    category: string;
    description: string;
    icon?: string;
    meta?: string;
  }) => {
    if (!selectedClub) return;
    await updateClubDetails(institutionId, selectedClub.id, updates);
  };

  // Connection-Gated Direct Messaging Handlers
  const handleSendDirectMessage = async (conversationId: string, text: string) => {
    if (!firebaseUser || !currentUser) return;
    await sendDirectMessage(
      institutionId,
      conversationId,
      {
        uid: firebaseUser.uid,
        name: currentUser.name,
        avatarUrl: currentUser.avatarUrl,
      },
      text
    );
  };

  const handleStartNewConversation = async (member: UserProfile): Promise<string> => {
    if (!firebaseUser || !currentUser) return '';
    // Guard: must be connected before starting a direct chat
    if (member.connectionDirection !== 'connected' && member.connectionStatus !== 'connected') {
      return '';
    }
    const existing = conversations.find(
      (c) =>
        !c.isGroup &&
        c.participantUids?.includes(firebaseUser.uid) &&
        c.participantUids?.includes(member.id)
    );
    if (existing) {
      setActiveConvId(existing.id);
      return existing.id;
    }
    const newId = await startDirectConversation(institutionId, currentUser, member);
    setActiveConvId(newId);
    return newId;
  };

  const handleMessageMember = async (member: UserProfile) => {
    if (member.connectionDirection !== 'connected' && member.connectionStatus !== 'connected') {
      return;
    }
    const convId = await handleStartNewConversation(member);
    if (convId) {
      setActiveConvId(convId);
      handleNavigate('messages');
    }
  };

  const handleToggleOpportunitySave = async (oppId: string) => {
    if (!firebaseUser || !privateAccount) return;
    const current = privateAccount.savedOpportunityIds;
    const next = current.includes(oppId)
      ? current.filter((id) => id !== oppId)
      : [...current, oppId];
    setPrivateAccount((prev) => (prev ? { ...prev, savedOpportunityIds: next } : prev));
    await updatePrivateSettings(firebaseUser.uid, { savedOpportunityIds: next });
  };

  const handleSaveResource = async (
    res: Omit<ResourceItem, 'id' | 'uploaderUid' | 'uploaderName' | 'status'>,
    opts?: {
      existingId?: string;
      publishDirect?: boolean;
      attachment?: ResourceAttachmentPayload | null;
      removeAttachment?: boolean;
    }
  ) => {
    if (!firebaseUser || !currentUser) return;
    await saveResource(institutionId, firebaseUser.uid, currentUser.name, isAdmin, res, opts);
  };

  const handleSaveCalendarEvent = async (
    ev: Omit<CalendarEvent, 'id' | 'ownerUid'>,
    existingId?: string
  ) => {
    if (!firebaseUser) return;
    await saveCalendarEvent(institutionId, firebaseUser.uid, isAdmin, ev, existingId);
  };

  const handleMarkNotificationRead = async (id: string) => {
    if (!firebaseUser) return;
    await markNotificationRead(firebaseUser.uid, id);
  };

  const handleMarkAllNotificationsRead = async () => {
    if (!firebaseUser) return;
    const unreadIds = notifications.filter((n) => n.unread).map((n) => n.id);
    await markAllNotificationsRead(firebaseUser.uid, unreadIds);
  };

  // ---- Auth / Loading Gates ----
  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-light-surface-container-low text-navy-900 font-body">
        <div className="flex flex-col items-center gap-gutter-sm">
          <div className="w-10 h-10 rounded-full border-2 border-light-primary border-t-transparent animate-spin" />
          <span className="font-label text-label-md text-light-on-surface-variant">
            Connecting to Unisphere...
          </span>
        </div>
      </div>
    );
  }

  if (!firebaseUser) {
    if (route === 'admin-login') {
      return (
        <AdminLoginView
          institutions={INSTITUTIONS}
          activeInstitutionId={activeInstitution.id}
          institutionLocked={false}
          uid={null}
          signedInName={null}
          signedInEmail={null}
          isSuperAdmin={false}
          signingIn={signingIn}
          authError={authError}
          onSignInWithGoogle={async () => {
            clearAuthError();
            await signInWithGoogle();
          }}
          onSwitchAccount={async () => {
            await signOutUser();
            await signInWithGoogle();
          }}
          onEnterAdminPanel={(instId) => void handleEnterAdminPanel(instId)}
          onNavigate={handleNavigate}
        />
      );
    }

    return (
      <SignInView
        onContinueWithGoogle={async () => {
          clearAuthError();
          await signInWithGoogle();
        }}
        onAdminSignIn={() => {
          clearAuthError();
          setRoute('admin-login');
        }}
        signingIn={signingIn}
        authError={authError}
      />
    );
  }

  if (!accountReady || !adminRecordChecked || !universityReady || !currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-light-surface-container-low text-navy-900 font-body">
        <div className="flex flex-col items-center gap-gutter-sm">
          <div className="w-10 h-10 rounded-full border-2 border-light-primary border-t-transparent animate-spin" />
          <span className="font-label text-label-md text-light-on-surface-variant">
            Preparing your isolated {activeInstitution.shortName} workspace...
          </span>
        </div>
      </div>
    );
  }

  // ---- Full-Screen Routes ----
  if (route === 'admin-login') {
    return (
      <AdminLoginView
        institutions={INSTITUTIONS}
        activeInstitutionId={activeInstitution.id}
        institutionLocked={institutionLocked}
        uid={firebaseUser.uid}
        signedInName={firebaseUser.displayName || currentUser.name}
        signedInEmail={firebaseUser.email || ''}
        isSuperAdmin={isSuperAdmin}
        signingIn={signingIn}
        authError={authError}
        onSignInWithGoogle={async () => {
          clearAuthError();
          await signInWithGoogle();
        }}
        onSwitchAccount={async () => {
          await signOutUser();
          await signInWithGoogle();
        }}
        onEnterAdminPanel={(instId) => void handleEnterAdminPanel(instId)}
        onNavigate={(r) => {
          if (r === 'dashboard' && !canAccessUniversityData) {
            setRoute('onboarding');
          } else {
            handleNavigate(r);
          }
        }}
      />
    );
  }

  if (route === 'onboarding' || !canAccessUniversityData) {
    return (
      <OnboardingView
        currentUser={currentUser}
        institutions={INSTITUTIONS}
        activeInstitution={activeInstitution}
        institutionLocked={institutionLocked}
        isSuperAdmin={isSuperAdmin}
        onCompleteOnboarding={handleCompleteOnboarding}
        onOpenAdminPortal={() => setRoute('admin-login')}
        onCancelToDashboard={canAccessUniversityData ? () => handleNavigate('dashboard') : undefined}
        onBackToSignIn={() => void handleSignOut()}
      />
    );
  }

  if (route === 'admin' && isAdmin) {
    return (
      <AdminPanelView
        activeInstitution={activeInstitution}
        institutions={INSTITUTIONS}
        isSuperAdmin={isSuperAdmin}
        onSelectInstitution={(instId) => {
          const found = INSTITUTIONS.find((i) => i.id === instId);
          if (found) void handleSelectInstitution(found);
        }}
        adminUid={firebaseUser.uid}
        adminName={currentUser.name}
        adminEmail={firebaseUser.email || ''}
        members={members}
        verifications={verifications}
        resources={resources}
        clubs={clubs}
        adminRequests={adminRequests}
        campusAdmins={campusAdmins}
        onSignOut={() => void handleSignOut()}
        onNavigate={handleNavigate}
      />
    );
  }

  const selectedMember =
    members.find((m) => m.id === selectedMemberId) ??
    members.find((m) => m.id !== currentUser.id) ??
    currentUser;

  const hasPendingVerification = verifications.some(
    (v) => v.studentUid === currentUser.id && v.status === 'pending'
  );

  const unreadMessagesCount = conversations.reduce((sum, c) => sum + c.unread, 0);

  return (
    <>
      <AppShell
        activeRoute={route}
        onNavigate={handleNavigate}
        currentUser={currentUser}
        isAdmin={isAdmin}
        isSuperAdmin={isSuperAdmin}
        institutions={INSTITUTIONS}
        activeInstitution={activeInstitution}
        onSelectInstitution={(inst) => void handleSelectInstitution(inst)}
        unreadMessagesCount={unreadMessagesCount}
        notifications={notifications}
        onMarkNotificationRead={(id) => void handleMarkNotificationRead(id)}
        onMarkAllNotificationsRead={() => void handleMarkAllNotificationsRead()}
        members={members}
        subjects={subjects}
        resources={resources}
        clubs={clubs}
        opportunities={opportunities}
        onSignOut={() => void handleSignOut()}
      >
        {route === 'dashboard' && (
          <DashboardView
            currentUser={currentUser}
            activeInstitution={activeInstitution}
            isAdmin={isAdmin}
            timetableSlots={timetableSlots}
            assignments={assignments}
            announcements={announcements}
            events={calendarEvents}
            members={members}
            onNavigate={handleNavigate}
            onSendConnectionRequest={(id) => void handleSendConnectionRequest(id)}
            onAcceptConnectionRequest={(id) => void handleAcceptConnectionRequest(id)}
            onRemoveConnection={(id) => void handleRemoveConnection(id)}
            onOpenUploadModal={() => {
              setEditingResource(null);
              setUploadModalOpen(true);
            }}
            onOpenAddEventModal={() => {
              setEditingEvent(null);
              setAddEventModalOpen(true);
            }}
            onSaveTimetableSlot={async (input, existingId) =>
              saveTimetableSlot(institutionId, firebaseUser.uid, input, existingId)
            }
            onDeleteTimetableSlot={(id) => deleteTimetableSlot(institutionId, id)}
            onSaveAssignment={async (input, existingId) =>
              saveAssignment(institutionId, firebaseUser.uid, input, existingId)
            }
            onDeleteAssignment={(id) => deleteAssignment(institutionId, id)}
            onSaveAnnouncement={async (input, existingId) =>
              saveAnnouncement(institutionId, firebaseUser.uid, currentUser.name, input, existingId)
            }
            onDeleteAnnouncement={(id) => deleteAnnouncement(institutionId, id)}
          />
        )}

        {route === 'academics' && (
          <AcademicsView
            subjects={subjects}
            tasks={checklistTasks}
            isAdmin={isAdmin}
            onToggleTask={(id) => void handleToggleChecklistTask(id)}
            onAddTask={(label) => void handleAddChecklistTask(label)}
            onEditTask={(id, label) => void handleEditChecklistTask(id, label)}
            onDeleteTask={(id) => void handleDeleteChecklistTask(id)}
            onSaveSubject={async (input, existingId) =>
              saveSubject(institutionId, firebaseUser.uid, input, existingId)
            }
            onDeleteSubject={(id) => deleteSubject(institutionId, id)}
            onNavigate={handleNavigate}
          />
        )}

        {route === 'task' && <TaskProgressView onNavigate={handleNavigate} />}

        {route === 'calendar' && (
          <CalendarView
            events={calendarEvents}
            currentUid={firebaseUser.uid}
            isAdmin={isAdmin}
            onOpenAddEventModal={() => {
              setEditingEvent(null);
              setAddEventModalOpen(true);
            }}
            onEditEvent={(ev) => {
              setEditingEvent(ev);
              setAddEventModalOpen(true);
            }}
            onDeleteEvent={(id) => void deleteCalendarEvent(institutionId, id)}
          />
        )}

        {route === 'network' && (
          <CampusNetworkView
            currentUid={firebaseUser.uid}
            members={members}
            onSendConnectionRequest={(id) => void handleSendConnectionRequest(id)}
            onAcceptConnectionRequest={(id) => void handleAcceptConnectionRequest(id)}
            onRemoveConnection={(id) => void handleRemoveConnection(id)}
            onNavigate={handleNavigate}
          />
        )}

        {route === 'member-profile' && (
          <MemberProfileView
            currentUid={firebaseUser.uid}
            member={selectedMember}
            isOwnProfile={selectedMember.id === currentUser.id}
            onBack={() => handleNavigate('network')}
            onSendConnectionRequest={(id) => void handleSendConnectionRequest(id)}
            onAcceptConnectionRequest={(id) => void handleAcceptConnectionRequest(id)}
            onRemoveConnection={(id) => void handleRemoveConnection(id)}
            onMessageMember={(member) => void handleMessageMember(member)}
            onNavigate={handleNavigate}
          />
        )}

        {route === 'profile' && (
          <MyProfileView
            currentUser={currentUser}
            activeInstitution={activeInstitution}
            resources={resources}
            hasPendingVerification={hasPendingVerification}
            onUpdateProfile={(updates) => void handleUpdateProfile(updates)}
            onRequestVerification={handleRequestVerification}
            onNavigate={handleNavigate}
          />
        )}

        {route === 'messages' && (
          <MessagesView
            currentUid={firebaseUser.uid}
            conversations={conversations}
            activeConvId={resolvedConvId}
            onSelectConversation={setActiveConvId}
            messages={directMessages}
            members={members}
            onSendMessage={(convId, text) => void handleSendDirectMessage(convId, text)}
            onStartNewConversation={handleStartNewConversation}
            onSendConnectionRequest={(id) => void handleSendConnectionRequest(id)}
            onAcceptConnectionRequest={(id) => void handleAcceptConnectionRequest(id)}
            onRemoveConnection={(id) => void handleRemoveConnection(id)}
            onNavigate={handleNavigate}
          />
        )}

        {route === 'clubs' && (
          <ClubsView
            clubs={clubs}
            onToggleJoinClub={(id) => void handleToggleJoinClub(id)}
            onNavigate={handleNavigate}
          />
        )}

        {route === 'club-detail' && selectedClub && (
          <ClubDetailView
            club={selectedClub}
            currentUid={firebaseUser.uid}
            isAdmin={isAdmin}
            announcements={clubAnnouncements}
            subGroups={clubSubGroups}
            activeGroupId={activeClubGroupId}
            onSelectGroup={setActiveClubGroupId}
            messages={clubMessages}
            onJoinClub={(id) => void handleToggleJoinClub(id)}
            onEditClub={handleEditClub}
            onPostAnnouncement={handlePostClubAnnouncement}
            onDeleteAnnouncement={handleDeleteClubAnnouncement}
            onSendClubMessage={(groupId, text) => void handleSendClubMessage(groupId, text)}
            onCreateGroup={(name) => void handleCreateClubGroup(name)}
            onNavigate={handleNavigate}
          />
        )}

        {route === 'resources' && (
          <ResourcesView
            institutionId={institutionId}
            resources={resources}
            currentUid={firebaseUser.uid}
            isAdmin={isAdmin}
            onOpenUploadModal={() => {
              setEditingResource(null);
              setUploadModalOpen(true);
            }}
            onEditResource={(res) => {
              setEditingResource(res);
              setUploadModalOpen(true);
            }}
            onDeleteResource={(id) => void deleteResource(institutionId, id)}
          />
        )}

        {route === 'opportunities' && (
          <OpportunitiesView
            opportunities={opportunities}
            currentUid={firebaseUser.uid}
            isAdmin={isAdmin}
            onToggleSave={(id) => void handleToggleOpportunitySave(id)}
            onSaveOpportunity={async (input, existingId) =>
              saveOpportunity(institutionId, firebaseUser.uid, currentUser.name, input, existingId)
            }
            onDeleteOpportunity={(id) => deleteOpportunity(institutionId, id)}
          />
        )}

        {route === 'notifications' && (
          <NotificationsView
            notifications={notifications}
            onMarkRead={(id) => void handleMarkNotificationRead(id)}
            onMarkAllRead={() => void handleMarkAllNotificationsRead()}
            onNavigate={handleNavigate}
          />
        )}

        {route === 'settings' && (
          <SettingsView
            currentUser={currentUser}
            privateAccount={privateAccount}
            isAdmin={isAdmin}
            isSuperAdmin={isSuperAdmin}
            institutionLocked={institutionLocked}
            institutions={INSTITUTIONS}
            activeInstitution={activeInstitution}
            themeMode={themeMode}
            autoDarkAfter8pm={autoDarkAfter8pm}
            onChangeThemeMode={(m) => void handleChangeThemeMode(m)}
            onToggleAutoDark={(e) => void handleToggleAutoDark(e)}
            onUpdatePrivateSettings={(u) => void handleUpdatePrivateSettings(u)}
            onSelectInstitution={(inst) => void handleSelectInstitution(inst)}
            onSignOut={() => void handleSignOut()}
            onNavigate={handleNavigate}
          />
        )}
      </AppShell>

      <UploadResourceModal
        isOpen={uploadModalOpen}
        currentUserName={currentUser.name}
        isAdmin={isAdmin}
        initialResource={editingResource}
        onClose={() => {
          setUploadModalOpen(false);
          setEditingResource(null);
        }}
        onSaveResource={handleSaveResource}
      />

      <AddCalendarEventModal
        isOpen={addEventModalOpen}
        isAdmin={isAdmin}
        initialEvent={editingEvent}
        onClose={() => {
          setAddEventModalOpen(false);
          setEditingEvent(null);
        }}
        onSaveEvent={(ev, existingId) => void handleSaveCalendarEvent(ev, existingId)}
      />
    </>
  );
}

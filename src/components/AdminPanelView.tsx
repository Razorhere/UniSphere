import { useEffect, useRef, useState } from 'react';
import { ClubItem, Institution, PageRoute, ResourceItem, UserProfile } from '../data/campusData';
import {
  activateJudgeInviteCode,
  AdminEntry,
  AdminRequestRecord,
  approveOrRejectResource,
  attachmentToBlobUrl,
  createClubByAdmin,
  decideAdminRequest,
  decideVerification,
  deleteResource,
  disableJudgeInviteCode,
  formatFileSize,
  generateStrongJudgeCode,
  getResourceAttachment,
  getVerificationIdCard,
  isInlinePreviewableMime,
  JudgeInviteStatus,
  readFileAsResourceAttachment,
  RESOURCE_FILE_ACCEPT,
  ResourceAttachmentPayload,
  revokeUniversityAdmin,
  saveResource,
  subscribeJudgeInviteStatus,
  triggerAttachmentDownload,
  updateClubManagerByAdmin,
  VerificationRecord,
} from '../lib/campusFirestore';

interface AdminPanelViewProps {
  activeInstitution: Institution;
  institutions: Institution[];
  isSuperAdmin: boolean;
  onSelectInstitution: (instId: string) => void;
  adminUid: string;
  adminName: string;
  adminEmail: string;
  members: UserProfile[];
  verifications: VerificationRecord[];
  resources: ResourceItem[];
  clubs: ClubItem[];
  adminRequests: AdminRequestRecord[];
  campusAdmins: AdminEntry[];
  onSignOut: () => void;
  onNavigate: (route: PageRoute, opts?: { clubId?: string }) => void;
}

export function AdminPanelView({
  activeInstitution,
  institutions,
  isSuperAdmin,
  onSelectInstitution,
  adminUid,
  adminName,
  adminEmail,
  members,
  verifications,
  resources,
  clubs,
  adminRequests,
  campusAdmins,
  onSignOut,
  onNavigate,
}: AdminPanelViewProps) {
  const instId = activeInstitution.id;
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  // Publish resource/test form
  const [contentKind, setContentKind] = useState<'Resource' | 'Test'>('Resource');
  const [resourceCategory, setResourceCategory] = useState<Exclude<ResourceItem['type'], 'Practice Tests'>>('Notes');
  const [targetYear, setTargetYear] = useState<'1st Year' | '2nd Year' | '3rd Year' | '4th Year'>('3rd Year');
  const [departmentCourse, setDepartmentCourse] = useState(
    instId === 'nitd' ? 'CSE • CS-301' : 'CSE • CS-501'
  );
  const [publishTitle, setPublishTitle] = useState('');
  const [attachmentLabel, setAttachmentLabel] = useState('PDF / Study Material');
  const [publishAttachment, setPublishAttachment] = useState<ResourceAttachmentPayload | null>(null);
  const [publishFileError, setPublishFileError] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);
  const adminFileInputRef = useRef<HTMLInputElement | null>(null);

  // Create club form
  const [clubName, setClubName] = useState('');
  const [clubCategory, setClubCategory] = useState('Technical Society');
  const [clubDescription, setClubDescription] = useState('');
  const [clubManagerUid, setClubManagerUid] = useState(adminUid);
  const [creatingClub, setCreatingClub] = useState(false);

  // Inline manager edit & moderation inspection
  const [editingClubId, setEditingClubId] = useState<string | null>(null);
  const [editManagerUid, setEditManagerUid] = useState(adminUid);
  const [inspectingModId, setInspectingModId] = useState<string | null>(null);
  const [modAttachmentCache, setModAttachmentCache] = useState<Record<string, ResourceAttachmentPayload>>({});
  const [modLoadingId, setModLoadingId] = useState<string | null>(null);
  const [modPreviewId, setModPreviewId] = useState<string | null>(null);
  const [modPreviewUrl, setModPreviewUrl] = useState<string | null>(null);
  const [verIdCardCache, setVerIdCardCache] = useState<Record<string, ResourceAttachmentPayload>>({});
  const [verLoadingId, setVerLoadingId] = useState<string | null>(null);
  const [verPreviewId, setVerPreviewId] = useState<string | null>(null);
  const [verPreviewUrl, setVerPreviewUrl] = useState<string | null>(null);
  const [processingAdminReqUid, setProcessingAdminReqUid] = useState<string | null>(null);

  // ---- Judge / Reviewer Invite Code (Super-Admin only — safe to delete after judging) ----
  const [judgeInviteStatus, setJudgeInviteStatus] = useState<JudgeInviteStatus>({
    enabled: false,
    updatedAtLabel: '',
  });
  const [judgeCodeDraft, setJudgeCodeDraft] = useState('');
  const [showJudgeDraft, setShowJudgeDraft] = useState(false);
  const [applyAllCampuses, setApplyAllCampuses] = useState(true);
  const [savingJudgeCode, setSavingJudgeCode] = useState(false);
  const [lastActivatedCode, setLastActivatedCode] = useState<string | null>(null);
  const [copiedJudgeCode, setCopiedJudgeCode] = useState(false);

  useEffect(() => {
    if (!isSuperAdmin) return;
    return subscribeJudgeInviteStatus(instId, setJudgeInviteStatus);
  }, [isSuperAdmin, instId]);

  useEffect(() => {
    if (!lastActivatedCode) return;
    const timer = setTimeout(() => setLastActivatedCode(null), 120000);
    return () => clearTimeout(timer);
  }, [lastActivatedCode]);

  useEffect(() => {
    if (!modPreviewId || !modAttachmentCache[modPreviewId]) {
      setModPreviewUrl(null);
      return;
    }
    const att = modAttachmentCache[modPreviewId];
    if (!isInlinePreviewableMime(att.mimeType)) {
      setModPreviewUrl(null);
      return;
    }
    const url = attachmentToBlobUrl(att);
    setModPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [modPreviewId, modAttachmentCache]);

  useEffect(() => {
    if (!verPreviewId || !verIdCardCache[verPreviewId]) {
      setVerPreviewUrl(null);
      return;
    }
    const att = verIdCardCache[verPreviewId];
    if (!isInlinePreviewableMime(att.mimeType)) {
      setVerPreviewUrl(null);
      return;
    }
    const url = attachmentToBlobUrl(att);
    setVerPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [verPreviewId, verIdCardCache]);

  const pendingAdminRequests = adminRequests.filter((r) => r.status === 'pending');
  const pendingVerifications = verifications.filter((v) => v.status === 'pending');
  const pendingResources = resources.filter((r) => r.status === 'pending');
  const publishedByAdmin = resources.filter((r) => r.status === 'published' || r.status === 'approved');
  const verifiedMemberCount = members.filter((m) => m.verified).length;
  const isJudgeReviewer =
    !isSuperAdmin &&
    campusAdmins.some((entry) => entry.uid === adminUid && entry.grantedBy === 'judge-invite');

  const managerOptions = members.map((m) => ({
    uid: m.id,
    label: `${m.name} (${m.departmentCode} • ${m.role === 'Faculty' ? 'Faculty' : m.currentYear})`,
  }));

  const showBanner = (msg: string) => {
    setStatusBanner(msg);
    setTimeout(() => setStatusBanner(null), 4000);
  };

  const handleAdminRequestDecision = async (
    req: AdminRequestRecord,
    decision: 'approved' | 'rejected'
  ) => {
    setErrorMsg(null);
    setProcessingAdminReqUid(req.uid);
    try {
      await decideAdminRequest(instId, adminUid, req, decision);
      showBanner(
        decision === 'approved'
          ? `Approved ${req.name} as a Teacher / Campus Admin for ${activeInstitution.shortName}.`
          : `Declined admin request from ${req.name}.`
      );
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not update teacher admin request.');
    } finally {
      setProcessingAdminReqUid(null);
    }
  };

  const handleRevokeAdmin = async (entry: AdminEntry) => {
    setErrorMsg(null);
    try {
      await revokeUniversityAdmin(instId, entry.uid);
      showBanner(
        `Revoked admin access and Verified Faculty status for ${entry.name} at ${activeInstitution.shortName}.`
      );
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not revoke admin access.');
    }
  };

  // ---- Judge / Reviewer Invite Code Handlers ----
  const handleActivateJudgeCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSuperAdmin) return;
    const cleaned = judgeCodeDraft.trim();
    if (cleaned.length < 12) {
      setErrorMsg('Judge invite code must be at least 12 characters long.');
      return;
    }
    setSavingJudgeCode(true);
    setErrorMsg(null);
    try {
      const targetInsts = applyAllCampuses ? institutions.map((i) => i.id) : [instId];
      await activateJudgeInviteCode(targetInsts, adminUid, cleaned);
      setLastActivatedCode(cleaned);
      setCopiedJudgeCode(false);
      setJudgeCodeDraft('');
      setShowJudgeDraft(false);
      showBanner(
        applyAllCampuses
          ? 'Judge invite code activated (hashed & hidden) across all campuses.'
          : `Judge invite code activated (hashed & hidden) for ${activeInstitution.shortName}.`
      );
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not activate judge invite code.');
    } finally {
      setSavingJudgeCode(false);
    }
  };

  const handleDisableJudgeCode = async () => {
    if (!isSuperAdmin) return;
    setSavingJudgeCode(true);
    setErrorMsg(null);
    try {
      const targetInsts = applyAllCampuses ? institutions.map((i) => i.id) : [instId];
      await disableJudgeInviteCode(targetInsts, adminUid);
      setLastActivatedCode(null);
      showBanner(
        applyAllCampuses
          ? 'Judge invite code disabled across all campuses.'
          : `Judge invite code disabled for ${activeInstitution.shortName}.`
      );
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not disable judge invite code.');
    } finally {
      setSavingJudgeCode(false);
    }
  };

  const handleCopyJudgeCode = async () => {
    if (!lastActivatedCode) return;
    try {
      await navigator.clipboard.writeText(lastActivatedCode);
      setCopiedJudgeCode(true);
      setTimeout(() => setCopiedJudgeCode(false), 2500);
    } catch {
      setCopiedJudgeCode(false);
    }
  };

  const ensureVerificationIdCardLoaded = async (
    verificationId: string
  ): Promise<ResourceAttachmentPayload | null> => {
    if (verIdCardCache[verificationId]) return verIdCardCache[verificationId];
    setVerLoadingId(verificationId);
    setErrorMsg(null);
    try {
      const payload = await getVerificationIdCard(instId, verificationId);
      if (!payload) {
        setErrorMsg('No ID card file was found for this verification request.');
        return null;
      }
      setVerIdCardCache((prev) => ({ ...prev, [verificationId]: payload }));
      return payload;
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not load student ID card.');
      return null;
    } finally {
      setVerLoadingId(null);
    }
  };

  const handleToggleVerificationPreview = async (ver: VerificationRecord) => {
    if (verPreviewId === ver.id) {
      setVerPreviewId(null);
      return;
    }
    const payload = await ensureVerificationIdCardLoaded(ver.id);
    if (payload) {
      setVerPreviewId(ver.id);
    }
  };

  const handleDownloadVerificationIdCard = async (ver: VerificationRecord) => {
    const payload = await ensureVerificationIdCardLoaded(ver.id);
    if (payload) {
      triggerAttachmentDownload(payload);
    }
  };

  const handleVerificationDecision = async (ver: VerificationRecord, decision: 'approved' | 'rejected') => {
    setErrorMsg(null);
    try {
      await decideVerification(instId, ver, decision);
      if (verPreviewId === ver.id) setVerPreviewId(null);
      showBanner(
        decision === 'approved'
          ? `Approved verification for ${ver.studentName}.`
          : `Rejected verification for ${ver.studentName}.`
      );
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not update verification.');
    }
  };

  const handleModerationDecision = async (res: ResourceItem, decision: 'approved' | 'rejected') => {
    setErrorMsg(null);
    try {
      await approveOrRejectResource(instId, res.id, decision, res.uploaderUid, res.title);
      if (modPreviewId === res.id) setModPreviewId(null);
      if (inspectingModId === res.id) setInspectingModId(null);
      showBanner(
        decision === 'approved'
          ? `Published "${res.title}" to ${activeInstitution.shortName} Resource Library.`
          : `Marked "${res.title}" as rejected.`
      );
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Moderation update failed.');
    }
  };

  const handleLoadModAttachment = async (
    resId: string,
    action: 'download' | 'preview'
  ) => {
    setErrorMsg(null);
    let att: ResourceAttachmentPayload | null = modAttachmentCache[resId] ?? null;
    if (!att) {
      setModLoadingId(resId);
      try {
        att = await getResourceAttachment(instId, resId);
        if (!att) {
          setErrorMsg('Attached file could not be found.');
          return;
        }
        setModAttachmentCache((prev) => ({ ...prev, [resId]: att! }));
      } catch (err: unknown) {
        setErrorMsg(err instanceof Error ? err.message : 'Could not load attached file.');
        return;
      } finally {
        setModLoadingId(null);
      }
    }
    if (action === 'download') {
      triggerAttachmentDownload(att);
    } else {
      setModPreviewId((cur) => (cur === resId ? null : resId));
    }
  };

  const handleAdminFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setPublishFileError(null);
    if (!file) return;
    try {
      const payload = await readFileAsResourceAttachment(file);
      setPublishAttachment(payload);
      if (!publishTitle.trim()) {
        const cleanBase = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
        if (cleanBase.length >= 3) {
          setPublishTitle(cleanBase.slice(0, 140));
        }
      }
    } catch (err: unknown) {
      setPublishAttachment(null);
      setPublishFileError(err instanceof Error ? err.message : 'Could not attach selected file.');
      if (adminFileInputRef.current) adminFileInputRef.current.value = '';
    }
  };

  const handlePublishItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!publishTitle.trim()) return;
    setErrorMsg(null);
    setPublishFileError(null);
    setPublishing(true);
    try {
      const chosenType: ResourceItem['type'] =
        contentKind === 'Test' ? 'Practice Tests' : resourceCategory;
      const badgeMap: Record<ResourceItem['type'], string> = {
        'Practice Tests': 'Practice Test',
        PYQs: 'PYQ',
        Notes: 'Notes',
        'Lab Manuals': 'Lab Manual',
        'Project References': 'Project Ref',
      };
      const iconMap: Record<ResourceItem['type'], string> = {
        'Practice Tests': 'quiz',
        PYQs: 'picture_as_pdf',
        Notes: 'description',
        'Lab Manuals': 'menu_book',
        'Project References': 'folder_open',
      };
      const isPdf = publishAttachment?.mimeType === 'application/pdf';
      await saveResource(
        instId,
        adminUid,
        adminName,
        true,
        {
          title: publishTitle.trim(),
          meta: `${targetYear} • ${departmentCourse} • Published by ${activeInstitution.shortName} Admin`,
          year: targetYear,
          type: chosenType,
          badgeType: badgeMap[chosenType],
          statusLabel: 'Admin Published',
          statusVariant: 'navy',
          icon: isPdf ? 'picture_as_pdf' : iconMap[chosenType],
          courseCode: departmentCourse.split('•').pop()?.trim() || 'CS-501',
          summary: `Published by ${activeInstitution.shortName} Faculty Admin for ${targetYear} students (${publishAttachment ? publishAttachment.fileName : attachmentLabel.trim() || 'Campus material'}).`,
        },
        { publishDirect: true, attachment: publishAttachment }
      );
      showBanner(`Published "${publishTitle.trim()}" for ${activeInstitution.shortName} ${targetYear} students.`);
      setPublishTitle('');
      setPublishAttachment(null);
      if (adminFileInputRef.current) adminFileInputRef.current.value = '';
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not publish item.');
    } finally {
      setPublishing(false);
    }
  };

  const handleCreateClub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clubName.trim()) return;
    setErrorMsg(null);
    setCreatingClub(true);
    try {
      const selectedOption = managerOptions.find((m) => m.uid === clubManagerUid);
      const leadLabel = selectedOption?.label || `${adminName} (Admin)`;
      await createClubByAdmin(instId, adminUid, {
        name: clubName.trim(),
        category: clubCategory,
        description:
          clubDescription.trim() ||
          `Official ${activeInstitution.shortName} ${clubCategory.toLowerCase()} led by Student Manager ${leadLabel}.`,
        leadManager: leadLabel,
        managerUid: clubManagerUid || adminUid,
        icon: clubCategory.includes('Hardware')
          ? 'precision_manufacturing'
          : clubCategory.includes('Creative')
            ? 'palette'
            : 'groups',
      });
      showBanner(`Created "${clubName.trim()}" in ${activeInstitution.shortName} and assigned manager ${leadLabel}.`);
      setClubName('');
      setClubDescription('');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not create club.');
    } finally {
      setCreatingClub(false);
    }
  };

  const handleSaveManagerChange = async (clubId: string) => {
    setErrorMsg(null);
    try {
      const selectedOption = managerOptions.find((m) => m.uid === editManagerUid);
      const leadLabel = selectedOption?.label || `${adminName} (Admin)`;
      await updateClubManagerByAdmin(instId, clubId, leadLabel, editManagerUid || adminUid);
      setEditingClubId(null);
      showBanner(`Updated club Student Manager to ${leadLabel}. They can now post official club announcements.`);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not update Student Manager.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-light-surface-container-low text-light-on-surface font-body antialiased">
      {/* Admin Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 min-h-screen bg-navy-900 sidebar-navy text-on-navy-900 border-r border-navy-800 lg:sticky lg:top-0 lg:h-screen">
        <div className="p-gutter-md flex flex-col gap-gutter-md border-b border-navy-800">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="flex items-center gap-gutter-sm px-gutter-xs rounded text-left cursor-pointer"
          >
            <svg className="w-8 h-8 shrink-0" viewBox="0 0 32 32" fill="none" aria-hidden="true">
              <rect width="32" height="32" rx="8" fill="#005A9C" />
              <circle cx="16" cy="16" r="7.5" stroke="#60C1E5" strokeWidth="2" />
              <ellipse cx="16" cy="16" rx="11" ry="4.5" transform="rotate(-25 16 16)" stroke="#FFFFFF" strokeWidth="1.75" />
            </svg>
            <span className="font-title text-title-lg text-on-navy-900 tracking-tight">unisphere</span>
          </button>

          {isSuperAdmin ? (
            <div className="flex flex-col gap-1.5">
              <span className="px-1 font-label text-label-md text-ice-200">Super-Admin Campus</span>
              <select
                aria-label="Switch active university database"
                value={activeInstitution.id}
                onChange={(e) => onSelectInstitution(e.target.value)}
                className="w-full px-gutter-sm py-2 rounded bg-navy-800 border border-light-primary text-on-navy-900 font-title text-title-sm cursor-pointer"
              >
                {institutions.map((inst) => (
                  <option key={inst.id} value={inst.id}>
                    {inst.shortName} • {inst.campus}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="w-full flex items-center justify-between gap-gutter-sm px-gutter-sm py-2 rounded bg-navy-800 text-on-navy-900">
              <div className="flex items-center gap-gutter-sm min-w-0">
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-sm bg-sky-400 text-on-sky-400 font-label text-label-md shrink-0">
                  {activeInstitution.code}
                </span>
                <div className="flex flex-col items-start min-w-0">
                  <span className="font-title text-title-sm text-on-navy-900 leading-tight truncate">
                    {activeInstitution.shortName}
                  </span>
                  <span className="font-label text-label-md text-ice-200 truncate">
                    {activeInstitution.campus}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        <nav aria-label="Admin navigation" className="flex-1 p-gutter-md flex flex-col gap-gutter-lg overflow-y-auto">
          <div className="flex flex-col gap-gutter-xs">
            <span className="px-gutter-sm font-label text-label-md text-ice-200">Workspace</span>
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="flex items-center gap-gutter-sm px-gutter-sm py-2 rounded text-on-navy-900 hover:bg-navy-800 font-label text-label-lg text-left cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-lg text-ice-200" aria-hidden="true">dashboard</span>
              <span>Dashboard</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('messages')}
              className="flex items-center gap-gutter-sm px-gutter-sm py-2 rounded text-on-navy-900 hover:bg-navy-800 font-label text-label-lg text-left cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-lg text-ice-200" aria-hidden="true">chat_bubble</span>
              <span>Messages</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('calendar')}
              className="flex items-center gap-gutter-sm px-gutter-sm py-2 rounded text-on-navy-900 hover:bg-navy-800 font-label text-label-lg text-left cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-lg text-ice-200" aria-hidden="true">calendar_today</span>
              <span>Calendar</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('academics')}
              className="flex items-center gap-gutter-sm px-gutter-sm py-2 rounded text-on-navy-900 hover:bg-navy-800 font-label text-label-lg text-left cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-lg text-ice-200" aria-hidden="true">school</span>
              <span>Academics</span>
            </button>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <span className="px-gutter-sm font-label text-label-md text-ice-200">Campus</span>
            <button
              type="button"
              onClick={() => onNavigate('network')}
              className="flex items-center gap-gutter-sm px-gutter-sm py-2 rounded text-on-navy-900 hover:bg-navy-800 font-label text-label-lg text-left cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-lg text-ice-200" aria-hidden="true">group</span>
              <span>Campus Network</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('clubs')}
              className="flex items-center gap-gutter-sm px-gutter-sm py-2 rounded text-on-navy-900 hover:bg-navy-800 font-label text-label-lg text-left cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-lg text-ice-200" aria-hidden="true">groups</span>
              <span>Clubs &amp; Communities</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('resources')}
              className="flex items-center gap-gutter-sm px-gutter-sm py-2 rounded text-on-navy-900 hover:bg-navy-800 font-label text-label-lg text-left cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-lg text-ice-200" aria-hidden="true">folder_open</span>
              <span>Resource Library</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('opportunities')}
              className="flex items-center gap-gutter-sm px-gutter-sm py-2 rounded text-on-navy-900 hover:bg-navy-800 font-label text-label-lg text-left cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-lg text-ice-200" aria-hidden="true">work</span>
              <span>Opportunities</span>
            </button>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <span className="px-gutter-sm font-label text-label-md text-ice-200">Personal</span>
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="flex items-center gap-gutter-sm px-gutter-sm py-2 rounded text-on-navy-900 hover:bg-navy-800 font-label text-label-lg text-left cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-lg text-ice-200" aria-hidden="true">person</span>
              <span>My Profile</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="flex items-center gap-gutter-sm px-gutter-sm py-2 rounded text-on-navy-900 hover:bg-navy-800 font-label text-label-lg text-left cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-lg text-ice-200" aria-hidden="true">settings</span>
              <span>Settings</span>
            </button>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <span className="px-gutter-sm font-label text-label-md text-ice-200">Administration</span>
            <button
              type="button"
              aria-current="page"
              className="relative flex items-center gap-gutter-sm px-gutter-sm py-2 rounded bg-navy-800 text-on-navy-900 font-label text-label-lg text-left"
            >
              <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-full bg-sky-400" aria-hidden="true" />
              <span
                className="material-symbols-outlined text-title-lg text-sky-400"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                admin_panel_settings
              </span>
              <span>Admin Panel</span>
            </button>
          </div>
        </nav>

        <div className="p-gutter-md border-t border-navy-800 flex items-center gap-gutter-sm">
          <div className="w-9 h-9 rounded-full bg-sky-400 text-on-sky-400 flex items-center justify-center font-label text-label-md shrink-0">
            {isSuperAdmin ? 'SA' : 'FA'}
          </div>
          <div className="flex flex-col min-w-0">
            <span className="font-title text-title-sm text-on-navy-900 truncate">{adminName}</span>
            <span className="font-label text-label-md text-ice-200 truncate">{adminEmail}</span>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-light-surface border-b border-light-outline-variant px-gutter-md lg:px-gutter-xl py-3.5 flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <span className="font-title text-title-md text-navy-900">
              {activeInstitution.shortName} Administration
            </span>
            <span className="text-light-outline-variant" aria-hidden="true">•</span>
            <span className="font-label text-label-md text-light-primary">
              {isSuperAdmin ? 'Global Super-Admin' : 'Verified Teacher Admin'}
            </span>
            {isSuperAdmin && (
              <select
                aria-label="Switch university in header"
                value={activeInstitution.id}
                onChange={(e) => onSelectInstitution(e.target.value)}
                className="lg:hidden px-2.5 py-1 rounded bg-light-surface-container-low border border-light-outline-variant text-body-sm text-navy-900"
              >
                {institutions.map((inst) => (
                  <option key={inst.id} value={inst.id}>
                    {inst.shortName}
                  </option>
                ))}
              </select>
            )}
          </div>
          <div className="flex items-center gap-gutter-md">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="text-light-primary font-label text-label-md hover:underline cursor-pointer whitespace-nowrap"
            >
              Campus workspace
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="text-danger font-label text-label-md hover:underline cursor-pointer whitespace-nowrap"
            >
              Sign out
            </button>
          </div>
        </header>

        <main className="flex-1 p-gutter-md lg:p-gutter-xl pb-24 lg:pb-gutter-xl max-w-7xl w-full mx-auto flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg text-navy-900">
              {activeInstitution.fullName} — Admin Panel
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Isolated campus governance: teacher onboarding approvals, student verifications, resources, and club management.
            </p>
          </div>

          {statusBanner && (
            <div className="p-gutter-md rounded-md bg-success-container border border-light-outline-variant text-on-success-container font-body text-body-sm flex items-center gap-2">
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">check_circle</span>
              <span>{statusBanner}</span>
            </div>
          )}

          {errorMsg && (
            <div role="alert" className="p-gutter-md rounded-md bg-danger-container border border-light-outline-variant text-on-danger-container font-body text-body-sm flex items-center gap-2">
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">error</span>
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Overview Metrics */}
          <section className="grid grid-cols-2 lg:grid-cols-5 gap-gutter-md">
            <article className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-md flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface-variant">Teacher admin requests</span>
              <span className="font-headline text-headline-md text-light-primary tabular-nums">
                {pendingAdminRequests.length}
              </span>
            </article>
            <article className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-md flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface-variant">Student verifications</span>
              <span className="font-headline text-headline-md text-navy-900 tabular-nums">
                {pendingVerifications.length}
              </span>
            </article>
            <article className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-md flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface-variant">Resource queue</span>
              <span className="font-headline text-headline-md text-navy-900 tabular-nums">
                {pendingResources.length}
              </span>
            </article>
            <article className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-md flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface-variant">Active clubs</span>
              <span className="font-headline text-headline-md text-navy-900 tabular-nums">
                {clubs.length}
              </span>
            </article>
            <article className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-md flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface-variant">Verified members</span>
              <span className="font-headline text-headline-md text-on-success-container tabular-nums">
                {verifiedMemberCount}
              </span>
            </article>
          </section>

          {/* Super-Admin Only: Temporary Judge / Reviewer Invite Code */}
          {isSuperAdmin && (
            <section className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-light-outline-variant pb-gutter-sm">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <h2 className="font-title text-title-lg text-navy-900">
                      Judge / Reviewer Invite Code
                    </h2>
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-label text-label-md ${
                        judgeInviteStatus.enabled
                          ? 'bg-success-container text-on-success-container'
                          : 'bg-light-surface-container-high text-light-on-surface-variant'
                      }`}
                    >
                      {judgeInviteStatus.enabled ? 'Active (hashed & hidden)' : 'Inactive'}
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Only a one-way cryptographic hash is stored in Firestore (readable by Super-Admin only). The secret code never appears in source code or on the website.
                  </p>
                </div>

                {judgeInviteStatus.enabled && (
                  <button
                    type="button"
                    disabled={savingJudgeCode}
                    onClick={() => void handleDisableJudgeCode()}
                    className="px-3 py-1.5 rounded bg-light-surface border border-light-outline-variant text-danger hover:bg-danger-container font-label text-label-md disabled:opacity-60 cursor-pointer whitespace-nowrap"
                  >
                    Disable code
                  </button>
                )}
              </div>

              {lastActivatedCode && (
                <div className="p-3 rounded bg-soft-blue border border-light-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="font-label text-label-md text-navy-900">
                      Copy your private Judge Invite Code now (shown once):
                    </span>
                    <span className="font-mono text-title-sm text-navy-900 break-all">
                      {lastActivatedCode}
                    </span>
                  </div>
                  <div className="flex items-center gap-gutter-xs shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleCopyJudgeCode()}
                      className="px-3 py-1.5 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-navy-900 cursor-pointer whitespace-nowrap"
                    >
                      {copiedJudgeCode ? 'Copied!' : 'Copy code'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setLastActivatedCode(null)}
                      className="px-2.5 py-1.5 rounded bg-light-surface border border-light-outline-variant text-navy-900 font-label text-label-md cursor-pointer"
                    >
                      Hide
                    </button>
                  </div>
                </div>
              )}

              <form onSubmit={(e) => void handleActivateJudgeCode(e)} className="flex flex-col gap-gutter-sm">
                <div className="flex flex-col sm:flex-row gap-gutter-sm">
                  <div className="relative flex-1">
                    <input
                      type={showJudgeDraft ? 'text' : 'password'}
                      autoComplete="off"
                      minLength={12}
                      maxLength={64}
                      value={judgeCodeDraft}
                      onChange={(e) => setJudgeCodeDraft(e.target.value)}
                      placeholder="Enter a secret code (min 12 chars) or click Generate"
                      className="w-full px-3 py-2 pr-16 rounded bg-light-surface-container-low border border-light-outline-variant font-mono text-body-md text-light-on-surface"
                    />
                    <button
                      type="button"
                      onClick={() => setShowJudgeDraft((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 font-label text-label-sm text-light-primary hover:underline cursor-pointer"
                    >
                      {showJudgeDraft ? 'Hide' : 'Show'}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setJudgeCodeDraft(generateStrongJudgeCode());
                      setShowJudgeDraft(true);
                    }}
                    className="px-3 py-2 rounded bg-light-surface border border-light-outline-variant text-navy-900 hover:bg-soft-blue font-label text-label-md cursor-pointer whitespace-nowrap"
                  >
                    Generate secure code
                  </button>
                  <button
                    type="submit"
                    disabled={savingJudgeCode || judgeCodeDraft.trim().length < 12}
                    className="px-4 py-2 rounded bg-navy-900 text-on-navy-900 hover:bg-light-primary font-label text-label-md disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    {savingJudgeCode
                      ? 'Saving...'
                      : judgeInviteStatus.enabled
                        ? 'Rotate code'
                        : 'Activate code'}
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-2 font-body text-body-sm text-light-on-surface-variant cursor-pointer">
                    <input
                      type="checkbox"
                      checked={applyAllCampuses}
                      onChange={(e) => setApplyAllCampuses(e.target.checked)}
                      className="rounded border-light-outline-variant"
                    />
                    <span>Apply to all campuses ({institutions.map((i) => i.shortName).join(' & ')})</span>
                  </label>
                  {judgeInviteStatus.enabled && judgeInviteStatus.updatedAtLabel && (
                    <span className="font-body text-body-sm text-light-on-surface-variant">
                      Last updated: {judgeInviteStatus.updatedAtLabel}
                    </span>
                  )}
                </div>
              </form>
            </section>
          )}

          {/* Teacher & Admin Onboarding Approvals + Approved Teachers Roster */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
            <article className="lg:col-span-7 bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex items-start justify-between gap-2 border-b border-light-outline-variant pb-gutter-sm">
                <div className="flex flex-col gap-1">
                  <h2 className="font-title text-title-lg text-navy-900">
                    Teacher &amp; Admin onboarding requests
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Review pending teachers applying for {activeInstitution.shortName} administrator privileges. Requests are cleared here once approved or declined.
                  </p>
                </div>
                {pendingAdminRequests.length > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full bg-warning-container text-on-warning-container font-label text-label-md shrink-0 tabular-nums">
                    {pendingAdminRequests.length} pending
                  </span>
                )}
              </div>

              {pendingAdminRequests.length === 0 ? (
                <p className="font-body text-body-sm text-light-on-surface-variant py-3">
                  No pending teacher onboarding requests for {activeInstitution.shortName}. Approved or declined applications are cleared automatically.
                </p>
              ) : (
                <div className="flex flex-col divide-y divide-light-outline-variant">
                  {pendingAdminRequests.map((req) => (
                    <div
                      key={req.uid}
                      className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm"
                    >
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <span className="font-title text-title-sm text-navy-900">
                          {req.name} • {req.designation}
                        </span>
                        <span className="font-body text-body-sm text-light-on-surface-variant truncate">
                          {req.department} • Faculty ID: {req.employeeId}
                        </span>
                        <span className="font-body text-body-sm text-light-on-surface-variant truncate">
                          {req.email}
                        </span>
                      </div>
                      {isJudgeReviewer ? (
                        <span className="font-label text-label-sm text-light-on-surface-variant shrink-0">
                          Faculty admin only
                        </span>
                      ) : (
                        <div className="flex items-center gap-gutter-xs shrink-0">
                          <button
                            type="button"
                            disabled={processingAdminReqUid === req.uid}
                            onClick={() => void handleAdminRequestDecision(req, 'approved')}
                            className="px-3 py-1.5 rounded bg-success text-on-success font-label text-label-md hover:opacity-90 disabled:opacity-60 cursor-pointer whitespace-nowrap"
                          >
                            Approve as Admin
                          </button>
                          <button
                            type="button"
                            disabled={processingAdminReqUid === req.uid}
                            onClick={() => void handleAdminRequestDecision(req, 'rejected')}
                            className="px-3 py-1.5 rounded bg-light-surface border border-light-outline-variant text-danger font-label text-label-md hover:bg-danger-container disabled:opacity-60 cursor-pointer whitespace-nowrap"
                          >
                            Decline
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </article>

            <article className="lg:col-span-5 bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex flex-col gap-1 border-b border-light-outline-variant pb-gutter-sm">
                <h2 className="font-title text-title-lg text-navy-900">
                  Approved {activeInstitution.shortName} admins
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Teachers with active administrator permissions for {activeInstitution.shortName}.
                </p>
              </div>
              {campusAdmins.length === 0 ? (
                <p className="font-body text-body-sm text-light-on-surface-variant py-3">
                  No additional university admins approved yet. Global Super-Admin manages this campus until teachers are approved.
                </p>
              ) : (
                <div className="flex flex-col divide-y divide-light-outline-variant">
                  {campusAdmins.map((entry) => (
                    <div key={entry.uid} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-2">
                      <div className="flex flex-col min-w-0">
                        <span className="font-title text-title-sm text-navy-900 truncate">
                          {entry.name}
                        </span>
                        <span className="font-body text-body-sm text-light-on-surface-variant truncate">
                          {entry.designation} • {entry.department}
                        </span>
                        <span className="font-body text-body-sm text-light-on-surface-variant truncate">
                          {entry.email}
                        </span>
                      </div>
                      {entry.uid !== adminUid ? (
                        isJudgeReviewer ? (
                          <span className="font-label text-label-sm text-light-on-surface-variant shrink-0">
                            Faculty admin
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void handleRevokeAdmin(entry)}
                            className="px-2.5 py-1 rounded bg-light-surface border border-light-outline-variant text-danger font-label text-label-md hover:bg-danger-container cursor-pointer shrink-0 whitespace-nowrap"
                          >
                            Revoke
                          </button>
                        )
                      ) : (
                        <span className="font-label text-label-md text-light-primary shrink-0">You</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </article>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
            {/* Pending Student Verifications */}
            <article className="lg:col-span-7 bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
              <h2 className="font-title text-title-lg text-navy-900">Student ID verifications</h2>
              {verifications.length === 0 ? (
                <p className="font-body text-body-sm text-light-on-surface-variant py-3">
                  No student verification requests in the queue.
                </p>
              ) : (
                <div className="flex flex-col divide-y divide-light-outline-variant">
                  {verifications.map((ver) => (
                    <div
                      key={ver.id}
                      className="py-3 first:pt-0 last:pb-0 flex flex-col gap-gutter-sm"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
                        <div className="flex flex-col">
                          <span className="font-title text-title-sm text-navy-900">
                            {ver.studentName} • {ver.program}
                          </span>
                          <span className="font-body text-body-sm text-light-on-surface-variant">
                            {ver.submittedLabel}
                          </span>
                        </div>
                        {ver.status === 'pending' ? (
                          <div className="flex items-center gap-gutter-xs shrink-0">
                            <button
                              type="button"
                              onClick={() => void handleVerificationDecision(ver, 'approved')}
                              className="px-3 py-1.5 rounded bg-success text-on-success font-label text-label-md hover:opacity-90 cursor-pointer whitespace-nowrap"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleVerificationDecision(ver, 'rejected')}
                              className="px-3 py-1.5 rounded bg-light-surface border border-light-outline-variant text-danger font-label text-label-md hover:bg-danger-container cursor-pointer whitespace-nowrap"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span
                            className={`px-2.5 py-0.5 rounded-full font-label text-label-md shrink-0 ${
                              ver.status === 'approved'
                                ? 'bg-success-container text-on-success-container'
                                : 'bg-danger-container text-on-danger-container'
                            }`}
                          >
                            {ver.status === 'approved' ? 'Approved' : 'Rejected'}
                          </span>
                        )}
                      </div>

                      {ver.hasIdCard && (
                        <div className="p-2.5 rounded bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="material-symbols-outlined text-title-sm text-light-primary shrink-0" aria-hidden="true">
                                badge
                              </span>
                              <span className="font-label text-label-md text-navy-900 truncate">
                                {ver.idCardName || 'Student ID card'}
                              </span>
                              {ver.idCardSize ? (
                                <span className="font-body text-body-sm text-light-on-surface-variant shrink-0">
                                  ({formatFileSize(ver.idCardSize)})
                                </span>
                              ) : null}
                            </div>

                            <div className="flex items-center gap-gutter-xs shrink-0">
                              {isInlinePreviewableMime(ver.idCardMime) && (
                                <button
                                  type="button"
                                  disabled={verLoadingId === ver.id}
                                  onClick={() => void handleToggleVerificationPreview(ver)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-light-surface border border-light-outline-variant text-navy-900 font-label text-label-sm hover:bg-soft-blue cursor-pointer disabled:opacity-60"
                                >
                                  <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                                    {verPreviewId === ver.id ? 'visibility_off' : 'visibility'}
                                  </span>
                                  <span>
                                    {verLoadingId === ver.id
                                      ? 'Loading...'
                                      : verPreviewId === ver.id
                                        ? 'Hide ID'
                                        : 'Preview ID'}
                                  </span>
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={verLoadingId === ver.id}
                                onClick={() => void handleDownloadVerificationIdCard(ver)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-light-surface border border-light-outline-variant text-navy-900 font-label text-label-sm hover:bg-soft-blue cursor-pointer disabled:opacity-60"
                              >
                                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                                  download
                                </span>
                                <span>Download</span>
                              </button>
                            </div>
                          </div>

                          {verPreviewId === ver.id && verPreviewUrl && verIdCardCache[ver.id] && (
                            <div className="pt-1 border-t border-light-outline-variant">
                              {verIdCardCache[ver.id].mimeType === 'application/pdf' ? (
                                <iframe
                                  src={verPreviewUrl}
                                  title={verIdCardCache[ver.id].fileName}
                                  className="w-full h-64 rounded border border-light-outline-variant bg-white"
                                />
                              ) : (
                                <img
                                  src={verPreviewUrl}
                                  alt={verIdCardCache[ver.id].fileName}
                                  className="max-h-64 w-auto mx-auto rounded border border-light-outline-variant object-contain bg-white"
                                />
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </article>

            {/* Resource Moderation Queue */}
            <article className="lg:col-span-5 bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
              <h2 className="font-title text-title-lg text-navy-900">Resource moderation queue</h2>
              {pendingResources.length === 0 ? (
                <p className="font-body text-body-sm text-light-on-surface-variant py-3">
                  All student uploads have been reviewed. New submissions appear here automatically.
                </p>
              ) : (
                <div className="flex flex-col gap-gutter-sm">
                  {pendingResources.map((item) => (
                    <div
                      key={item.id}
                      className="p-3 rounded bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-xs"
                    >
                      <span className="font-title text-title-sm text-navy-900">{item.title}</span>
                      <span className="font-body text-body-sm text-light-on-surface-variant">{item.meta}</span>
                      {item.hasAttachment && item.attachmentName && (
                        <span className="inline-flex items-center gap-1 font-label text-label-sm text-light-primary">
                          <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                            {item.attachmentMime === 'application/pdf' ? 'picture_as_pdf' : 'attach_file'}
                          </span>
                          <span className="truncate">{item.attachmentName}</span>
                          {item.attachmentSize ? <span>({formatFileSize(item.attachmentSize)})</span> : null}
                        </span>
                      )}
                      {inspectingModId === item.id && (
                        <div className="bg-light-surface p-2.5 rounded border border-light-outline-variant mt-1 flex flex-col gap-2">
                          <p className="font-body text-body-sm text-navy-900">{item.summary}</p>
                          {item.hasAttachment && item.attachmentName && (
                            <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-light-outline-variant">
                              <button
                                type="button"
                                disabled={modLoadingId === item.id}
                                onClick={() => void handleLoadModAttachment(item.id, 'download')}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-soft-blue text-on-soft-blue font-label text-label-sm hover:opacity-90 cursor-pointer"
                              >
                                <span className="material-symbols-outlined text-body-md" aria-hidden="true">download</span>
                                <span>{modLoadingId === item.id ? 'Loading...' : 'Download file'}</span>
                              </button>
                              {isInlinePreviewableMime(item.attachmentMime) && (
                                <button
                                  type="button"
                                  disabled={modLoadingId === item.id}
                                  onClick={() => void handleLoadModAttachment(item.id, 'preview')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-light-surface border border-light-outline-variant text-navy-900 font-label text-label-sm hover:bg-soft-blue cursor-pointer"
                                >
                                  <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                                    {modPreviewId === item.id ? 'visibility_off' : 'visibility'}
                                  </span>
                                  <span>{modPreviewId === item.id ? 'Hide preview' : 'Preview'}</span>
                                </button>
                              )}
                            </div>
                          )}
                          {modPreviewId === item.id && modPreviewUrl && modAttachmentCache[item.id] && (
                            <div className="pt-1">
                              {modAttachmentCache[item.id].mimeType === 'application/pdf' ? (
                                <iframe
                                  src={modPreviewUrl}
                                  title={modAttachmentCache[item.id].fileName}
                                  className="w-full h-64 rounded border border-light-outline-variant bg-white"
                                />
                              ) : (
                                <img
                                  src={modPreviewUrl}
                                  alt={modAttachmentCache[item.id].fileName}
                                  className="max-h-60 w-auto mx-auto rounded border border-light-outline-variant object-contain"
                                />
                              )}
                            </div>
                          )}
                        </div>
                      )}
                      <div className="flex items-center gap-gutter-xs pt-1">
                        <button
                          type="button"
                          onClick={() => void handleModerationDecision(item, 'approved')}
                          className="px-2.5 py-1 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-navy-900 cursor-pointer whitespace-nowrap"
                        >
                          Publish
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleModerationDecision(item, 'rejected')}
                          className="px-2.5 py-1 rounded bg-light-surface border border-light-outline-variant text-danger font-label text-label-md hover:bg-danger-container cursor-pointer whitespace-nowrap"
                        >
                          Reject
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (inspectingModId === item.id) {
                              setInspectingModId(null);
                              if (modPreviewId === item.id) setModPreviewId(null);
                            } else {
                              setInspectingModId(item.id);
                            }
                          }}
                          className="px-2.5 py-1 rounded bg-light-surface border border-light-outline-variant text-navy-900 font-label text-label-md hover:bg-soft-blue cursor-pointer whitespace-nowrap"
                        >
                          {inspectingModId === item.id ? 'Hide' : 'Inspect'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </article>
          </div>

          {/* Publish Resources & Tests */}
          <section className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-lg">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm border-b border-light-outline-variant pb-gutter-md">
              <div className="flex flex-col gap-1">
                <h2 className="font-title text-title-lg text-navy-900">
                  Publish {activeInstitution.shortName} resources &amp; tests by year
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Add study materials, question banks, or scheduled practice tests directly to {activeInstitution.shortName}&apos;s Resource Library.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
              <form
                onSubmit={handlePublishItem}
                className="lg:col-span-6 p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-md"
              >
                <div className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-navy-900">Content type</span>
                  <div className="grid grid-cols-2 gap-gutter-sm">
                    <button
                      type="button"
                      onClick={() => setContentKind('Resource')}
                      className={`px-3 py-2 rounded font-label text-label-md flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                        contentKind === 'Resource'
                          ? 'bg-light-primary text-light-on-primary'
                          : 'bg-light-surface border border-light-outline-variant text-navy-900 hover:bg-soft-blue'
                      }`}
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">menu_book</span>
                      <span>Study resource</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setContentKind('Test')}
                      className={`px-3 py-2 rounded font-label text-label-md flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                        contentKind === 'Test'
                          ? 'bg-light-primary text-light-on-primary'
                          : 'bg-light-surface border border-light-outline-variant text-navy-900 hover:bg-soft-blue'
                      }`}
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">quiz</span>
                      <span>Practice test</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md text-navy-900">Target student year</span>
                    <select
                      value={targetYear}
                      onChange={(e) => setTargetYear(e.target.value as '1st Year' | '2nd Year' | '3rd Year' | '4th Year')}
                      className="w-full px-3 py-2 rounded bg-light-surface border border-light-outline-variant text-body-md text-light-on-surface"
                    >
                      <option value="1st Year">1st Year</option>
                      <option value="2nd Year">2nd Year</option>
                      <option value="3rd Year">3rd Year</option>
                      <option value="4th Year">4th Year</option>
                    </select>
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md text-navy-900">Department / Course</span>
                    <input
                      type="text"
                      value={departmentCourse}
                      onChange={(e) => setDepartmentCourse(e.target.value)}
                      placeholder="e.g. CSE • CS-501"
                      className="w-full px-3 py-2 rounded bg-light-surface border border-light-outline-variant text-body-md text-light-on-surface"
                    />
                  </label>
                </div>

                {contentKind === 'Resource' && (
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md text-navy-900">Resource category</span>
                    <select
                      value={resourceCategory}
                      onChange={(e) =>
                        setResourceCategory(
                          e.target.value as Exclude<ResourceItem['type'], 'Practice Tests'>
                        )
                      }
                      className="w-full px-3 py-2 rounded bg-light-surface border border-light-outline-variant text-body-md text-light-on-surface"
                    >
                      <option value="Notes">Notes</option>
                      <option value="PYQs">PYQs</option>
                      <option value="Lab Manuals">Lab Manuals</option>
                      <option value="Project References">Project References</option>
                    </select>
                  </label>
                )}

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-navy-900">Resource or test title</span>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={140}
                    value={publishTitle}
                    onChange={(e) => setPublishTitle(e.target.value)}
                    placeholder="e.g. DBMS Mid-Sem Question Bank (PDF)"
                    className="w-full px-3 py-2 rounded bg-light-surface border border-light-outline-variant text-body-md text-light-on-surface"
                  />
                </label>

                {/* Real PDF / File Attachment Picker for Admin Publishing */}
                <div className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-navy-900">
                    Attach PDF or study file <span className="text-light-on-surface-variant font-body">(optional, max 500 KB)</span>
                  </span>
                  <input
                    ref={adminFileInputRef}
                    type="file"
                    accept={RESOURCE_FILE_ACCEPT}
                    onChange={(e) => void handleAdminFileChange(e)}
                    className="hidden"
                    id="admin-resource-file-input"
                  />
                  {publishAttachment ? (
                    <div className="p-2.5 rounded bg-soft-blue border border-light-primary/30 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="material-symbols-outlined text-title-md text-light-primary shrink-0" aria-hidden="true">
                          {publishAttachment.mimeType === 'application/pdf' ? 'picture_as_pdf' : 'attach_file'}
                        </span>
                        <div className="flex flex-col min-w-0">
                          <span className="font-label text-label-md text-navy-900 truncate">
                            {publishAttachment.fileName}
                          </span>
                          <span className="font-body text-body-sm text-light-on-surface-variant">
                            {formatFileSize(publishAttachment.sizeBytes)}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setPublishAttachment(null);
                          if (adminFileInputRef.current) adminFileInputRef.current.value = '';
                        }}
                        className="px-2.5 py-1 rounded bg-light-surface border border-light-outline-variant text-danger font-label text-label-sm hover:bg-danger-container cursor-pointer shrink-0"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <label
                      htmlFor="admin-resource-file-input"
                      className="p-3 rounded border border-dashed border-light-outline-variant bg-light-surface hover:bg-soft-blue/50 hover:border-light-primary transition-colors flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="material-symbols-outlined text-title-lg text-light-primary shrink-0" aria-hidden="true">
                          upload_file
                        </span>
                        <span className="font-body text-body-sm text-navy-900 truncate">
                          Upload PDF, DOC/DOCX, PPT/PPTX, image, TXT, or ZIP
                        </span>
                      </div>
                      <span className="px-2.5 py-1 rounded bg-light-surface-container-low border border-light-outline-variant text-navy-900 font-label text-label-sm shrink-0">
                        Choose file
                      </span>
                    </label>
                  )}
                  {publishFileError && (
                    <p className="font-body text-body-sm text-danger">{publishFileError}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm items-end">
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md text-navy-900">Notes / Format label</span>
                    <input
                      type="text"
                      value={attachmentLabel}
                      onChange={(e) => setAttachmentLabel(e.target.value)}
                      className="w-full px-3 py-2 rounded bg-light-surface border border-light-outline-variant text-body-md text-light-on-surface"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={publishing}
                    className="px-gutter-md py-2 rounded bg-light-primary text-light-on-primary hover:bg-navy-900 font-label text-label-lg flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">publish</span>
                    <span>{publishing ? 'Publishing...' : 'Publish item'}</span>
                  </button>
                </div>
              </form>

              <div className="lg:col-span-6 flex flex-col gap-gutter-sm">
                <h3 className="font-title text-title-md text-navy-900">Live published resources</h3>
                <div className="flex flex-col divide-y divide-light-outline-variant border border-light-outline-variant rounded-md px-gutter-md">
                  {publishedByAdmin.map((item) => (
                    <div key={item.id} className="py-3 flex items-center justify-between gap-gutter-sm">
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <span className="font-title text-title-sm text-navy-900 truncate">{item.title}</span>
                        <span className="font-body text-body-sm text-light-on-surface-variant truncate">{item.meta}</span>
                        {item.hasAttachment && item.attachmentName && (
                          <span className="inline-flex items-center gap-1 font-label text-label-sm text-light-primary truncate">
                            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                              {item.attachmentMime === 'application/pdf' ? 'picture_as_pdf' : 'attach_file'}
                            </span>
                            <span className="truncate">{item.attachmentName}</span>
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onNavigate('resources')}
                          className="px-2.5 py-1 rounded bg-light-surface border border-light-outline-variant text-navy-900 font-label text-label-md hover:bg-soft-blue cursor-pointer whitespace-nowrap"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteResource(instId, item.id)}
                          className="px-2 py-1 rounded bg-light-surface border border-light-outline-variant text-danger font-label text-label-md hover:bg-danger-container cursor-pointer whitespace-nowrap"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                  {publishedByAdmin.length === 0 && (
                    <p className="py-4 font-body text-body-sm text-light-on-surface-variant">
                      No published resources yet.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Admin-Only Club Creation & Student Manager Delegation */}
          <section className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-lg">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm border-b border-light-outline-variant pb-gutter-md">
              <div className="flex flex-col gap-1">
                <h2 className="font-title text-title-lg text-navy-900">
                  {activeInstitution.shortName} clubs &amp; student managers
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Create clubs and assign a Student Manager who can post official club announcements, edit club details, and create discussion sub-groups.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
              <form
                onSubmit={handleCreateClub}
                className="lg:col-span-5 p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-md"
              >
                <h3 className="font-title text-title-md text-navy-900">Create new club</h3>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-navy-900">Club name</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={clubName}
                    onChange={(e) => setClubName(e.target.value)}
                    placeholder="e.g. AI & Data Science Society"
                    className="w-full px-3 py-2 rounded bg-light-surface border border-light-outline-variant text-body-md text-light-on-surface"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-navy-900">Category</span>
                  <select
                    value={clubCategory}
                    onChange={(e) => setClubCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded bg-light-surface border border-light-outline-variant text-body-md text-light-on-surface"
                  >
                    <option>Technical Society</option>
                    <option>Hardware &amp; Robotics</option>
                    <option>Creative &amp; Media</option>
                    <option>Cultural &amp; Literary</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-navy-900">Description</span>
                  <textarea
                    rows={2}
                    maxLength={400}
                    value={clubDescription}
                    onChange={(e) => setClubDescription(e.target.value)}
                    placeholder="What this club focuses on..."
                    className="w-full px-3 py-2 rounded bg-light-surface border border-light-outline-variant text-body-md text-light-on-surface"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-navy-900">Assign Club Student Manager</span>
                  <select
                    value={clubManagerUid}
                    onChange={(e) => setClubManagerUid(e.target.value)}
                    className="w-full px-3 py-2 rounded bg-light-surface border border-light-outline-variant text-body-md text-light-on-surface"
                  >
                    {managerOptions.map((cand) => (
                      <option key={cand.uid} value={cand.uid}>
                        {cand.label}
                      </option>
                    ))}
                  </select>
                </label>

                <button
                  type="submit"
                  disabled={creatingClub}
                  className="px-gutter-md py-2 rounded bg-light-primary text-light-on-primary hover:bg-navy-900 font-label text-label-lg flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">add_circle</span>
                  <span>{creatingClub ? 'Creating...' : 'Create club & assign manager'}</span>
                </button>
              </form>

              <div className="lg:col-span-7 flex flex-col gap-gutter-sm">
                <h3 className="font-title text-title-md text-navy-900">Managed clubs &amp; delegated students</h3>
                <div className="flex flex-col divide-y divide-light-outline-variant border border-light-outline-variant rounded-md px-gutter-md">
                  {clubs.map((club) => (
                    <div key={club.id} className="py-3.5 flex flex-col gap-2">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
                        <div className="flex flex-col gap-1">
                          <span className="font-title text-title-sm text-navy-900">{club.name}</span>
                          <span className="font-body text-body-sm text-light-on-surface-variant">
                            {club.memberCount} member{club.memberCount === 1 ? '' : 's'} • Manager: {club.leadManager}
                          </span>
                        </div>
                        <div className="flex items-center gap-gutter-xs shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingClubId(editingClubId === club.id ? null : club.id);
                              setEditManagerUid(club.managerUid || adminUid);
                            }}
                            className="px-2.5 py-1.5 rounded bg-light-surface border border-light-outline-variant text-navy-900 font-label text-label-md hover:bg-soft-blue cursor-pointer whitespace-nowrap"
                          >
                            Change manager
                          </button>
                          <button
                            type="button"
                            onClick={() => onNavigate('club-detail', { clubId: club.id })}
                            className="px-2.5 py-1.5 rounded bg-soft-blue text-on-soft-blue font-label text-label-md hover:opacity-90 cursor-pointer whitespace-nowrap"
                          >
                            Manage
                          </button>
                        </div>
                      </div>

                      {editingClubId === club.id && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <select
                            aria-label={`Select new student manager for ${club.name}`}
                            value={editManagerUid}
                            onChange={(e) => setEditManagerUid(e.target.value)}
                            className="flex-1 min-w-48 px-3 py-1.5 rounded bg-light-surface-container-low border border-light-outline-variant text-body-sm text-light-on-surface"
                          >
                            {managerOptions.map((cand) => (
                              <option key={cand.uid} value={cand.uid}>
                                {cand.label}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => void handleSaveManagerChange(club.id)}
                            className="px-3 py-1.5 rounded bg-light-primary text-light-on-primary font-label text-label-md cursor-pointer whitespace-nowrap"
                          >
                            Save
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                  {clubs.length === 0 && (
                    <p className="py-4 font-body text-body-sm text-light-on-surface-variant">
                      No clubs created yet in {activeInstitution.shortName}.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}

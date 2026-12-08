import { useState } from 'react';
import { ClubItem, Institution, PageRoute, ResourceItem, UserProfile } from '../data/campusData';
import {
  AdminEntry,
  AdminRequestRecord,
  approveOrRejectResource,
  createClubByAdmin,
  decideAdminRequest,
  decideVerification,
  deleteResource,
  revokeUniversityAdmin,
  saveResource,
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
  const [targetYear, setTargetYear] = useState<'1st Year' | '2nd Year' | '3rd Year' | '4th Year'>('3rd Year');
  const [departmentCourse, setDepartmentCourse] = useState(
    instId === 'nitd' ? 'CSE • CS-301' : 'CSE • CS-501'
  );
  const [publishTitle, setPublishTitle] = useState('');
  const [attachmentLabel, setAttachmentLabel] = useState('PDF / Quiz Bank');
  const [publishing, setPublishing] = useState(false);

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
  const [processingAdminReqUid, setProcessingAdminReqUid] = useState<string | null>(null);

  const pendingAdminRequests = adminRequests.filter((r) => r.status === 'pending');
  const pendingVerifications = verifications.filter((v) => v.status === 'pending');
  const pendingResources = resources.filter((r) => r.status === 'pending');
  const publishedByAdmin = resources.filter((r) => r.status === 'published' || r.status === 'approved');
  const verifiedMemberCount = members.filter((m) => m.verified).length;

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
      showBanner(`Revoked admin role for ${entry.name} at ${activeInstitution.shortName}.`);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not revoke admin access.');
    }
  };

  const handleVerificationDecision = async (ver: VerificationRecord, decision: 'approved' | 'rejected') => {
    setErrorMsg(null);
    try {
      await decideVerification(instId, ver, decision);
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
      showBanner(
        decision === 'approved'
          ? `Published "${res.title}" to ${activeInstitution.shortName} Resource Library.`
          : `Marked "${res.title}" as rejected.`
      );
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Moderation update failed.');
    }
  };

  const handlePublishItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!publishTitle.trim()) return;
    setErrorMsg(null);
    setPublishing(true);
    try {
      await saveResource(
        instId,
        adminUid,
        adminName,
        true,
        {
          title: publishTitle.trim(),
          meta: `${targetYear} • ${departmentCourse} • Published by ${activeInstitution.shortName} Admin`,
          year: targetYear,
          type: contentKind === 'Test' ? 'Practice Tests' : 'Notes',
          badgeType: contentKind === 'Test' ? 'Practice Test' : 'Resource',
          statusLabel: 'Admin Published',
          statusVariant: 'navy',
          icon: contentKind === 'Test' ? 'quiz' : 'menu_book',
          courseCode: departmentCourse.split('•').pop()?.trim() || 'CS-501',
          summary: `Published by ${activeInstitution.shortName} Faculty Admin for ${targetYear} students (${attachmentLabel.trim() || 'Campus material'}).`,
        },
        { publishDirect: true }
      );
      showBanner(`Published "${publishTitle.trim()}" for ${activeInstitution.shortName} ${targetYear} students.`);
      setPublishTitle('');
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
              onClick={() => onNavigate('academics')}
              className="flex items-center gap-gutter-sm px-gutter-sm py-2 rounded text-on-navy-900 hover:bg-navy-800 font-label text-label-lg text-left cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-lg text-ice-200" aria-hidden="true">school</span>
              <span>Academics</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('resources')}
              className="flex items-center gap-gutter-sm px-gutter-sm py-2 rounded text-on-navy-900 hover:bg-navy-800 font-label text-label-lg text-left cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-lg text-ice-200" aria-hidden="true">folder_open</span>
              <span>Resource Library</span>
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

          {/* Teacher & Admin Onboarding Approvals + Approved Teachers Roster */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
            <article className="lg:col-span-7 bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex flex-col gap-1 border-b border-light-outline-variant pb-gutter-sm">
                <h2 className="font-title text-title-lg text-navy-900">
                  Teacher &amp; Admin onboarding requests
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Approve new teachers applying for {activeInstitution.shortName} administrator privileges. Approved teachers gain full admin access to {activeInstitution.shortName} only.
                </p>
              </div>

              {adminRequests.length === 0 ? (
                <p className="font-body text-body-sm text-light-on-surface-variant py-3">
                  No teacher onboarding applications for {activeInstitution.shortName} yet. New faculty members can apply from the Teacher / Admin Portal.
                </p>
              ) : (
                <div className="flex flex-col divide-y divide-light-outline-variant">
                  {adminRequests.map((req) => (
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
                      {req.status === 'pending' ? (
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
                      ) : (
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-label text-label-md shrink-0 ${
                            req.status === 'approved'
                              ? 'bg-success-container text-on-success-container'
                              : 'bg-danger-container text-on-danger-container'
                          }`}
                        >
                          {req.status === 'approved' ? 'Approved' : 'Declined'}
                        </span>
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
                        <button
                          type="button"
                          onClick={() => void handleRevokeAdmin(entry)}
                          className="px-2.5 py-1 rounded bg-light-surface border border-light-outline-variant text-danger font-label text-label-md hover:bg-danger-container cursor-pointer shrink-0 whitespace-nowrap"
                        >
                          Revoke
                        </button>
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
                      className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm"
                    >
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
                      {inspectingModId === item.id && (
                        <p className="font-body text-body-sm text-navy-900 bg-light-surface p-2 rounded border border-light-outline-variant mt-1">
                          {item.summary}
                        </p>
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
                          onClick={() => setInspectingModId((cur) => (cur === item.id ? null : item.id))}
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

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-navy-900">Resource or test title</span>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={140}
                    value={publishTitle}
                    onChange={(e) => setPublishTitle(e.target.value)}
                    placeholder="e.g. DBMS Mid-Sem Mock Test (45 mins)"
                    className="w-full px-3 py-2 rounded bg-light-surface border border-light-outline-variant text-body-md text-light-on-surface"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm items-end">
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md text-navy-900">Notes / Format</span>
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

import { useEffect, useState } from 'react';
import { Institution, PageRoute } from '../data/campusData';
import {
  AdminEntry,
  AdminRequestRecord,
  redeemJudgeInviteCode,
  submitAdminOnboardingRequest,
  subscribeOwnAdminRequest,
  subscribeUniversityAdminRecord,
} from '../lib/campusFirestore';

interface AdminLoginViewProps {
  institutions: Institution[];
  activeInstitutionId: string;
  institutionLocked: boolean;
  uid: string | null;
  signedInName: string | null;
  signedInEmail: string | null;
  isSuperAdmin: boolean;
  signingIn: boolean;
  authError: string | null;
  onSignInWithGoogle: () => void;
  onSwitchAccount: () => void;
  onEnterAdminPanel: (institutionId: string) => void;
  onNavigate: (route: PageRoute) => void;
}

const DEPARTMENTS = [
  'Computer Science & Engineering (CSE)',
  'Electronics & Communication (ECE)',
  'Information Technology (IT)',
  'Mechanical Engineering (ME)',
  'Electrical Engineering (EE)',
  'Civil Engineering (CE)',
  'Administration & Dean Office',
];

export function AdminLoginView({
  institutions,
  activeInstitutionId,
  institutionLocked,
  uid,
  signedInName,
  signedInEmail,
  isSuperAdmin,
  signingIn,
  authError,
  onSignInWithGoogle,
  onSwitchAccount,
  onEnterAdminPanel,
  onNavigate,
}: AdminLoginViewProps) {
  const [selectedInstId, setSelectedInstId] = useState<string>(activeInstitutionId || 'bcet');
  const [ownAdminRecord, setOwnAdminRecord] = useState<AdminEntry | null>(null);
  const [ownRequest, setOwnRequest] = useState<AdminRequestRecord | null>(null);
  const [checkingRole, setCheckingRole] = useState(false);

  // Teacher / Admin onboarding form state
  const [fullName, setFullName] = useState(signedInName || '');
  const [department, setDepartment] = useState(DEPARTMENTS[0]);
  const [designation, setDesignation] = useState('Assistant Professor');
  const [employeeId, setEmployeeId] = useState('');
  const [editingRequest, setEditingRequest] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  // ---- Judge / Reviewer Invite Code Redemption (Temporary for Project Evaluation) ----
  const [showJudgeBox, setShowJudgeBox] = useState(false);
  const [judgeCodeInput, setJudgeCodeInput] = useState('');
  const [redeemingJudgeCode, setRedeemingJudgeCode] = useState(false);
  const [judgeCodeError, setJudgeCodeError] = useState<string | null>(null);

  useEffect(() => {
    if (institutionLocked && !isSuperAdmin) {
      setSelectedInstId(activeInstitutionId);
    }
  }, [activeInstitutionId, institutionLocked, isSuperAdmin]);

  useEffect(() => {
    if (signedInName && !fullName) {
      setFullName(signedInName);
    }
  }, [signedInName, fullName]);

  useEffect(() => {
    if (!uid) {
      setOwnAdminRecord(null);
      setOwnRequest(null);
      return;
    }
    setCheckingRole(true);
    let adminLoaded = false;
    let reqLoaded = false;
    const doneCheck = () => {
      if (adminLoaded && reqLoaded) setCheckingRole(false);
    };
    const unsubAdmin = subscribeUniversityAdminRecord(selectedInstId, uid, (rec) => {
      setOwnAdminRecord(rec);
      adminLoaded = true;
      doneCheck();
    });
    const unsubReq = subscribeOwnAdminRequest(selectedInstId, uid, (req) => {
      setOwnRequest(req);
      if (req && !editingRequest) {
        setFullName(req.name || signedInName || '');
        setDepartment(req.department || DEPARTMENTS[0]);
        setDesignation(req.designation || 'Assistant Professor');
        setEmployeeId(req.employeeId || '');
      }
      reqLoaded = true;
      doneCheck();
    });
    return () => {
      unsubAdmin();
      unsubReq();
    };
  }, [uid, selectedInstId, signedInName, editingRequest]);

  const selectedInst = institutions.find((i) => i.id === selectedInstId) ?? institutions[0];
  const hasAdminAccess = isSuperAdmin || Boolean(ownAdminRecord);

  const handleSubmitOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uid || !signedInEmail) return;
    if (!fullName.trim() || !designation.trim() || !employeeId.trim()) return;
    setSubmitError(null);
    setSubmitSuccess(null);
    setSubmitting(true);
    try {
      await submitAdminOnboardingRequest(selectedInstId, uid, {
        name: fullName.trim(),
        email: signedInEmail,
        department,
        designation: designation.trim(),
        employeeId: employeeId.trim(),
      });
      setEditingRequest(false);
      setSubmitSuccess(
        `Request submitted to ${selectedInst.shortName} administrators. Once an existing admin approves your request, you can enter the Admin Panel immediately.`
      );
    } catch (err: unknown) {
      setSubmitError(
        err instanceof Error ? err.message : 'Could not submit admin onboarding request.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRedeemJudgeCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uid || !signedInEmail || !judgeCodeInput.trim()) return;
    setJudgeCodeError(null);
    setRedeemingJudgeCode(true);
    try {
      await redeemJudgeInviteCode(
        selectedInstId,
        uid,
        {
          name: fullName.trim() || signedInName || 'Project Reviewer',
          email: signedInEmail,
        },
        judgeCodeInput
      );
      setJudgeCodeInput('');
      setShowJudgeBox(false);
      onEnterAdminPanel(selectedInstId);
    } catch (err: unknown) {
      setJudgeCodeError(
        err instanceof Error
          ? err.message
          : 'Invalid or inactive invite code. Please check the code and try again.'
      );
    } finally {
      setRedeemingJudgeCode(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between p-gutter-lg bg-light-surface-container-low text-light-on-surface font-body antialiased">
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between gap-gutter-md">
        <button
          type="button"
          onClick={() => onNavigate(signedInEmail ? 'dashboard' : 'signin')}
          className="flex items-center gap-gutter-sm text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded cursor-pointer"
        >
          <svg className="w-8 h-8 shrink-0" viewBox="0 0 32 32" fill="none" aria-hidden="true">
            <rect width="32" height="32" rx="8" fill="#1B365D" />
            <circle cx="16" cy="16" r="7.5" stroke="#60C1E5" strokeWidth="2" />
            <ellipse cx="16" cy="16" rx="11" ry="4.5" transform="rotate(-25 16 16)" stroke="#FFFFFF" strokeWidth="1.75" />
          </svg>
          <span className="font-title text-title-lg text-navy-900">unisphere</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate(signedInEmail ? 'dashboard' : 'signin')}
          className="text-light-primary font-label text-label-md hover:underline cursor-pointer"
        >
          {signedInEmail ? 'Return to campus workspace →' : 'Back to sign-in →'}
        </button>
      </header>

      <main className="w-full max-w-lg mx-auto my-auto py-gutter-lg">
        <article className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-xl shadow-sm flex flex-col gap-gutter-lg">
          <header className="flex flex-col gap-gutter-xs">
            <div className="flex items-center gap-gutter-sm">
              <span className="inline-flex items-center justify-center w-9 h-9 rounded bg-navy-900 text-on-navy-900 shrink-0">
                <span className="material-symbols-outlined text-title-lg text-sky-400" aria-hidden="true">
                  admin_panel_settings
                </span>
              </span>
              <span className="font-label text-label-md text-light-primary">
                Teachers &amp; Campus Administrators
              </span>
            </div>
            <h1 className="font-headline text-headline-md text-navy-900 pt-gutter-xs">
              Teacher / Admin Portal
            </h1>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Approved faculty administrators manage verifications, clubs, and academics for their university. New teachers can apply for admin approval below.
            </p>
          </header>

          {authError && (
            <div
              role="alert"
              className="p-3 rounded bg-danger-container border border-light-outline-variant text-on-danger-container font-body text-body-sm flex items-start gap-2"
            >
              <span className="material-symbols-outlined text-title-md shrink-0 mt-0.5" aria-hidden="true">
                error
              </span>
              <span>{authError}</span>
            </div>
          )}

          {!signedInEmail ? (
            <div className="flex flex-col gap-gutter-md">
              <button
                type="button"
                disabled={signingIn}
                onClick={onSignInWithGoogle}
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-3 rounded bg-navy-900 text-on-navy-900 hover:bg-light-primary font-label text-label-lg transition-colors duration-state-change disabled:opacity-60 cursor-pointer"
              >
                <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-light-surface text-navy-900 font-title text-title-sm" aria-hidden="true">
                  G
                </span>
                <span>{signingIn ? 'Verifying Google account...' : 'Sign in with Google as Teacher / Admin'}</span>
              </button>
              <div className="p-gutter-md rounded bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-1">
                <span className="font-title text-title-sm text-navy-900">New teacher onboarding</span>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Sign in with your Google account first. If you are not an approved admin yet, you will be guided to submit your university, department, and faculty ID for approval by an existing admin.
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-gutter-md">
              {/* Target University Selector */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="admin-uni-select" className="font-label text-label-md text-navy-900">
                    University workspace
                  </label>
                  {institutionLocked && !isSuperAdmin && (
                    <span className="font-label text-label-md text-light-on-surface-variant">
                      Locked to your campus
                    </span>
                  )}
                </div>
                <select
                  id="admin-uni-select"
                  value={selectedInstId}
                  disabled={institutionLocked && !isSuperAdmin}
                  onChange={(e) => {
                    setSelectedInstId(e.target.value);
                    setSubmitSuccess(null);
                    setSubmitError(null);
                    setEditingRequest(false);
                  }}
                  className="w-full px-3 py-2.5 rounded bg-light-surface-container-low border border-light-outline-variant text-body-md text-light-on-surface disabled:opacity-70"
                >
                  {institutions.map((inst) => (
                    <option key={inst.id} value={inst.id}>
                      {inst.fullName} ({inst.shortName})
                    </option>
                  ))}
                </select>
              </div>

              {checkingRole ? (
                <div className="py-4 font-body text-body-sm text-light-on-surface-variant">
                  Checking administrator status for {selectedInst.shortName}...
                </div>
              ) : hasAdminAccess ? (
                <div className="flex flex-col gap-gutter-md">
                  <div className="p-gutter-md rounded bg-success-container border border-light-outline-variant text-on-success-container flex items-start gap-gutter-sm">
                    <span className="material-symbols-outlined text-title-lg shrink-0 mt-0.5" aria-hidden="true">
                      verified_user
                    </span>
                    <div className="flex flex-col gap-0.5">
                      <span className="font-title text-title-sm">
                        {isSuperAdmin
                          ? `Global Super-Admin (${selectedInst.shortName})`
                          : `${selectedInst.shortName} Teacher / Admin Verified`}
                      </span>
                      <span className="font-body text-body-sm">{signedInEmail}</span>
                      {ownAdminRecord && (
                        <span className="font-body text-body-sm">
                          {ownAdminRecord.designation} • {ownAdminRecord.department}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onEnterAdminPanel(selectedInstId)}
                    className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-3 rounded bg-navy-900 text-on-navy-900 hover:bg-light-primary font-label text-label-lg transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      lock_open
                    </span>
                    <span>Open {selectedInst.shortName} Admin Panel</span>
                  </button>
                </div>
              ) : ownRequest && ownRequest.status === 'pending' && !editingRequest ? (
                <div className="flex flex-col gap-gutter-md">
                  <div className="p-gutter-md rounded bg-soft-blue border border-light-outline-variant flex items-start gap-gutter-sm">
                    <span className="material-symbols-outlined text-title-lg text-light-primary shrink-0 mt-0.5" aria-hidden="true">
                      hourglass_top
                    </span>
                    <div className="flex flex-col gap-1">
                      <span className="font-title text-title-sm text-navy-900">
                        Admin onboarding request pending
                      </span>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        Your application for <strong>{selectedInst.shortName}</strong> is waiting for approval from an existing {selectedInst.shortName} admin or the Global Super-Admin.
                      </p>
                      <div className="pt-1 font-body text-body-sm text-navy-900">
                        {ownRequest.name} • {ownRequest.designation} • {ownRequest.department} • ID: {ownRequest.employeeId}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingRequest(true)}
                      className="flex-1 px-gutter-md py-2.5 rounded bg-light-surface border border-light-outline-variant text-navy-900 hover:bg-soft-blue font-label text-label-md transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Edit request details
                    </button>
                    <button
                      type="button"
                      onClick={onSwitchAccount}
                      className="flex-1 px-gutter-md py-2.5 rounded bg-light-surface border border-light-outline-variant text-light-on-surface-variant hover:text-navy-900 font-label text-label-md transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Switch Google account
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmitOnboarding} className="flex flex-col gap-gutter-md">
                  {ownRequest?.status === 'rejected' && !editingRequest && (
                    <div className="p-3 rounded bg-danger-container border border-light-outline-variant text-on-danger-container font-body text-body-sm">
                      Your previous admin request for {selectedInst.shortName} was declined. You may update your faculty details below and resubmit.
                    </div>
                  )}

                  {submitSuccess && (
                    <div className="p-3 rounded bg-success-container border border-light-outline-variant text-on-success-container font-body text-body-sm">
                      {submitSuccess}
                    </div>
                  )}

                  {submitError && (
                    <div role="alert" className="p-3 rounded bg-danger-container border border-light-outline-variant text-on-danger-container font-body text-body-sm">
                      {submitError}
                    </div>
                  )}

                  <div className="p-3 rounded bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-0.5">
                    <span className="font-title text-title-sm text-navy-900">
                      Apply for Teacher / Admin onboarding
                    </span>
                    <span className="font-body text-body-sm text-light-on-surface-variant">
                      Signed in as <strong>{signedInEmail}</strong>. Existing {selectedInst.shortName} admins will review and approve your faculty credentials.
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-md text-navy-900">Full name</span>
                      <input
                        type="text"
                        required
                        minLength={2}
                        maxLength={80}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Dr. / Prof. Full Name"
                        className="w-full px-3 py-2 rounded bg-light-surface-container-low border border-light-outline-variant text-body-md text-light-on-surface"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-md text-navy-900">Faculty / Employee ID</span>
                      <input
                        type="text"
                        required
                        minLength={2}
                        maxLength={60}
                        value={employeeId}
                        onChange={(e) => setEmployeeId(e.target.value)}
                        placeholder={`e.g. ${selectedInst.code}-FAC-104`}
                        className="w-full px-3 py-2 rounded bg-light-surface-container-low border border-light-outline-variant text-body-md text-light-on-surface"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-md text-navy-900">Department</span>
                      <select
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        className="w-full px-3 py-2 rounded bg-light-surface-container-low border border-light-outline-variant text-body-md text-light-on-surface"
                      >
                        {DEPARTMENTS.map((dept) => (
                          <option key={dept} value={dept}>
                            {dept}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-md text-navy-900">Designation</span>
                      <input
                        type="text"
                        required
                        minLength={2}
                        maxLength={80}
                        value={designation}
                        onChange={(e) => setDesignation(e.target.value)}
                        placeholder="e.g. Assistant Professor, HOD"
                        className="w-full px-3 py-2 rounded bg-light-surface-container-low border border-light-outline-variant text-body-md text-light-on-surface"
                      />
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex-1 px-gutter-md py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-navy-900 font-label text-label-lg transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
                    >
                      {submitting ? 'Submitting request...' : `Request ${selectedInst.shortName} Admin Access`}
                    </button>
                    {editingRequest && (
                      <button
                        type="button"
                        onClick={() => setEditingRequest(false)}
                        className="px-gutter-md py-2.5 rounded bg-light-surface border border-light-outline-variant text-navy-900 hover:bg-soft-blue font-label text-label-md cursor-pointer whitespace-nowrap"
                      >
                        Cancel
                      </button>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-light-outline-variant">
                    <button
                      type="button"
                      onClick={onSwitchAccount}
                      className="text-light-primary font-label text-label-md hover:underline cursor-pointer"
                    >
                      Switch Google account
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('dashboard')}
                      className="text-light-on-surface-variant hover:text-navy-900 font-label text-label-md hover:underline cursor-pointer"
                    >
                      Student workspace →
                    </button>
                  </div>
                </form>
              )}

              {/* Judge / Reviewer Invite Code Redemption (hidden by default; zero hardcoded secrets) */}
              {!checkingRole && !hasAdminAccess && (
                <div className="pt-gutter-sm border-t border-light-outline-variant flex flex-col gap-gutter-sm">
                  <button
                    type="button"
                    onClick={() => {
                      setShowJudgeBox((v) => !v);
                      setJudgeCodeError(null);
                    }}
                    className="inline-flex items-center justify-between gap-2 text-left font-label text-label-md text-light-primary hover:underline cursor-pointer"
                  >
                    <span>Have a Judge / Reviewer invite code?</span>
                    <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                      {showJudgeBox ? 'expand_less' : 'expand_more'}
                    </span>
                  </button>

                  {showJudgeBox && (
                    <form
                      onSubmit={(e) => void handleRedeemJudgeCode(e)}
                      className="p-gutter-md rounded bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-sm"
                    >
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-md text-navy-900">
                          Reviewer invite code ({selectedInst.shortName})
                        </span>
                        <input
                          type="password"
                          autoComplete="off"
                          required
                          value={judgeCodeInput}
                          onChange={(e) => setJudgeCodeInput(e.target.value)}
                          placeholder="Enter private invite code"
                          className="w-full px-3 py-2 rounded bg-light-surface border border-light-outline-variant font-mono text-body-md text-light-on-surface"
                        />
                      </label>
                      {judgeCodeError && (
                        <p role="alert" className="font-body text-body-sm text-danger">
                          {judgeCodeError}
                        </p>
                      )}
                      <button
                        type="submit"
                        disabled={redeemingJudgeCode || !judgeCodeInput.trim()}
                        className="w-full px-gutter-md py-2 rounded bg-navy-900 text-on-navy-900 hover:bg-light-primary font-label text-label-md disabled:opacity-50 cursor-pointer"
                      >
                        {redeemingJudgeCode
                          ? 'Verifying invite code...'
                          : `Unlock ${selectedInst.shortName} Admin Panel`}
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>
          )}

          <footer className="pt-gutter-md border-t border-light-outline-variant flex items-center justify-between gap-gutter-sm">
            <span className="font-body text-body-sm text-light-on-surface-variant">
              University-scoped admin permissions enforced by Firestore rules
            </span>
          </footer>
        </article>
      </main>

      <footer className="max-w-5xl w-full mx-auto text-center">
        <span className="font-body text-body-sm text-light-on-surface-variant">
          Unisphere Teacher &amp; Admin Governance • Per-university isolation
        </span>
      </footer>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { Institution, UserProfile } from '../data/campusData';
import {
  attachmentToBlobUrl,
  formatFileSize,
  ID_CARD_FILE_ACCEPT,
  isInlinePreviewableMime,
  readFileAsIdCardAttachment,
  ResourceAttachmentPayload,
} from '../lib/campusFirestore';

export interface OnboardingVerificationPayload {
  rollNumber?: string;
  idCardAttachment?: ResourceAttachmentPayload | null;
}

interface OnboardingViewProps {
  currentUser: UserProfile;
  institutions: Institution[];
  activeInstitution: Institution;
  institutionLocked: boolean;
  isSuperAdmin: boolean;
  onCompleteOnboarding: (
    chosenInstitutionId: string,
    profileUpdates: Partial<UserProfile>,
    verificationSubmission?: OnboardingVerificationPayload | null
  ) => Promise<void>;
  onOpenAdminPortal: () => void;
  onCancelToDashboard?: () => void;
  onBackToSignIn: () => void;
}

const STEPS = [
  { step: 1, label: 'Institution' },
  { step: 2, label: 'Academics' },
  { step: 3, label: 'Profile' },
  { step: 4, label: 'Verification' },
] as const;

const DEPT_CODE_MAP: Record<string, string> = {
  'Computer Science & Engineering (CSE)': 'CSE',
  'Information Technology (IT)': 'IT',
  'Electronics & Communication (ECE)': 'ECE',
  'Electrical Engineering (EE)': 'EE',
  'Mechanical Engineering (ME)': 'ME',
};

const ADMISSION_YEARS = ['2026', '2025', '2024', '2023', '2022'] as const;
const CURRENT_YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year'] as const;
const SEMESTERS = [
  'Semester 1',
  'Semester 2',
  'Semester 3',
  'Semester 4',
  'Semester 5',
  'Semester 6',
  'Semester 7',
  'Semester 8',
] as const;

export function computeCurrentYearFromAdmission(admissionYearStr: string): string {
  const startYear = Number.parseInt(admissionYearStr, 10);
  if (Number.isNaN(startYear)) return '1st Year';
  const yearsElapsed = new Date().getFullYear() - startYear;
  if (yearsElapsed <= 1) return '1st Year';
  if (yearsElapsed === 2) return '2nd Year';
  if (yearsElapsed === 3) return '3rd Year';
  return '4th Year';
}

export function OnboardingView({
  currentUser,
  institutions,
  activeInstitution,
  institutionLocked,
  isSuperAdmin,
  onCompleteOnboarding,
  onOpenAdminPortal,
  onCancelToDashboard,
  onBackToSignIn,
}: OnboardingViewProps) {
  const initialAdmissionYear = currentUser.admissionYear || '2024';

  const [step, setStep] = useState<number>(institutionLocked ? 2 : 1);
  const [chosenInstId, setChosenInstId] = useState<string>(activeInstitution.id);
  const [department, setDepartment] = useState(currentUser.department);
  const [program, setProgram] = useState(currentUser.program);
  const [admissionYear, setAdmissionYear] = useState(initialAdmissionYear);
  const [currentYear, setCurrentYear] = useState(() =>
    currentUser.onboarded
      ? currentUser.currentYear
      : computeCurrentYearFromAdmission(initialAdmissionYear)
  );
  const [semester, setSemester] = useState(currentUser.semester || 'Semester 1');
  const [name, setName] = useState(currentUser.name);
  const [bio, setBio] = useState(currentUser.bio);
  const [skillsInput, setSkillsInput] = useState(currentUser.skills.join(', '));
  const [collegeIdNumber, setCollegeIdNumber] = useState('');
  const [idCardAttachment, setIdCardAttachment] = useState<ResourceAttachmentPayload | null>(null);
  const [idCardError, setIdCardError] = useState<string | null>(null);
  const [showIdPreview, setShowIdPreview] = useState(false);
  const [idPreviewUrl, setIdPreviewUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const idFileInputRef = useRef<HTMLInputElement | null>(null);

  const chosenInstitution =
    institutions.find((i) => i.id === chosenInstId) ?? activeInstitution;
  const canChangeInstitution = !institutionLocked || isSuperAdmin;
  const deptCode = DEPT_CODE_MAP[department] || 'CSE';

  useEffect(() => {
    if (!showIdPreview || !idCardAttachment || !isInlinePreviewableMime(idCardAttachment.mimeType)) {
      setIdPreviewUrl(null);
      return;
    }
    const url = attachmentToBlobUrl(idCardAttachment);
    setIdPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [showIdPreview, idCardAttachment]);

  const handleAdmissionYearChange = (nextAdmissionYear: string) => {
    setAdmissionYear(nextAdmissionYear);
    setCurrentYear(computeCurrentYearFromAdmission(nextAdmissionYear));
  };

  const handleIdFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIdCardError(null);
    try {
      const payload = await readFileAsIdCardAttachment(file);
      setIdCardAttachment(payload);
      setShowIdPreview(false);
    } catch (err: unknown) {
      setIdCardError(err instanceof Error ? err.message : 'Could not attach ID card file.');
    } finally {
      if (idFileInputRef.current) idFileInputRef.current.value = '';
    }
  };

  const handleFinish = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const parsedSkills = skillsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const initials =
        name
          .trim()
          .split(/\s+/)
          .slice(0, 2)
          .map((part) => part[0]?.toUpperCase() || '')
          .join('') || 'US';

      const trimmedRoll = collegeIdNumber.trim();
      const shouldSubmitVerification =
        !currentUser.verified && (Boolean(idCardAttachment) || trimmedRoll.length > 0);

      await onCompleteOnboarding(
        chosenInstitution.id,
        {
          name: name.trim() || currentUser.name,
          initials,
          department,
          departmentCode: deptCode,
          program,
          admissionYear,
          currentYear,
          semester,
          bio: bio.trim() || `Student at ${chosenInstitution.fullName}.`,
          skills: parsedSkills.length > 0 ? parsedSkills : ['TypeScript'],
          subtitle: `${program} ${department.replace(/\s*\([^)]*\)/, '')} • ${currentYear} (${semester.replace('Semester ', 'Sem ')}) • ${chosenInstitution.shortName}`,
          onboarded: true,
        },
        shouldSubmitVerification
          ? {
              rollNumber: trimmedRoll,
              idCardAttachment,
            }
          : null
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface-container-low text-light-on-surface font-body antialiased">
      {/* Top Header */}
      <header className="bg-light-surface border-b border-light-outline-variant px-gutter-md lg:px-gutter-xl py-4 flex items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-sm">
          <svg className="w-8 h-8 shrink-0" viewBox="0 0 32 32" fill="none" aria-hidden="true">
            <rect width="32" height="32" rx="8" fill="#1B365D" />
            <circle cx="16" cy="16" r="7.5" stroke="#60C1E5" strokeWidth="2" />
            <ellipse cx="16" cy="16" rx="11" ry="4.5" transform="rotate(-25 16 16)" stroke="#FFFFFF" strokeWidth="1.75" />
          </svg>
          <span className="font-title text-title-lg text-navy-900">unisphere</span>
        </div>
        <div className="flex flex-wrap items-center gap-gutter-md">
          <span className="font-body text-body-sm text-light-on-surface-variant">
            Account setup • Step {step} of 4
          </span>
          {!institutionLocked && (
            <button
              type="button"
              onClick={onOpenAdminPortal}
              className="font-label text-label-md text-light-primary hover:underline cursor-pointer"
            >
              Applying as Teacher / Admin? →
            </button>
          )}
          {institutionLocked && onCancelToDashboard && (
            <button
              type="button"
              onClick={onCancelToDashboard}
              className="font-label text-label-md text-light-primary hover:underline cursor-pointer"
            >
              Return to workspace
            </button>
          )}
        </div>
      </header>

      {/* Main Step-Based Wizard */}
      <main className="flex-1 p-gutter-md lg:p-gutter-xl max-w-3xl w-full mx-auto flex flex-col gap-gutter-lg justify-center">
        {/* 4-Step Progress Indicator */}
        <nav aria-label="Onboarding progress" className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-md shadow-sm">
          <ol className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-md">
            {STEPS.map((s) => {
              const completed = s.step < step;
              const current = s.step === step;
              return (
                <li key={s.step} aria-current={current ? 'step' : undefined}>
                  <button
                    type="button"
                    onClick={() => setStep(s.step)}
                    className="flex items-center gap-gutter-sm text-left w-full cursor-pointer"
                  >
                    {completed ? (
                      <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-success text-on-success shrink-0">
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          check
                        </span>
                      </span>
                    ) : (
                      <span
                        className={`inline-flex items-center justify-center w-7 h-7 rounded-full font-label text-label-md shrink-0 ${
                          current
                            ? 'bg-light-primary text-light-on-primary'
                            : 'bg-light-surface-container-high text-light-on-surface-variant'
                        }`}
                      >
                        {s.step}
                      </span>
                    )}
                    <div className="flex flex-col">
                      <span
                        className={`font-label text-label-md ${
                          current ? 'text-light-primary' : 'text-light-on-surface-variant'
                        }`}
                      >
                        Step {s.step}
                      </span>
                      <span
                        className={`font-title text-title-sm ${
                          completed || current ? 'text-navy-900' : 'text-light-on-surface-variant'
                        }`}
                      >
                        {s.label}
                      </span>
                    </div>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        {/* Step 1: Institution */}
        {step === 1 && (
          <article className="bg-light-surface border border-light-outline-variant rounded-lg p-gutter-xl shadow-sm flex flex-col gap-gutter-lg">
            <header className="flex flex-col gap-gutter-xs">
              <h1 className="font-headline text-headline-md text-navy-900">Select your university</h1>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Every university runs in a completely isolated database space. Students cannot see clubs, messages, or members from other universities, and your choice is locked after setup.
              </p>
            </header>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              {institutions.map((inst) => {
                const selected = inst.id === chosenInstitution.id;
                const lockedOut = !canChangeInstitution && !selected;
                return (
                  <button
                    key={inst.id}
                    type="button"
                    disabled={lockedOut}
                    onClick={() => {
                      if (canChangeInstitution) {
                        setChosenInstId(inst.id);
                      }
                    }}
                    className={`p-gutter-md rounded-md border text-left flex items-start gap-gutter-sm transition-colors ${
                      selected
                        ? 'bg-soft-blue border-light-primary'
                        : lockedOut
                          ? 'bg-light-surface-container-low border-light-outline-variant opacity-50 cursor-not-allowed'
                          : 'bg-light-surface border-light-outline-variant hover:bg-light-surface-container-low cursor-pointer'
                    }`}
                  >
                    <span className="inline-flex items-center justify-center w-9 h-9 rounded bg-navy-900 text-on-navy-900 font-title text-title-sm shrink-0">
                      {inst.code}
                    </span>
                    <div className="flex flex-col min-w-0">
                      <span className="font-title text-title-sm text-navy-900">{inst.shortName}</span>
                      <span className="font-body text-body-sm text-light-on-surface-variant">{inst.fullName}</span>
                      <span className="font-label text-label-md text-light-primary mt-1">{inst.campus}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {!canChangeInstitution && (
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Your account is locked to <strong>{chosenInstitution.fullName}</strong> for cross-university data isolation.
              </p>
            )}

            <footer className="pt-gutter-md border-t border-light-outline-variant flex items-center justify-between gap-gutter-md">
              <button
                type="button"
                onClick={onBackToSignIn}
                className="inline-flex items-center gap-1.5 px-gutter-md py-2.5 rounded bg-light-surface border border-light-outline-variant text-navy-900 font-label text-label-lg hover:bg-soft-blue transition-colors duration-state-change cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_back
                </span>
                <span>Sign out</span>
              </button>

              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-1.5 px-gutter-md py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-navy-900 transition-colors duration-state-change cursor-pointer"
              >
                <span>Continue to Academics</span>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_forward
                </span>
              </button>
            </footer>
          </article>
        )}

        {/* Step 2: Academic Details */}
        {step === 2 && (
          <article className="bg-light-surface border border-light-outline-variant rounded-lg p-gutter-xl shadow-sm flex flex-col gap-gutter-lg">
            <header className="flex flex-col gap-gutter-xs">
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <h1 className="font-headline text-headline-md text-navy-900">Your academic details</h1>
                <span className="px-2.5 py-1 rounded-full bg-soft-blue text-on-soft-blue font-label text-label-md">
                  Campus: {chosenInstitution.shortName}
                </span>
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant">
                We use your department and semester to surface relevant timetables, previous-year papers, and classmates in {chosenInstitution.shortName}.
              </p>
            </header>

            <form className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md" onSubmit={(e) => e.preventDefault()}>
              <label className="flex flex-col gap-gutter-xs sm:col-span-2">
                <span className="font-label text-label-md text-navy-900">Department</span>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full px-gutter-md py-2.5 rounded bg-light-surface border border-light-outline-variant text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-soft-blue focus:outline-none"
                >
                  <option>Computer Science &amp; Engineering (CSE)</option>
                  <option>Information Technology (IT)</option>
                  <option>Electronics &amp; Communication (ECE)</option>
                  <option>Electrical Engineering (EE)</option>
                  <option>Mechanical Engineering (ME)</option>
                </select>
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-navy-900">Program</span>
                <select
                  value={program}
                  onChange={(e) => setProgram(e.target.value)}
                  className="w-full px-gutter-md py-2.5 rounded bg-light-surface border border-light-outline-variant text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-soft-blue focus:outline-none"
                >
                  <option>B.Tech</option>
                  <option>M.Tech</option>
                  <option>MCA</option>
                  <option>MBA</option>
                </select>
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-navy-900">Admission year</span>
                <select
                  value={admissionYear}
                  onChange={(e) => handleAdmissionYearChange(e.target.value)}
                  className="w-full px-gutter-md py-2.5 rounded bg-light-surface border border-light-outline-variant text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-soft-blue focus:outline-none"
                >
                  {ADMISSION_YEARS.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-navy-900">Current year</span>
                <select
                  value={currentYear}
                  onChange={(e) => setCurrentYear(e.target.value)}
                  className="w-full px-gutter-md py-2.5 rounded bg-light-surface border border-light-outline-variant text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-soft-blue focus:outline-none"
                >
                  {CURRENT_YEARS.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Auto-updated from your admission year
                </span>
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-navy-900">Current semester</span>
                <select
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                  className="w-full px-gutter-md py-2.5 rounded bg-light-surface border border-light-outline-variant text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-soft-blue focus:outline-none"
                >
                  {SEMESTERS.map((sem) => (
                    <option key={sem} value={sem}>
                      {sem}
                    </option>
                  ))}
                </select>
              </label>
            </form>

            <footer className="pt-gutter-md border-t border-light-outline-variant flex items-center justify-between gap-gutter-md">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1.5 px-gutter-md py-2.5 rounded bg-light-surface border border-light-outline-variant text-navy-900 font-label text-label-lg hover:bg-soft-blue transition-colors duration-state-change cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_back
                </span>
                <span>Back</span>
              </button>

              <button
                type="button"
                onClick={() => setStep(3)}
                className="inline-flex items-center gap-1.5 px-gutter-md py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-navy-900 transition-colors duration-state-change cursor-pointer"
              >
                <span>Continue to Profile</span>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_forward
                </span>
              </button>
            </footer>
          </article>
        )}

        {/* Step 3: Profile */}
        {step === 3 && (
          <article className="bg-light-surface border border-light-outline-variant rounded-lg p-gutter-xl shadow-sm flex flex-col gap-gutter-lg">
            <header className="flex flex-col gap-gutter-xs">
              <h1 className="font-headline text-headline-md text-navy-900">Your campus profile</h1>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Help peers, seniors, and project teams in {chosenInstitution.shortName} recognize your interests and skills.
              </p>
            </header>

            <div className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-navy-900">Full name</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-gutter-md py-2.5 rounded bg-light-surface border border-light-outline-variant text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-soft-blue focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-navy-900">About &amp; academic interests</span>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full px-gutter-md py-2.5 rounded bg-light-surface border border-light-outline-variant text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-soft-blue focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-navy-900">Skills (comma separated)</span>
                <input
                  type="text"
                  value={skillsInput}
                  onChange={(e) => setSkillsInput(e.target.value)}
                  className="w-full px-gutter-md py-2.5 rounded bg-light-surface border border-light-outline-variant text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-soft-blue focus:outline-none"
                />
              </label>
            </div>

            <footer className="pt-gutter-md border-t border-light-outline-variant flex items-center justify-between gap-gutter-md">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-1.5 px-gutter-md py-2.5 rounded bg-light-surface border border-light-outline-variant text-navy-900 font-label text-label-lg hover:bg-soft-blue transition-colors duration-state-change cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_back
                </span>
                <span>Back</span>
              </button>

              <button
                type="button"
                onClick={() => setStep(4)}
                className="inline-flex items-center gap-1.5 px-gutter-md py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-navy-900 transition-colors duration-state-change cursor-pointer"
              >
                <span>Continue to Verification</span>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_forward
                </span>
              </button>
            </footer>
          </article>
        )}

        {/* Step 4: Verification */}
        {step === 4 && (
          <article className="bg-light-surface border border-light-outline-variant rounded-lg p-gutter-xl shadow-sm flex flex-col gap-gutter-lg">
            <header className="flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between gap-gutter-sm">
                <h1 className="font-headline text-headline-md text-navy-900">Campus verification</h1>
                <span
                  className={`px-2.5 py-0.5 rounded-full font-label text-label-md ${
                    idCardAttachment
                      ? 'bg-success-container text-on-success-container'
                      : 'bg-soft-blue text-on-soft-blue'
                  }`}
                >
                  {idCardAttachment ? 'ID Card Attached' : 'Optional'}
                </span>
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Upload your {chosenInstitution.shortName} student ID card (PDF or JPG/PNG) for verification by {chosenInstitution.shortName} campus administrators. Only you and campus admins can view your ID card.
              </p>
            </header>

            <div className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-navy-900">University Roll / ID Number</span>
                <input
                  type="text"
                  value={collegeIdNumber}
                  onChange={(e) => setCollegeIdNumber(e.target.value)}
                  placeholder={`e.g. ${chosenInstitution.code}-${deptCode}-${admissionYear}-042`}
                  className="w-full px-gutter-md py-2.5 rounded bg-light-surface border border-light-outline-variant font-mono text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-soft-blue focus:outline-none"
                />
              </label>

              <input
                ref={idFileInputRef}
                type="file"
                accept={ID_CARD_FILE_ACCEPT}
                onChange={(e) => void handleIdFileSelect(e)}
                className="sr-only"
                aria-label="Upload college ID card file"
              />

              <div className="p-gutter-lg rounded-md bg-soft-blue border border-light-outline-variant flex flex-col gap-gutter-md">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
                  <div className="flex items-start gap-gutter-sm min-w-0">
                    <span className="material-symbols-outlined text-headline-md text-light-primary shrink-0" aria-hidden="true">
                      {idCardAttachment ? 'verified_user' : 'badge'}
                    </span>
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span className="font-title text-title-sm text-navy-900 truncate">
                        {idCardAttachment
                          ? idCardAttachment.fileName
                          : 'Upload college ID card (PDF, JPG, PNG, WEBP)'}
                      </span>
                      <span className="font-body text-body-sm text-light-on-surface-variant">
                        {idCardAttachment
                          ? `${formatFileSize(idCardAttachment.sizeBytes)} • Private to you and ${chosenInstitution.shortName} admins`
                          : `Max file size: 500 KB • Reviewed by ${chosenInstitution.shortName} faculty admins`}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-gutter-xs shrink-0">
                    {idCardAttachment && isInlinePreviewableMime(idCardAttachment.mimeType) && (
                      <button
                        type="button"
                        onClick={() => setShowIdPreview((v) => !v)}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded bg-light-surface border border-light-outline-variant text-navy-900 font-label text-label-md hover:bg-light-surface-container-low cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                          {showIdPreview ? 'visibility_off' : 'visibility'}
                        </span>
                        <span>{showIdPreview ? 'Hide' : 'Preview'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => idFileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-gutter-md py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-navy-900 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                        upload_file
                      </span>
                      <span>{idCardAttachment ? 'Replace file' : 'Attach ID card'}</span>
                    </button>

                    {idCardAttachment && (
                      <button
                        type="button"
                        onClick={() => {
                          setIdCardAttachment(null);
                          setShowIdPreview(false);
                          setIdCardError(null);
                        }}
                        className="px-3 py-2 rounded bg-light-surface border border-light-outline-variant text-danger font-label text-label-md hover:bg-danger-container cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                {idCardError && (
                  <p className="font-body text-body-sm text-danger">{idCardError}</p>
                )}

                {showIdPreview && idPreviewUrl && idCardAttachment && (
                  <div className="pt-gutter-sm border-t border-light-outline-variant">
                    {idCardAttachment.mimeType === 'application/pdf' ? (
                      <iframe
                        src={idPreviewUrl}
                        title={idCardAttachment.fileName}
                        className="w-full h-72 rounded border border-light-outline-variant bg-white"
                      />
                    ) : (
                      <img
                        src={idPreviewUrl}
                        alt={idCardAttachment.fileName}
                        className="max-h-72 w-auto mx-auto rounded border border-light-outline-variant object-contain bg-white"
                      />
                    )}
                  </div>
                )}
              </div>
            </div>

            <footer className="pt-gutter-md border-t border-light-outline-variant flex items-center justify-between gap-gutter-md">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="inline-flex items-center gap-1.5 px-gutter-md py-2.5 rounded bg-light-surface border border-light-outline-variant text-navy-900 font-label text-label-lg hover:bg-soft-blue transition-colors duration-state-change cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_back
                </span>
                <span>Back</span>
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => void handleFinish()}
                className="inline-flex items-center gap-1.5 px-gutter-md py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-navy-900 transition-colors duration-state-change disabled:opacity-60 cursor-pointer"
              >
                <span>{saving ? 'Entering workspace...' : `Join ${chosenInstitution.shortName} Workspace`}</span>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  check_circle
                </span>
              </button>
            </footer>
          </article>
        )}
      </main>
    </div>
  );
}

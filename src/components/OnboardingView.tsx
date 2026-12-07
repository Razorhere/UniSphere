import { useState } from 'react';
import { Institution, UserProfile } from '../data/campusData';

interface OnboardingViewProps {
  currentUser: UserProfile;
  institutions: Institution[];
  activeInstitution: Institution;
  onSelectInstitution: (inst: Institution) => void;
  onSaveProfile: (updates: Partial<UserProfile>) => void;
  onSubmitVerification?: () => void;
  onComplete: () => void;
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

export function OnboardingView({
  currentUser,
  institutions,
  activeInstitution,
  onSelectInstitution,
  onSaveProfile,
  onSubmitVerification,
  onComplete,
  onBackToSignIn,
}: OnboardingViewProps) {
  const [step, setStep] = useState<number>(2);
  const [department, setDepartment] = useState(currentUser.department);
  const [program, setProgram] = useState(currentUser.program);
  const [admissionYear, setAdmissionYear] = useState(currentUser.admissionYear);
  const [currentYear, setCurrentYear] = useState(currentUser.currentYear);
  const [semester, setSemester] = useState(currentUser.semester);
  const [name, setName] = useState(currentUser.name);
  const [bio, setBio] = useState(currentUser.bio);
  const [skillsInput, setSkillsInput] = useState(currentUser.skills.join(', '));
  const [collegeIdNumber, setCollegeIdNumber] = useState('BCET-CSE-2024-042');
  const [idUploaded, setIdUploaded] = useState(true);

  const handleFinish = () => {
    const deptCode = DEPT_CODE_MAP[department] || 'CSE';
    const parsedSkills = skillsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const initials = name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('') || 'AC';

    onSaveProfile({
      name: name.trim() || currentUser.name,
      initials,
      department,
      departmentCode: deptCode,
      program,
      admissionYear,
      currentYear,
      semester,
      bio: bio.trim() || currentUser.bio,
      skills: parsedSkills.length > 0 ? parsedSkills : currentUser.skills,
      subtitle: `${program} ${department.replace(/\s*\([^)]*\)/, '')} • ${currentYear} (${semester.replace('Semester ', 'Sem ')}) • ${activeInstitution.shortName}`,
      onboarded: true,
    });
    if (idUploaded && !currentUser.verified && onSubmitVerification) {
      onSubmitVerification();
    }
    onComplete();
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface-container-low text-light-on-surface font-body antialiased">
      {/* Top Header */}
      <header className="bg-light-surface border-b border-light-outline-variant px-gutter-md lg:px-gutter-xl py-4 flex items-center justify-between gap-gutter-md">
        <button
          type="button"
          onClick={onComplete}
          className="flex items-center gap-gutter-sm text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded"
        >
          <svg className="w-8 h-8 shrink-0" viewBox="0 0 32 32" fill="none" aria-hidden="true">
            <rect width="32" height="32" rx="8" fill="#1B365D" />
            <circle cx="16" cy="16" r="7.5" stroke="#60C1E5" strokeWidth="2" />
            <ellipse cx="16" cy="16" rx="11" ry="4.5" transform="rotate(-25 16 16)" stroke="#FFFFFF" strokeWidth="1.75" />
          </svg>
          <span className="font-title text-title-lg text-navy-900">unisphere</span>
        </button>
        <div className="flex items-center gap-gutter-md">
          <span className="font-body text-body-sm text-light-on-surface-variant">
            Account setup • Step {step} of 4
          </span>
          <button
            type="button"
            onClick={onComplete}
            className="font-label text-label-md text-light-primary hover:underline"
          >
            Skip to workspace
          </button>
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
                    className="flex items-center gap-gutter-sm text-left w-full"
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
              <h1 className="font-headline text-headline-md text-navy-900">Select your institution</h1>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Choose your verified campus workspace. BCET is active with full semester timetables and resource archives.
              </p>
            </header>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              {institutions.map((inst) => {
                const selected = inst.id === activeInstitution.id;
                return (
                  <button
                    key={inst.id}
                    type="button"
                    onClick={() => onSelectInstitution(inst)}
                    className={`p-gutter-md rounded-md border text-left flex items-start gap-gutter-sm transition-colors ${
                      selected
                        ? 'bg-soft-blue border-light-primary'
                        : 'bg-light-surface border-light-outline-variant hover:bg-light-surface-container-low'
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

            <footer className="pt-gutter-md border-t border-light-outline-variant flex items-center justify-between gap-gutter-md">
              <button
                type="button"
                onClick={onBackToSignIn}
                className="inline-flex items-center gap-1.5 px-gutter-md py-2.5 rounded bg-light-surface border border-light-outline-variant text-navy-900 font-label text-label-lg hover:bg-soft-blue transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_back
                </span>
                <span>Sign in</span>
              </button>

              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-1.5 px-gutter-md py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-navy-900 transition-colors duration-state-change"
              >
                <span>Continue to Academics</span>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_forward
                </span>
              </button>
            </footer>
          </article>
        )}

        {/* Step 2: Academic Details (Matches Onboarding.html) */}
        {step === 2 && (
          <article className="bg-light-surface border border-light-outline-variant rounded-lg p-gutter-xl shadow-sm flex flex-col gap-gutter-lg">
            <header className="flex flex-col gap-gutter-xs">
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <h1 className="font-headline text-headline-md text-navy-900">Your academic details</h1>
                <span className="px-2.5 py-1 rounded-full bg-soft-blue text-on-soft-blue font-label text-label-md">
                  Selected: {activeInstitution.shortName}
                </span>
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant">
                We use your department and semester to surface relevant timetables, previous-year papers, and classmates.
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
                  onChange={(e) => setAdmissionYear(e.target.value)}
                  className="w-full px-gutter-md py-2.5 rounded bg-light-surface border border-light-outline-variant text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-soft-blue focus:outline-none"
                >
                  <option>2024</option>
                  <option>2025</option>
                  <option>2023</option>
                  <option>2022</option>
                </select>
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-navy-900">Current year</span>
                <select
                  value={currentYear}
                  onChange={(e) => setCurrentYear(e.target.value)}
                  className="w-full px-gutter-md py-2.5 rounded bg-light-surface border border-light-outline-variant text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-soft-blue focus:outline-none"
                >
                  <option>3rd Year</option>
                  <option>1st Year</option>
                  <option>2nd Year</option>
                  <option>4th Year</option>
                </select>
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-navy-900">Current semester</span>
                <select
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                  className="w-full px-gutter-md py-2.5 rounded bg-light-surface border border-light-outline-variant text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-soft-blue focus:outline-none"
                >
                  <option>Semester 5</option>
                  <option>Semester 1</option>
                  <option>Semester 3</option>
                  <option>Semester 7</option>
                </select>
              </label>
            </form>

            {/* Verification Preview Banner */}
            <div className="p-gutter-md rounded bg-light-surface-container-low border border-light-outline-variant flex items-center justify-between gap-gutter-md">
              <div className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-title-lg text-light-primary" aria-hidden="true">
                  badge
                </span>
                <div className="flex flex-col">
                  <span className="font-title text-title-sm text-navy-900">
                    Next: Profile &amp; Campus Verification
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    You can upload your college ID card in Step 4 to unlock full directory messaging.
                  </span>
                </div>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-warning-container text-on-warning-container font-label text-label-md shrink-0">
                Pending
              </span>
            </div>

            <footer className="pt-gutter-md border-t border-light-outline-variant flex items-center justify-between gap-gutter-md">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1.5 px-gutter-md py-2.5 rounded bg-light-surface border border-light-outline-variant text-navy-900 font-label text-label-lg hover:bg-soft-blue transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_back
                </span>
                <span>Back</span>
              </button>

              <button
                type="button"
                onClick={() => setStep(3)}
                className="inline-flex items-center gap-1.5 px-gutter-md py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-navy-900 transition-colors duration-state-change"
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
                Help peers, seniors, and project teams recognize your interests and skills.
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
                className="inline-flex items-center gap-1.5 px-gutter-md py-2.5 rounded bg-light-surface border border-light-outline-variant text-navy-900 font-label text-label-lg hover:bg-soft-blue transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_back
                </span>
                <span>Back</span>
              </button>

              <button
                type="button"
                onClick={() => setStep(4)}
                className="inline-flex items-center gap-1.5 px-gutter-md py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-navy-900 transition-colors duration-state-change"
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
                <span className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-md">
                  {idUploaded ? 'ID Attached' : 'Pending'}
                </span>
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Verify your {activeInstitution.shortName} student ID to unlock direct messaging and peer directories.
              </p>
            </header>

            <div className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-navy-900">University Roll / ID Number</span>
                <input
                  type="text"
                  value={collegeIdNumber}
                  onChange={(e) => setCollegeIdNumber(e.target.value)}
                  className="w-full px-gutter-md py-2.5 rounded bg-light-surface border border-light-outline-variant font-mono text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-soft-blue focus:outline-none"
                />
              </label>

              <div className="p-gutter-lg rounded-md bg-soft-blue border border-light-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
                <div className="flex items-start gap-gutter-sm">
                  <span className="material-symbols-outlined text-headline-md text-light-primary shrink-0" aria-hidden="true">
                    verified_user
                  </span>
                  <div className="flex flex-col gap-0.5">
                    <span className="font-title text-title-sm text-navy-900">
                      {idUploaded ? 'BCET_Student_ID_2024.pdf attached' : 'Upload college ID card'}
                    </span>
                    <span className="font-body text-body-sm text-light-on-surface-variant">
                      Reviewed by campus moderators within 24 hours.
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIdUploaded((v) => !v)}
                  className="px-gutter-md py-2 rounded bg-light-surface border border-light-outline-variant text-navy-900 font-label text-label-md hover:bg-light-surface-container-low shrink-0"
                >
                  {idUploaded ? 'Replace file' : 'Attach ID'}
                </button>
              </div>
            </div>

            <footer className="pt-gutter-md border-t border-light-outline-variant flex items-center justify-between gap-gutter-md">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="inline-flex items-center gap-1.5 px-gutter-md py-2.5 rounded bg-light-surface border border-light-outline-variant text-navy-900 font-label text-label-lg hover:bg-soft-blue transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_back
                </span>
                <span>Back</span>
              </button>

              <button
                type="button"
                onClick={handleFinish}
                className="inline-flex items-center gap-1.5 px-gutter-md py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-navy-900 transition-colors duration-state-change"
              >
                <span>Enter Unisphere Workspace</span>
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

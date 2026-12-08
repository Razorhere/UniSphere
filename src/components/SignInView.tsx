interface SignInViewProps {
  onContinueWithGoogle: () => void;
  onAdminSignIn: () => void;
  signingIn?: boolean;
  authError?: string | null;
}

export function SignInView({
  onContinueWithGoogle,
  onAdminSignIn,
  signingIn = false,
  authError = null,
}: SignInViewProps) {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-light-surface-container-low text-light-on-surface font-body antialiased">
      {/* Left Brand & Illustration Panel */}
      <section className="lg:col-span-7 bg-navy-900 sidebar-navy text-on-navy-900 p-gutter-lg lg:p-gutter-xl flex flex-col justify-between gap-gutter-xl">
        <header className="flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <svg className="w-9 h-9 shrink-0" viewBox="0 0 32 32" fill="none" aria-hidden="true">
              <rect width="32" height="32" rx="8" fill="#005A9C" />
              <circle cx="16" cy="16" r="7.5" stroke="#60C1E5" strokeWidth="2" />
              <ellipse cx="16" cy="16" rx="11" ry="4.5" transform="rotate(-25 16 16)" stroke="#FFFFFF" strokeWidth="1.75" />
              <circle cx="22.5" cy="12" r="2" fill="#A0E0EF" />
            </svg>
            <span className="font-title text-title-lg text-on-navy-900 tracking-tight">unisphere</span>
          </div>
          <span className="px-3 py-1 rounded-full bg-navy-800 text-ice-200 font-label text-label-md">
            Multi-Campus Platform
          </span>
        </header>

        <div className="max-w-xl flex flex-col gap-gutter-lg my-auto">
          <div className="flex flex-col gap-gutter-md">
            <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-on-navy-900 text-balance">
              Your campus. Connected.
            </h1>
            <p className="font-body text-body-lg text-ice-200 max-w-prose text-pretty">
              Dedicated, isolated workspaces for every university — connecting students, faculty administrators, clubs, and academics in real time.
            </p>
          </div>

          <div className="p-gutter-lg rounded-lg bg-navy-800 border border-light-primary">
            <svg className="w-full h-48" viewBox="0 0 480 180" fill="none" aria-label="Abstract connected campus network diagram">
              <line x1="90" y1="90" x2="240" y2="48" stroke="#60C1E5" strokeWidth="1.5" strokeDasharray="4 4" />
              <line x1="90" y1="90" x2="240" y2="132" stroke="#A0E0EF" strokeWidth="1.5" />
              <line x1="240" y1="48" x2="390" y2="90" stroke="#A0E0EF" strokeWidth="1.5" />
              <line x1="240" y1="132" x2="390" y2="90" stroke="#60C1E5" strokeWidth="1.5" strokeDasharray="4 4" />
              <line x1="240" y1="48" x2="240" y2="132" stroke="#60C1E5" strokeWidth="1.5" />

              <circle cx="90" cy="90" r="24" fill="#1B365D" stroke="#60C1E5" strokeWidth="2" />
              <circle cx="90" cy="90" r="8" fill="#A0E0EF" />

              <circle cx="240" cy="48" r="22" fill="#005A9C" stroke="#FFFFFF" strokeWidth="2" />
              <circle cx="240" cy="48" r="7" fill="#FFFFFF" />

              <circle cx="240" cy="132" r="22" fill="#1B365D" stroke="#A0E0EF" strokeWidth="2" />
              <circle cx="240" cy="132" r="7" fill="#60C1E5" />

              <circle cx="390" cy="90" r="24" fill="#005A9C" stroke="#60C1E5" strokeWidth="2" />
              <circle cx="390" cy="90" r="8" fill="#FFFFFF" />
            </svg>
            <div className="grid grid-cols-3 gap-gutter-md pt-gutter-sm border-t border-navy-900">
              <div className="flex flex-col">
                <span className="font-title text-title-sm text-on-navy-900">Isolated Campuses</span>
                <span className="font-body text-body-sm text-ice-200">Separate university spaces</span>
              </div>
              <div className="flex flex-col">
                <span className="font-title text-title-sm text-on-navy-900">Verified Network</span>
                <span className="font-body text-body-sm text-ice-200">Connect before messaging</span>
              </div>
              <div className="flex flex-col">
                <span className="font-title text-title-sm text-on-navy-900">Faculty &amp; Clubs</span>
                <span className="font-body text-body-sm text-ice-200">Approved admin governance</span>
              </div>
            </div>
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-gutter-sm text-ice-200">
          <span className="font-body text-body-sm">
            Isolated spaces for BCET &amp; NIT Durgapur
          </span>
          <span className="font-label text-label-md">Student &amp; Faculty Workspace</span>
        </footer>
      </section>

      {/* Right Sign-In Card Panel */}
      <main className="lg:col-span-5 p-gutter-lg lg:p-gutter-xl flex items-center justify-center bg-light-surface-container-low">
        <article className="w-full max-w-md bg-light-surface border border-light-outline-variant rounded-md p-gutter-xl shadow-sm flex flex-col gap-gutter-lg">
          <header className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-md text-navy-900">Sign in to Unisphere</h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Students sign in with Google and choose their university during onboarding. Teachers can log in or apply for admin access via the Teacher Portal.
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

          <div className="flex flex-col gap-gutter-md">
            <button
              type="button"
              disabled={signingIn}
              onClick={onContinueWithGoogle}
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-3 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-navy-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors duration-state-change disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-light-surface text-navy-900 font-title text-title-sm" aria-hidden="true">
                G
              </span>
              <span>{signingIn ? 'Signing in with Google...' : 'Student Sign-In with Google'}</span>
            </button>

            <button
              type="button"
              onClick={onAdminSignIn}
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-3 rounded bg-light-surface border border-light-outline-variant text-navy-900 hover:bg-soft-blue font-label text-label-lg transition-colors duration-state-change cursor-pointer whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-title-md text-light-primary" aria-hidden="true">
                admin_panel_settings
              </span>
              <span>Teacher / Admin Portal</span>
            </button>

            <div className="p-gutter-md rounded bg-soft-blue border border-light-outline-variant flex items-start gap-gutter-sm">
              <span className="material-symbols-outlined text-title-lg text-light-primary shrink-0 mt-0.5" aria-hidden="true">
                verified_user
              </span>
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-title text-title-sm text-navy-900">Strict university separation</span>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Each university keeps its own private database space for clubs, messages, resources, and directories. New teachers request admin approval from existing university admins.
                </p>
              </div>
            </div>
          </div>

          <footer className="pt-gutter-md border-t border-light-outline-variant">
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Unisphere is an independent campus collaboration platform supporting separate workspaces per institution.
            </p>
          </footer>
        </article>
      </main>
    </div>
  );
}

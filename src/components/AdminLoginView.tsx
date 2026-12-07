import { Institution, PageRoute } from '../data/campusData';

interface AdminLoginViewProps {
  institutions: Institution[];
  signedInEmail: string | null;
  isAdmin: boolean;
  signingIn: boolean;
  authError: string | null;
  onSignInWithGoogle: () => void;
  onSwitchAccount: () => void;
  onEnterAdminPanel: () => void;
  onNavigate: (route: PageRoute) => void;
}

export function AdminLoginView({
  signedInEmail,
  isAdmin,
  signingIn,
  authError,
  onSignInWithGoogle,
  onSwitchAccount,
  onEnterAdminPanel,
  onNavigate,
}: AdminLoginViewProps) {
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
          {signedInEmail ? 'Return to student workspace →' : 'Student & faculty sign-in →'}
        </button>
      </header>

      <main className="w-full max-w-md mx-auto my-auto py-gutter-xl">
        <article className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-xl shadow-sm flex flex-col gap-gutter-lg">
          <header className="flex flex-col gap-gutter-xs">
            <div className="flex items-center gap-gutter-sm">
              <span className="inline-flex items-center justify-center w-9 h-9 rounded bg-navy-900 text-on-navy-900 shrink-0">
                <span className="material-symbols-outlined text-title-lg text-sky-400" aria-hidden="true">
                  admin_panel_settings
                </span>
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-soft-blue text-on-soft-blue font-label text-label-md">
                Role-Based Admin Access
              </span>
            </div>
            <h1 className="font-headline text-headline-md text-navy-900 pt-gutter-xs">
              Campus Administrator Portal
            </h1>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Administrator permissions are verified through Google Sign-In and enforced by database security rules.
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
                <span>{signingIn ? 'Verifying Google account...' : 'Sign in with Google'}</span>
              </button>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Sign in with an authorized campus administrator Google account to manage verifications, moderation queues, clubs, and academic schedules.
              </p>
            </div>
          ) : isAdmin ? (
            <div className="flex flex-col gap-gutter-md">
              <div className="p-gutter-md rounded bg-success-container border border-light-outline-variant text-on-success-container flex items-start gap-gutter-sm">
                <span className="material-symbols-outlined text-title-lg shrink-0 mt-0.5" aria-hidden="true">
                  verified_user
                </span>
                <div className="flex flex-col gap-0.5">
                  <span className="font-title text-title-sm">Administrator role verified</span>
                  <span className="font-body text-body-sm">{signedInEmail}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={onEnterAdminPanel}
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-3 rounded bg-navy-900 text-on-navy-900 hover:bg-light-primary font-label text-label-lg transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  lock_open
                </span>
                <span>Open Admin Panel</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-gutter-md">
              <div className="p-gutter-md rounded bg-warning-container border border-light-outline-variant text-on-warning-container flex items-start gap-gutter-sm">
                <span className="material-symbols-outlined text-title-lg shrink-0 mt-0.5" aria-hidden="true">
                  shield_lock
                </span>
                <div className="flex flex-col gap-1">
                  <span className="font-title text-title-sm">Standard member account</span>
                  <p className="font-body text-body-sm">
                    Signed in as <strong>{signedInEmail}</strong>. This account does not have Campus Admin privileges.
                  </p>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={onSwitchAccount}
                  className="w-full px-gutter-md py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-navy-900 font-label text-label-md transition-colors cursor-pointer"
                >
                  Switch Google account
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('dashboard')}
                  className="w-full px-gutter-md py-2.5 rounded bg-light-surface border border-light-outline-variant text-navy-900 hover:bg-soft-blue font-label text-label-md transition-colors cursor-pointer"
                >
                  Return to Student Workspace
                </button>
              </div>
            </div>
          )}

          <footer className="pt-gutter-md border-t border-light-outline-variant flex items-center justify-between gap-gutter-sm">
            <span className="font-body text-body-sm text-light-on-surface-variant">
              Protected by Firestore security rules
            </span>
          </footer>
        </article>
      </main>

      <footer className="max-w-5xl w-full mx-auto text-center">
        <span className="font-body text-body-sm text-light-on-surface-variant">
          Unisphere Administration • Role-based access control
        </span>
      </footer>
    </div>
  );
}

import { useState } from 'react';
import { Institution, PageRoute, ThemeMode, UserProfile } from '../data/campusData';
import type { PrivateAccountSettings } from '../lib/campusFirestore';

interface SettingsViewProps {
  currentUser: UserProfile;
  privateAccount: PrivateAccountSettings | null;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  institutionLocked: boolean;
  institutions: Institution[];
  activeInstitution: Institution;
  themeMode: ThemeMode;
  autoDarkAfter8pm: boolean;
  onChangeThemeMode: (mode: ThemeMode) => void;
  onToggleAutoDark: (enabled: boolean) => void;
  onUpdatePrivateSettings: (updates: Partial<Omit<PrivateAccountSettings, 'uid'>>) => void;
  onSelectInstitution: (inst: Institution) => void;
  onSignOut: () => void;
  onNavigate: (route: PageRoute) => void;
}

const SETTINGS_TABS = [
  'Appearance & Privacy',
  'Profile',
  'Notifications',
  'Connected Institution',
  'Security',
] as const;

export function SettingsView({
  currentUser,
  privateAccount,
  isAdmin,
  isSuperAdmin,
  institutionLocked,
  institutions,
  activeInstitution,
  themeMode,
  autoDarkAfter8pm,
  onChangeThemeMode,
  onToggleAutoDark,
  onUpdatePrivateSettings,
  onSelectInstitution,
  onSignOut,
  onNavigate,
}: SettingsViewProps) {
  const [activeTab, setActiveTab] = useState<(typeof SETTINGS_TABS)[number]>('Appearance & Privacy');
  const [savedNotice, setSavedNotice] = useState(false);

  const showInDirectory = privateAccount?.showProfileInDirectory ?? true;
  const emailNotifications = privateAccount?.emailNotifications ?? true;

  const flashSaved = () => {
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-xl pb-24 lg:pb-gutter-xl max-w-5xl w-full mx-auto flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <h1 className="font-headline text-headline-lg text-navy-900">Account &amp; Privacy Settings</h1>
        {savedNotice && (
          <span className="px-3 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-md">
            Settings saved
          </span>
        )}
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-gutter-sm border-b border-light-outline-variant pb-gutter-sm" role="tablist">
        {SETTINGS_TABS.map((tab) => {
          const active = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1.5 rounded font-label text-label-md transition-colors ${
                active
                  ? 'bg-soft-blue text-on-soft-blue'
                  : 'text-light-on-surface-variant hover:text-navy-900 hover:bg-light-surface'
              }`}
            >
              {tab}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Appearance & Privacy */}
      {activeTab === 'Appearance & Privacy' && (
        <>
          <article className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-title text-title-lg text-navy-900">Appearance &amp; Dark Mode</h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Choose how Unisphere looks across your desktop and mobile sessions.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
              <label
                className={`p-gutter-md rounded-md flex flex-col gap-gutter-sm cursor-pointer transition-colors ${
                  themeMode === 'light'
                    ? 'border-2 border-light-primary bg-soft-blue'
                    : 'border border-light-outline-variant bg-light-surface hover:border-light-primary'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-title text-title-sm text-navy-900">Light</span>
                  <input
                    type="radio"
                    name="theme"
                    checked={themeMode === 'light'}
                    onChange={() => {
                      onChangeThemeMode('light');
                      flashSaved();
                    }}
                    className="text-light-primary"
                  />
                </div>
                <div className="h-14 rounded bg-[#FFFFFF] border border-[#E3EAF0] p-2 flex items-center gap-2">
                  <div className="w-4 h-full rounded-sm bg-[#1B365D]" />
                  <div className="flex-1 h-3 rounded-sm bg-[#F5F8FB]" />
                </div>
                <span className="font-body text-body-sm text-navy-900">Default bright workspace</span>
              </label>

              <label
                className={`p-gutter-md rounded-md flex flex-col gap-gutter-sm cursor-pointer transition-colors ${
                  themeMode === 'dark'
                    ? 'border-2 border-light-primary bg-soft-blue'
                    : 'border border-light-outline-variant bg-light-surface hover:border-light-primary'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-title text-title-sm text-navy-900">Dark</span>
                  <input
                    type="radio"
                    name="theme"
                    checked={themeMode === 'dark'}
                    onChange={() => {
                      onChangeThemeMode('dark');
                      flashSaved();
                    }}
                    className="text-light-primary"
                  />
                </div>
                <div className="h-14 rounded bg-[#1B365D] border border-[#244370] p-2 flex items-center gap-2">
                  <div className="w-4 h-full rounded-sm bg-[#60C1E5]" />
                  <div className="flex-1 h-3 rounded-sm bg-[#244370]" />
                </div>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Low-glare navy surfaces
                </span>
              </label>

              <label
                className={`p-gutter-md rounded-md flex flex-col gap-gutter-sm cursor-pointer transition-colors ${
                  themeMode === 'system'
                    ? 'border-2 border-light-primary bg-soft-blue'
                    : 'border border-light-outline-variant bg-light-surface hover:border-light-primary'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-title text-title-sm text-navy-900">System</span>
                  <input
                    type="radio"
                    name="theme"
                    checked={themeMode === 'system'}
                    onChange={() => {
                      onChangeThemeMode('system');
                      flashSaved();
                    }}
                    className="text-light-primary"
                  />
                </div>
                <div className="h-14 rounded bg-[#F5F8FB] border border-[#E3EAF0] p-2 flex items-center gap-2">
                  <div className="w-4 h-full rounded-sm bg-[#1B365D]" />
                  <div className="flex-1 h-3 rounded-sm bg-[#FFFFFF]" />
                </div>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Match device preference
                </span>
              </label>
            </div>

            <label className="flex items-center justify-between gap-gutter-md pt-gutter-sm border-t border-light-outline-variant cursor-pointer">
              <div className="flex flex-col">
                <span className="font-title text-title-sm text-navy-900">
                  Automatically switch to Dark Mode after 8:00 PM
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Reduces eye strain during late-night study sessions.
                </span>
              </div>
              <input
                type="checkbox"
                checked={autoDarkAfter8pm}
                onChange={(e) => {
                  onToggleAutoDark(e.target.checked);
                  flashSaved();
                }}
                className="rounded border-light-outline-variant text-light-primary"
              />
            </label>
          </article>

          <article className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <h2 className="font-title text-title-lg text-navy-900">Privacy &amp; Institution</h2>
            <div className="flex items-center justify-between gap-gutter-md pb-gutter-md border-b border-light-outline-variant">
              <div className="flex flex-col">
                <span className="font-title text-title-sm text-navy-900">
                  Connection-gated direct messaging
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Only mutually connected peers in {activeInstitution.shortName} can start or exchange direct messages.
                </span>
              </div>
              <span className="font-label text-label-md text-on-success-container shrink-0">
                Enforced
              </span>
            </div>

            <label className="flex items-center justify-between gap-gutter-md pb-gutter-md border-b border-light-outline-variant cursor-pointer">
              <div className="flex flex-col">
                <span className="font-title text-title-sm text-navy-900">
                  Show my profile in Campus Network directory
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Displays your name, department, year, and skills. Your email is stored privately and never exposed.
                </span>
              </div>
              <input
                type="checkbox"
                checked={showInDirectory}
                onChange={(e) => {
                  onUpdatePrivateSettings({ showProfileInDirectory: e.target.checked });
                  flashSaved();
                }}
                className="rounded border-light-outline-variant text-light-primary"
              />
            </label>

            <div className="flex items-center justify-between gap-gutter-md">
              <div className="flex flex-col">
                <span className="font-title text-title-sm text-navy-900">Connected institution</span>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  {activeInstitution.fullName} ({activeInstitution.shortName})
                </span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-md">
                Active
              </span>
            </div>
          </article>
        </>
      )}

      {/* Tab 2: Profile */}
      {activeTab === 'Profile' && (
        <article className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-lg text-navy-900">Profile &amp; Academic Details</h2>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Signed in as {currentUser.name} • {currentUser.program} {currentUser.departmentCode} ({currentUser.semester})
          </p>
          <div className="flex flex-wrap gap-gutter-sm">
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="px-gutter-md py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-navy-900"
            >
              Open My Profile
            </button>
            <button
              type="button"
              onClick={() => onNavigate('onboarding')}
              className="px-gutter-md py-2 rounded bg-soft-blue text-on-soft-blue font-label text-label-md"
            >
              Run Academic Onboarding
            </button>
          </div>
        </article>
      )}

      {/* Tab 3: Notifications */}
      {activeTab === 'Notifications' && (
        <article className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-lg text-navy-900">Notification Preferences</h2>
          <label className="flex items-center justify-between gap-gutter-md cursor-pointer">
            <div className="flex flex-col">
              <span className="font-title text-title-sm text-navy-900">Email &amp; workspace activity alerts</span>
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Receive alerts for resource approvals, verifications, and campus announcements.
              </span>
            </div>
            <input
              type="checkbox"
              checked={emailNotifications}
              onChange={(e) => {
                onUpdatePrivateSettings({ emailNotifications: e.target.checked });
                flashSaved();
              }}
              className="rounded border-light-outline-variant text-light-primary"
            />
          </label>
        </article>
      )}

      {/* Tab 4: Connected Institution */}
      {activeTab === 'Connected Institution' && (
        <article className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-lg text-navy-900">Connected Institution</h2>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-0.5">
              <span className="font-title text-title-sm text-navy-900">{activeInstitution.fullName}</span>
              <span className="font-body text-body-sm text-light-on-surface-variant">{activeInstitution.campus}</span>
              {!isSuperAdmin && institutionLocked && (
                <span className="font-body text-body-sm text-light-on-surface-variant pt-1">
                  Locked to {activeInstitution.shortName} for strict cross-university isolation.
                </span>
              )}
            </div>
            {isSuperAdmin ? (
              <select
                aria-label="Switch active institution"
                value={activeInstitution.id}
                onChange={(e) => {
                  const inst = institutions.find((i) => i.id === e.target.value);
                  if (inst) {
                    onSelectInstitution(inst);
                    flashSaved();
                  }
                }}
                className="px-gutter-md py-2 rounded bg-light-surface border border-light-outline-variant font-label text-label-md text-navy-900"
              >
                {institutions.map((inst) => (
                  <option key={inst.id} value={inst.id}>
                    {inst.shortName} — {inst.campus}
                  </option>
                ))}
              </select>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-soft-blue text-on-soft-blue font-label text-label-md shrink-0">
                <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                  lock
                </span>
                <span>{activeInstitution.shortName} Isolated</span>
              </span>
            )}
          </div>
        </article>
      )}

      {/* Tab 5: Security */}
      {activeTab === 'Security' && (
        <article className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-lg text-navy-900">Session &amp; Administration</h2>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Signed in via Google as {privateAccount?.email || currentUser.name}.{' '}
            {isSuperAdmin
              ? 'Global Super-Admin role across all campuses.'
              : isAdmin
                ? `Verified Teacher / Campus Administrator for ${activeInstitution.shortName}.`
                : `Student member in ${activeInstitution.shortName}.`}
          </p>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <button
              type="button"
              onClick={() => onNavigate(isAdmin ? 'admin' : 'admin-login')}
              className="px-gutter-md py-2 rounded bg-navy-900 text-on-navy-900 font-label text-label-md hover:opacity-90 cursor-pointer"
            >
              {isAdmin ? 'Open Admin Panel' : 'Teacher / Admin Portal'}
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="px-gutter-md py-2 rounded bg-danger-container text-on-danger-container font-label text-label-md hover:opacity-90"
            >
              Sign out of workspace
            </button>
          </div>
        </article>
      )}
    </main>
  );
}

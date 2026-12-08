import React, { useEffect, useState } from 'react';
import {
  ClubItem,
  Institution,
  NotificationItem,
  OpportunityItem,
  PageRoute,
  ResourceItem,
  SubjectItem,
  UserProfile,
} from '../data/campusData';
import { Avatar } from './Avatar';

interface AppShellProps {
  activeRoute: PageRoute;
  onNavigate: (route: PageRoute, opts?: { memberId?: string; clubId?: string; aiPrompt?: string }) => void;
  currentUser: UserProfile;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  institutions: Institution[];
  activeInstitution: Institution;
  onSelectInstitution: (inst: Institution) => void;
  unreadMessagesCount: number;
  notifications: NotificationItem[];
  onMarkNotificationRead: (id: string) => void;
  onMarkAllNotificationsRead: () => void;
  members: UserProfile[];
  subjects: SubjectItem[];
  resources: ResourceItem[];
  clubs: ClubItem[];
  opportunities: OpportunityItem[];
  onSignOut: () => void;
  children: React.ReactNode;
}

export function AppShell({
  activeRoute,
  onNavigate,
  currentUser,
  isAdmin,
  isSuperAdmin,
  institutions,
  activeInstitution,
  onSelectInstitution,
  unreadMessagesCount,
  notifications,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  members,
  subjects,
  resources,
  clubs,
  opportunities,
  onSignOut,
  children,
}: AppShellProps) {
  const [instMenuOpen, setInstMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [moreDrawerOpen, setMoreDrawerOpen] = useState(false);

  const unreadNotifCount = notifications.filter((n) => n.unread).length;
  const anyMenuOpen = instMenuOpen || notifOpen || helpOpen || profileMenuOpen;

  useEffect(() => {
    if (!anyMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setInstMenuOpen(false);
        setNotifOpen(false);
        setHelpOpen(false);
        setProfileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [anyMenuOpen]);

  const isNavActive = (route: PageRoute) => {
    if (route === 'network' && activeRoute === 'member-profile') return true;
    if (route === 'clubs' && activeRoute === 'club-detail') return true;
    if (route === 'academics' && activeRoute === 'task') return true;
    return activeRoute === route;
  };

  const trimmedQuery = searchQuery.trim().toLowerCase();
  const searchResults = trimmedQuery
    ? {
        people: members.filter(
          (m) =>
            m.name.toLowerCase().includes(trimmedQuery) ||
            m.departmentCode.toLowerCase().includes(trimmedQuery) ||
            m.skills.some((s) => s.toLowerCase().includes(trimmedQuery))
        ),
        courses: subjects.filter(
          (s) =>
            s.code.toLowerCase().includes(trimmedQuery) ||
            s.name.toLowerCase().includes(trimmedQuery)
        ),
        resources: resources.filter(
          (r) =>
            r.title.toLowerCase().includes(trimmedQuery) ||
            r.courseCode.toLowerCase().includes(trimmedQuery)
        ),
        clubs: clubs.filter((c) => c.name.toLowerCase().includes(trimmedQuery)),
        opportunities: opportunities.filter((o) => o.title.toLowerCase().includes(trimmedQuery)),
      }
    : null;

  const totalSearchHits = searchResults
    ? searchResults.people.length +
      searchResults.courses.length +
      searchResults.resources.length +
      searchResults.clubs.length +
      searchResults.opportunities.length
    : 0;

  const navLinkClass = (route: PageRoute) => {
    const active = isNavActive(route);
    return active
      ? 'relative flex items-center justify-between gap-gutter-sm px-gutter-sm py-2 rounded bg-navy-800 text-on-navy-900 font-label text-label-lg w-full text-left'
      : 'flex items-center justify-between gap-gutter-sm px-gutter-sm py-2 rounded text-on-navy-900 hover:bg-navy-800 font-label text-label-lg transition-colors duration-state-change w-full text-left';
  };

  const closeAllMenus = () => {
    setInstMenuOpen(false);
    setNotifOpen(false);
    setHelpOpen(false);
    setProfileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-light-surface-container-low text-light-on-surface font-body antialiased">
      {/* Click-outside backdrop for open header/sidebar dropdowns */}
      {anyMenuOpen && (
        <div
          className="fixed inset-0 z-10"
          aria-hidden="true"
          onClick={closeAllMenus}
        />
      )}

      {/* Left Navigation Sidebar (Desktop) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 min-h-screen bg-navy-900 sidebar-navy text-on-navy-900 border-r border-navy-800 lg:sticky lg:top-0 lg:h-screen z-20">
        {/* Brand + Institution Switcher */}
        <div className="p-gutter-md flex flex-col gap-gutter-md border-b border-navy-800">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="flex items-center gap-gutter-sm px-gutter-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded text-left"
          >
            <svg className="w-8 h-8 shrink-0" viewBox="0 0 32 32" fill="none" aria-hidden="true">
              <rect width="32" height="32" rx="8" fill="#005A9C" />
              <circle cx="16" cy="16" r="7.5" stroke="#60C1E5" strokeWidth="2" />
              <ellipse cx="16" cy="16" rx="11" ry="4.5" transform="rotate(-25 16 16)" stroke="#FFFFFF" strokeWidth="1.75" />
              <circle cx="22.5" cy="12" r="2" fill="#A0E0EF" />
            </svg>
            <span className="font-title text-title-lg text-on-navy-900 tracking-tight">unisphere</span>
          </button>

          {/* Institution Switcher (Super-Admin only) or Isolated Campus Badge */}
          <div className="relative">
            {isSuperAdmin ? (
              <>
                <button
                  type="button"
                  onClick={() => setInstMenuOpen((v) => !v)}
                  aria-label={`Switch institution, currently ${activeInstitution.shortName}`}
                  className="w-full flex items-center justify-between gap-gutter-sm px-gutter-sm py-2 rounded bg-navy-800 hover:bg-light-primary text-on-navy-900 transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer"
                >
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
                  <span className="material-symbols-outlined text-title-md text-ice-200 shrink-0" aria-hidden="true">
                    unfold_more
                  </span>
                </button>

                {instMenuOpen && (
                  <div className="absolute left-0 right-0 mt-1.5 z-40 rounded-md bg-light-surface text-light-on-surface border border-light-outline-variant shadow-lg p-1.5 flex flex-col gap-1">
                    {institutions.map((inst) => (
                      <button
                        key={inst.id}
                        type="button"
                        onClick={() => {
                          onSelectInstitution(inst);
                          setInstMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded text-left transition-colors cursor-pointer ${
                          inst.id === activeInstitution.id ? 'bg-soft-blue text-navy-900' : 'hover:bg-light-surface-container-low'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="inline-flex items-center justify-center w-6 h-6 rounded-sm bg-navy-900 text-on-navy-900 font-label text-label-sm shrink-0">
                            {inst.code}
                          </span>
                          <div className="flex flex-col min-w-0">
                            <span className="font-title text-title-sm text-navy-900 truncate">{inst.shortName}</span>
                            <span className="font-label text-label-sm text-light-on-surface-variant truncate">{inst.campus}</span>
                          </div>
                        </div>
                        {inst.id === activeInstitution.id && (
                          <span className="material-symbols-outlined text-title-md text-light-primary" aria-hidden="true">
                            check
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div
                title={`Isolated workspace for ${activeInstitution.fullName}`}
                className="w-full flex items-center justify-between gap-gutter-sm px-gutter-sm py-2 rounded bg-navy-800 text-on-navy-900"
              >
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
                <span className="material-symbols-outlined text-title-sm text-ice-200 shrink-0" aria-hidden="true">
                  lock
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Navigation Groups */}
        <nav aria-label="Primary navigation" className="flex-1 p-gutter-md flex flex-col gap-gutter-lg overflow-y-auto">
          {/* WORKSPACE */}
          <div className="flex flex-col gap-gutter-xs">
            <span className="px-gutter-sm font-label text-label-md text-ice-200">Workspace</span>
            <button type="button" onClick={() => onNavigate('dashboard')} className={navLinkClass('dashboard')}>
              {isNavActive('dashboard') && (
                <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-full bg-sky-400" aria-hidden="true" />
              )}
              <span className="flex items-center gap-gutter-sm">
                <span
                  className={`material-symbols-outlined text-title-lg ${isNavActive('dashboard') ? 'text-sky-400' : 'text-ice-200'}`}
                  style={isNavActive('dashboard') ? { fontVariationSettings: "'FILL' 1" } : undefined}
                  aria-hidden="true"
                >
                  dashboard
                </span>
                <span>Dashboard</span>
              </span>
            </button>

            <button type="button" onClick={() => onNavigate('messages')} className={navLinkClass('messages')}>
              {isNavActive('messages') && (
                <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-full bg-sky-400" aria-hidden="true" />
              )}
              <span className="flex items-center gap-gutter-sm">
                <span
                  className={`material-symbols-outlined text-title-lg ${isNavActive('messages') ? 'text-sky-400' : 'text-ice-200'}`}
                  style={isNavActive('messages') ? { fontVariationSettings: "'FILL' 1" } : undefined}
                  aria-hidden="true"
                >
                  chat_bubble
                </span>
                <span>Messages</span>
              </span>
              {unreadMessagesCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-sky-400 text-on-sky-400 font-label text-label-md tabular-nums">
                  {unreadMessagesCount}
                </span>
              )}
            </button>

            <button type="button" onClick={() => onNavigate('calendar')} className={navLinkClass('calendar')}>
              {isNavActive('calendar') && (
                <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-full bg-sky-400" aria-hidden="true" />
              )}
              <span className="flex items-center gap-gutter-sm">
                <span
                  className={`material-symbols-outlined text-title-lg ${isNavActive('calendar') ? 'text-sky-400' : 'text-ice-200'}`}
                  style={isNavActive('calendar') ? { fontVariationSettings: "'FILL' 1" } : undefined}
                  aria-hidden="true"
                >
                  calendar_today
                </span>
                <span>Calendar</span>
              </span>
            </button>

            <button type="button" onClick={() => onNavigate('academics')} className={navLinkClass('academics')}>
              {isNavActive('academics') && (
                <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-full bg-sky-400" aria-hidden="true" />
              )}
              <span className="flex items-center gap-gutter-sm">
                <span
                  className={`material-symbols-outlined text-title-lg ${isNavActive('academics') ? 'text-sky-400' : 'text-ice-200'}`}
                  style={isNavActive('academics') ? { fontVariationSettings: "'FILL' 1" } : undefined}
                  aria-hidden="true"
                >
                  school
                </span>
                <span>Academics</span>
              </span>
            </button>
          </div>

          {/* CAMPUS */}
          <div className="flex flex-col gap-gutter-xs">
            <span className="px-gutter-sm font-label text-label-md text-ice-200">Campus</span>
            <button type="button" onClick={() => onNavigate('network')} className={navLinkClass('network')}>
              {isNavActive('network') && (
                <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-full bg-sky-400" aria-hidden="true" />
              )}
              <span className="flex items-center gap-gutter-sm">
                <span
                  className={`material-symbols-outlined text-title-lg ${isNavActive('network') ? 'text-sky-400' : 'text-ice-200'}`}
                  style={isNavActive('network') ? { fontVariationSettings: "'FILL' 1" } : undefined}
                  aria-hidden="true"
                >
                  group
                </span>
                <span>Campus Network</span>
              </span>
            </button>

            <button type="button" onClick={() => onNavigate('clubs')} className={navLinkClass('clubs')}>
              {isNavActive('clubs') && (
                <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-full bg-sky-400" aria-hidden="true" />
              )}
              <span className="flex items-center gap-gutter-sm">
                <span
                  className={`material-symbols-outlined text-title-lg ${isNavActive('clubs') ? 'text-sky-400' : 'text-ice-200'}`}
                  style={isNavActive('clubs') ? { fontVariationSettings: "'FILL' 1" } : undefined}
                  aria-hidden="true"
                >
                  groups
                </span>
                <span>Clubs &amp; Communities</span>
              </span>
            </button>

            <button type="button" onClick={() => onNavigate('resources')} className={navLinkClass('resources')}>
              {isNavActive('resources') && (
                <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-full bg-sky-400" aria-hidden="true" />
              )}
              <span className="flex items-center gap-gutter-sm">
                <span
                  className={`material-symbols-outlined text-title-lg ${isNavActive('resources') ? 'text-sky-400' : 'text-ice-200'}`}
                  style={isNavActive('resources') ? { fontVariationSettings: "'FILL' 1" } : undefined}
                  aria-hidden="true"
                >
                  folder_open
                </span>
                <span>Resource Library</span>
              </span>
            </button>

            <button type="button" onClick={() => onNavigate('opportunities')} className={navLinkClass('opportunities')}>
              {isNavActive('opportunities') && (
                <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-full bg-sky-400" aria-hidden="true" />
              )}
              <span className="flex items-center gap-gutter-sm">
                <span
                  className={`material-symbols-outlined text-title-lg ${isNavActive('opportunities') ? 'text-sky-400' : 'text-ice-200'}`}
                  style={isNavActive('opportunities') ? { fontVariationSettings: "'FILL' 1" } : undefined}
                  aria-hidden="true"
                >
                  work
                </span>
                <span>Opportunities</span>
              </span>
            </button>
          </div>

          {/* ASSISTANT */}
          <div className="flex flex-col gap-gutter-xs">
            <span className="px-gutter-sm font-label text-label-md text-ice-200">Assistant</span>
            <button type="button" onClick={() => onNavigate('ai')} className={navLinkClass('ai')}>
              {isNavActive('ai') && (
                <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-full bg-sky-400" aria-hidden="true" />
              )}
              <span className="flex items-center gap-gutter-sm">
                <span
                  className="material-symbols-outlined text-title-lg text-sky-400"
                  style={isNavActive('ai') ? { fontVariationSettings: "'FILL' 1" } : undefined}
                  aria-hidden="true"
                >
                  auto_awesome
                </span>
                <span>Unisphere AI</span>
              </span>
            </button>
          </div>

          {/* PERSONAL */}
          <div className="flex flex-col gap-gutter-xs">
            <span className="px-gutter-sm font-label text-label-md text-ice-200">Personal</span>
            <button type="button" onClick={() => onNavigate('profile')} className={navLinkClass('profile')}>
              {isNavActive('profile') && (
                <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-full bg-sky-400" aria-hidden="true" />
              )}
              <span className="flex items-center gap-gutter-sm">
                <span
                  className={`material-symbols-outlined text-title-lg ${isNavActive('profile') ? 'text-sky-400' : 'text-ice-200'}`}
                  style={isNavActive('profile') ? { fontVariationSettings: "'FILL' 1" } : undefined}
                  aria-hidden="true"
                >
                  person
                </span>
                <span>My Profile</span>
              </span>
            </button>

            <button type="button" onClick={() => onNavigate('settings')} className={navLinkClass('settings')}>
              {isNavActive('settings') && (
                <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-full bg-sky-400" aria-hidden="true" />
              )}
              <span className="flex items-center gap-gutter-sm">
                <span
                  className={`material-symbols-outlined text-title-lg ${isNavActive('settings') ? 'text-sky-400' : 'text-ice-200'}`}
                  style={isNavActive('settings') ? { fontVariationSettings: "'FILL' 1" } : undefined}
                  aria-hidden="true"
                >
                  settings
                </span>
                <span>Settings</span>
              </span>
            </button>

            <button type="button" onClick={() => onNavigate('states')} className={navLinkClass('states')}>
              {isNavActive('states') && (
                <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-full bg-sky-400" aria-hidden="true" />
              )}
              <span className="flex items-center gap-gutter-sm">
                <span
                  className={`material-symbols-outlined text-title-lg ${isNavActive('states') ? 'text-sky-400' : 'text-ice-200'}`}
                  style={isNavActive('states') ? { fontVariationSettings: "'FILL' 1" } : undefined}
                  aria-hidden="true"
                >
                  layers
                </span>
                <span>Workflow States</span>
              </span>
            </button>
          </div>

          {/* ADMINISTRATION */}
          <div className="flex flex-col gap-gutter-xs">
            <span className="px-gutter-sm font-label text-label-md text-ice-200">Administration</span>
            <button type="button" onClick={() => onNavigate('admin')} className={navLinkClass('admin')}>
              {isNavActive('admin') && (
                <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-full bg-sky-400" aria-hidden="true" />
              )}
              <span className="flex items-center gap-gutter-sm">
                <span
                  className={`material-symbols-outlined text-title-lg ${isNavActive('admin') ? 'text-sky-400' : 'text-ice-200'}`}
                  style={isNavActive('admin') ? { fontVariationSettings: "'FILL' 1" } : undefined}
                  aria-hidden="true"
                >
                  admin_panel_settings
                </span>
                <span>{isAdmin ? 'Admin Panel' : 'Teacher / Admin Portal'}</span>
              </span>
            </button>
          </div>
        </nav>

        {/* Sidebar User Profile Footer */}
        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className="p-gutter-md border-t border-navy-800 flex items-center gap-gutter-sm hover:bg-navy-800 transition-colors text-left"
        >
          <Avatar
            src={currentUser.avatarUrl}
            name={currentUser.name}
            initials={currentUser.initials}
            className="w-9 h-9 rounded-full object-cover border border-sky-400 shrink-0"
            fallbackClassName="w-9 h-9 rounded-full bg-navy-800 border border-sky-400 text-on-navy-900 flex items-center justify-center font-title text-title-sm shrink-0"
          />
          <div className="flex flex-col min-w-0">
            <span className="font-title text-title-sm text-on-navy-900 truncate">{currentUser.name}</span>
            <span className="font-label text-label-md text-ice-200 truncate">
              {currentUser.departmentCode} • {currentUser.currentYear}
            </span>
          </div>
        </button>
      </aside>

      {/* Main Shell Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Utility Bar */}
        <header className="sticky top-0 z-20 bg-light-surface border-b border-light-outline-variant px-gutter-md lg:px-gutter-xl py-3.5 flex items-center justify-between gap-gutter-md">
          {/* Mobile Brand + BCET Chip */}
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="flex lg:hidden items-center gap-gutter-sm shrink-0"
          >
            <svg className="w-7 h-7 shrink-0" viewBox="0 0 32 32" fill="none" aria-hidden="true">
              <rect width="32" height="32" rx="8" fill="#1B365D" />
              <circle cx="16" cy="16" r="7.5" stroke="#60C1E5" strokeWidth="2" />
              <ellipse cx="16" cy="16" rx="11" ry="4.5" transform="rotate(-25 16 16)" stroke="#FFFFFF" strokeWidth="1.75" />
            </svg>
            <span className="font-title text-title-md text-navy-900">unisphere</span>
            <span className="px-2 py-0.5 rounded-full bg-soft-blue text-on-soft-blue font-label text-label-md">
              {activeInstitution.shortName}
            </span>
          </button>

          {/* Global Search Field */}
          <div className="hidden sm:block flex-1 max-w-xl relative">
            <label className="relative flex items-center w-full">
              <span className="sr-only font-label text-label-md">Search campus</span>
              <span
                className="material-symbols-outlined absolute left-3 text-light-on-surface-variant text-title-lg pointer-events-none"
                aria-hidden="true"
              >
                search
              </span>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search people, courses, notes, or clubs..."
                className="w-full pl-10 pr-gutter-md py-2 rounded bg-light-surface-container-low border border-light-outline-variant text-body-md text-light-on-surface placeholder:text-light-muted focus:bg-light-surface focus:border-light-primary focus:ring-2 focus:ring-soft-blue focus:outline-none transition-colors duration-state-change"
              />
            </label>

            {searchResults && (
              <div className="absolute left-0 right-0 mt-1.5 z-40 rounded-md bg-light-surface border border-light-outline-variant shadow-lg p-3 max-h-96 overflow-y-auto flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-md text-light-on-surface-variant">
                    Search results ({totalSearchHits})
                  </span>
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="font-label text-label-md text-light-primary hover:underline"
                  >
                    Clear
                  </button>
                </div>

                {totalSearchHits === 0 && (
                  <p className="font-body text-body-sm text-light-on-surface-variant py-2">
                    No matching people, courses, notes, or clubs found.
                  </p>
                )}

                {searchResults.people.length > 0 && (
                  <div className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-light-muted">People</span>
                    {searchResults.people.map((person) => (
                      <button
                        key={person.id}
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          onNavigate('member-profile', { memberId: person.id });
                        }}
                        className="flex items-center gap-2.5 px-2.5 py-2 rounded hover:bg-soft-blue text-left"
                      >
                        <Avatar src={person.avatarUrl} name={person.name} initials={person.initials} className="w-7 h-7 rounded-full object-cover shrink-0" fallbackClassName="w-7 h-7 rounded-full bg-soft-blue text-navy-900 flex items-center justify-center font-title text-label-sm shrink-0" />
                        <div className="flex flex-col min-w-0">
                          <span className="font-title text-title-sm text-navy-900 truncate">{person.name}</span>
                          <span className="font-body text-body-sm text-light-on-surface-variant truncate">{person.subtitle}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {searchResults.courses.length > 0 && (
                  <div className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-light-muted">Courses</span>
                    {searchResults.courses.map((course) => (
                      <button
                        key={course.id}
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          onNavigate(course.targetRoute);
                        }}
                        className="flex items-center justify-between px-2.5 py-2 rounded hover:bg-soft-blue text-left"
                      >
                        <span className="font-title text-title-sm text-navy-900">
                          {course.code} • {course.name}
                        </span>
                        <span className="font-body text-body-sm text-light-on-surface-variant">{course.instructor}</span>
                      </button>
                    ))}
                  </div>
                )}

                {searchResults.resources.length > 0 && (
                  <div className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-light-muted">Resources</span>
                    {searchResults.resources.map((res) => (
                      <button
                        key={res.id}
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          onNavigate('resources');
                        }}
                        className="flex items-center gap-2 px-2.5 py-2 rounded hover:bg-soft-blue text-left"
                      >
                        <span className="material-symbols-outlined text-title-md text-light-primary" aria-hidden="true">
                          {res.icon}
                        </span>
                        <span className="font-body text-body-sm text-navy-900 truncate">{res.title}</span>
                      </button>
                    ))}
                  </div>
                )}

                {searchResults.clubs.length > 0 && (
                  <div className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-light-muted">Clubs</span>
                    {searchResults.clubs.map((club) => (
                      <button
                        key={club.id}
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          onNavigate('club-detail', { clubId: club.id });
                        }}
                        className="flex items-center gap-2 px-2.5 py-2 rounded hover:bg-soft-blue text-left"
                      >
                        <span className="material-symbols-outlined text-title-md text-light-primary" aria-hidden="true">
                          {club.icon}
                        </span>
                        <span className="font-body text-body-sm text-navy-900 truncate">{club.name}</span>
                      </button>
                    ))}
                  </div>
                )}

                {searchResults.opportunities.length > 0 && (
                  <div className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-light-muted">Opportunities</span>
                    {searchResults.opportunities.map((opp) => (
                      <button
                        key={opp.id}
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          onNavigate('opportunities');
                        }}
                        className="flex items-center gap-2 px-2.5 py-2 rounded hover:bg-soft-blue text-left"
                      >
                        <span className="material-symbols-outlined text-title-md text-light-primary" aria-hidden="true">
                          work
                        </span>
                        <span className="font-body text-body-sm text-navy-900 truncate">{opp.title}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Utility Controls */}
          <div className="flex items-center gap-gutter-sm shrink-0 relative">
            <button
              type="button"
              onClick={() => setMobileSearchOpen((v) => !v)}
              aria-label="Search"
              className="sm:hidden inline-flex items-center justify-center w-10 h-10 rounded text-light-on-surface-variant hover:bg-soft-blue hover:text-navy-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                search
              </span>
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  const next = !notifOpen;
                  closeAllMenus();
                  setNotifOpen(next);
                }}
                aria-label={`Notifications, ${unreadNotifCount} unread`}
                className="relative inline-flex items-center justify-center w-10 h-10 rounded text-light-on-surface-variant hover:bg-soft-blue hover:text-navy-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  notifications
                </span>
                {unreadNotifCount > 0 && (
                  <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-sky-400" aria-hidden="true" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 z-40 rounded-md bg-light-surface border border-light-outline-variant shadow-lg p-3 flex flex-col gap-2">
                  <div className="flex items-center justify-between pb-2 border-b border-light-outline-variant">
                    <span className="font-title text-title-sm text-navy-900">Notifications</span>
                    <button
                      type="button"
                      onClick={onMarkAllNotificationsRead}
                      className="font-label text-label-md text-light-primary hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  {notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        onMarkNotificationRead(n.id);
                        setNotifOpen(false);
                        onNavigate(n.targetRoute, n.memberId ? { memberId: n.memberId } : undefined);
                      }}
                      className={`p-2.5 rounded text-left flex flex-col gap-0.5 transition-colors ${
                        n.unread ? 'bg-soft-blue' : 'hover:bg-light-surface-container-low'
                      }`}
                    >
                      <span className="font-title text-title-sm text-navy-900">{n.title}</span>
                      <span className="font-body text-body-sm text-light-on-surface-variant">{n.meta}</span>
                    </button>
                  ))}
                  <div className="pt-2 border-t border-light-outline-variant flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        onNavigate('notifications');
                      }}
                      className="font-label text-label-md text-light-primary hover:underline"
                    >
                      View all notifications →
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Help & Support */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  const next = !helpOpen;
                  closeAllMenus();
                  setHelpOpen(next);
                }}
                aria-label="Help and support"
                className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded text-light-on-surface-variant hover:bg-soft-blue hover:text-navy-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  help
                </span>
              </button>

              {helpOpen && (
                <div className="absolute right-0 mt-2 w-72 z-40 rounded-md bg-light-surface border border-light-outline-variant shadow-lg p-4 flex flex-col gap-2.5">
                  <span className="font-title text-title-sm text-navy-900">Campus Workspace Help</span>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Need help finding syllabi, PYQs, or club channels? Ask Unisphere AI or review your onboarding setup.
                  </p>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setHelpOpen(false);
                        onNavigate('ai');
                      }}
                      className="px-3 py-1.5 rounded bg-light-primary text-light-on-primary font-label text-label-md"
                    >
                      Ask Unisphere AI
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setHelpOpen(false);
                        onNavigate('onboarding');
                      }}
                      className="px-3 py-1.5 rounded bg-soft-blue text-on-soft-blue font-label text-label-md"
                    >
                      Setup Wizard
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  const next = !profileMenuOpen;
                  closeAllMenus();
                  setProfileMenuOpen(next);
                }}
                aria-label="Open profile menu"
                className="inline-flex items-center gap-gutter-sm pl-1 pr-2 py-1 rounded-full hover:bg-soft-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change"
              >
                <Avatar
                  src={currentUser.avatarUrl}
                  name={currentUser.name}
                  initials={currentUser.initials}
                  className="w-8 h-8 rounded-full object-cover border border-light-outline-variant"
                  fallbackClassName="w-8 h-8 rounded-full bg-soft-blue border border-light-outline-variant text-navy-900 flex items-center justify-center font-title text-label-md"
                />
                <span className="material-symbols-outlined text-title-md text-light-on-surface-variant hidden sm:inline" aria-hidden="true">
                  expand_more
                </span>
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-60 z-40 rounded-md bg-light-surface border border-light-outline-variant shadow-lg p-1.5 flex flex-col gap-0.5">
                  <div className="px-3 py-2 border-b border-light-outline-variant mb-1">
                    <p className="font-title text-title-sm text-navy-900 truncate">{currentUser.name}</p>
                    <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                      {currentUser.departmentCode} • {currentUser.currentYear} • {activeInstitution.shortName}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onNavigate('profile');
                    }}
                    className="flex items-center gap-2.5 px-3 py-2 rounded text-left hover:bg-soft-blue font-label text-label-md text-navy-900"
                  >
                    <span className="material-symbols-outlined text-title-md text-light-on-surface-variant" aria-hidden="true">
                      person
                    </span>
                    <span>My Profile</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onNavigate('onboarding');
                    }}
                    className="flex items-center gap-2.5 px-3 py-2 rounded text-left hover:bg-soft-blue font-label text-label-md text-navy-900"
                  >
                    <span className="material-symbols-outlined text-title-md text-light-on-surface-variant" aria-hidden="true">
                      verified_user
                    </span>
                    <span>Academic Onboarding</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onNavigate('settings');
                    }}
                    className="flex items-center gap-2.5 px-3 py-2 rounded text-left hover:bg-soft-blue font-label text-label-md text-navy-900"
                  >
                    <span className="material-symbols-outlined text-title-md text-light-on-surface-variant" aria-hidden="true">
                      settings
                    </span>
                    <span>Settings</span>
                  </button>
                  <div className="my-1 border-t border-light-outline-variant" />
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onSignOut();
                    }}
                    className="flex items-center gap-2.5 px-3 py-2 rounded text-left hover:bg-danger-container font-label text-label-md text-danger"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      logout
                    </span>
                    <span>Sign out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Mobile Search Bar + Live Results */}
        {mobileSearchOpen && (
          <div className="sm:hidden bg-light-surface border-b border-light-outline-variant px-gutter-md py-2.5 flex flex-col gap-2 relative z-20">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search people, courses, notes, or clubs..."
              className="w-full px-3 py-2 rounded bg-light-surface-container-low border border-light-outline-variant text-body-md text-light-on-surface placeholder:text-light-muted focus:outline-none focus:border-light-primary"
            />
            {searchResults && (
              <div className="rounded-md bg-light-surface border border-light-outline-variant p-2.5 max-h-64 overflow-y-auto flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-md text-light-on-surface-variant">
                    Results ({totalSearchHits})
                  </span>
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="font-label text-label-md text-light-primary"
                  >
                    Clear
                  </button>
                </div>
                {totalSearchHits === 0 && (
                  <p className="font-body text-body-sm text-light-on-surface-variant">No matches found.</p>
                )}
                {searchResults.people.map((person) => (
                  <button
                    key={person.id}
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setMobileSearchOpen(false);
                      onNavigate('member-profile', { memberId: person.id });
                    }}
                    className="px-2 py-1.5 rounded hover:bg-soft-blue text-left font-title text-title-sm text-navy-900"
                  >
                    {person.name}
                  </button>
                ))}
                {searchResults.courses.map((course) => (
                  <button
                    key={course.id}
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setMobileSearchOpen(false);
                      onNavigate(course.targetRoute);
                    }}
                    className="px-2 py-1.5 rounded hover:bg-soft-blue text-left font-body text-body-sm text-navy-900"
                  >
                    {course.code} • {course.name}
                  </button>
                ))}
                {searchResults.resources.map((res) => (
                  <button
                    key={res.id}
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setMobileSearchOpen(false);
                      onNavigate('resources');
                    }}
                    className="px-2 py-1.5 rounded hover:bg-soft-blue text-left font-body text-body-sm text-navy-900 truncate"
                  >
                    {res.title}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Main View Content */}
        {children}
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-light-surface border-t border-light-outline-variant px-2 py-1.5 grid grid-cols-5 gap-1"
      >
        <button
          type="button"
          onClick={() => {
            setMoreDrawerOpen(false);
            onNavigate('dashboard');
          }}
          className={`flex flex-col items-center justify-center py-1 rounded ${
            isNavActive('dashboard') ? 'text-light-primary' : 'text-light-on-surface-variant hover:text-navy-900'
          }`}
        >
          <span
            className="material-symbols-outlined text-title-lg"
            style={isNavActive('dashboard') ? { fontVariationSettings: "'FILL' 1" } : undefined}
            aria-hidden="true"
          >
            home
          </span>
          <span className="font-label text-label-md">Home</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setMoreDrawerOpen(false);
            onNavigate('network');
          }}
          className={`flex flex-col items-center justify-center py-1 rounded ${
            isNavActive('network') ? 'text-light-primary' : 'text-light-on-surface-variant hover:text-navy-900'
          }`}
        >
          <span
            className="material-symbols-outlined text-title-lg"
            style={isNavActive('network') ? { fontVariationSettings: "'FILL' 1" } : undefined}
            aria-hidden="true"
          >
            group
          </span>
          <span className="font-label text-label-md">Network</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setMoreDrawerOpen(false);
            onNavigate('messages');
          }}
          className={`relative flex flex-col items-center justify-center py-1 rounded ${
            isNavActive('messages') ? 'text-light-primary' : 'text-light-on-surface-variant hover:text-navy-900'
          }`}
        >
          <span
            className="material-symbols-outlined text-title-lg"
            style={isNavActive('messages') ? { fontVariationSettings: "'FILL' 1" } : undefined}
            aria-hidden="true"
          >
            chat_bubble
          </span>
          <span className="font-label text-label-md">Messages</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setMoreDrawerOpen(false);
            onNavigate('calendar');
          }}
          className={`flex flex-col items-center justify-center py-1 rounded ${
            isNavActive('calendar') ? 'text-light-primary' : 'text-light-on-surface-variant hover:text-navy-900'
          }`}
        >
          <span
            className="material-symbols-outlined text-title-lg"
            style={isNavActive('calendar') ? { fontVariationSettings: "'FILL' 1" } : undefined}
            aria-hidden="true"
          >
            calendar_today
          </span>
          <span className="font-label text-label-md">Calendar</span>
        </button>

        <button
          type="button"
          onClick={() => setMoreDrawerOpen((v) => !v)}
          className={`flex flex-col items-center justify-center py-1 rounded ${
            moreDrawerOpen ||
            ['academics', 'task', 'clubs', 'club-detail', 'resources', 'opportunities', 'ai', 'profile', 'settings'].includes(
              activeRoute
            )
              ? 'text-light-primary'
              : 'text-light-on-surface-variant hover:text-navy-900'
          }`}
        >
          <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
            menu
          </span>
          <span className="font-label text-label-md">More</span>
        </button>
      </nav>

      {/* Mobile More Drawer */}
      {moreDrawerOpen && (
        <div className="lg:hidden fixed inset-0 z-40 bg-navy-900/50 flex items-end" onClick={() => setMoreDrawerOpen(false)}>
          <div
            className="w-full bg-light-surface rounded-t-lg p-gutter-md flex flex-col gap-2 max-h-[75vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-light-outline-variant">
              <span className="font-title text-title-md text-navy-900">Campus &amp; Workspace</span>
              <button
                type="button"
                onClick={() => setMoreDrawerOpen(false)}
                className="p-1 text-light-on-surface-variant"
                aria-label="Close menu"
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[
                { route: 'academics' as PageRoute, icon: 'school', label: 'Academics' },
                { route: 'clubs' as PageRoute, icon: 'groups', label: 'Clubs' },
                { route: 'resources' as PageRoute, icon: 'folder_open', label: 'Resources' },
                { route: 'opportunities' as PageRoute, icon: 'work', label: 'Opportunities' },
                { route: 'ai' as PageRoute, icon: 'auto_awesome', label: 'Unisphere AI' },
                { route: 'notifications' as PageRoute, icon: 'notifications', label: 'Notifications' },
                { route: 'task' as PageRoute, icon: 'sync', label: 'Task Progress' },
                { route: 'profile' as PageRoute, icon: 'person', label: 'My Profile' },
                { route: 'settings' as PageRoute, icon: 'settings', label: 'Settings' },
                { route: 'states' as PageRoute, icon: 'layers', label: 'Workflow States' },
                { route: 'admin' as PageRoute, icon: 'admin_panel_settings', label: isAdmin ? 'Admin Panel' : 'Teacher Portal' },
              ].map((item) => (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => {
                    setMoreDrawerOpen(false);
                    onNavigate(item.route);
                  }}
                  className="flex items-center gap-2 px-3 py-2.5 rounded bg-light-surface-container-low border border-light-outline-variant text-navy-900 font-label text-label-md"
                >
                  <span className="material-symbols-outlined text-title-md text-light-primary" aria-hidden="true">
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

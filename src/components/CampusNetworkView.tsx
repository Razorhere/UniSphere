import { useState } from 'react';
import { PageRoute, UserProfile } from '../data/campusData';
import { Avatar } from './Avatar';

interface CampusNetworkViewProps {
  currentUid: string;
  members: UserProfile[];
  onToggleConnect: (memberId: string) => void;
  onNavigate: (route: PageRoute, opts?: { memberId?: string }) => void;
}

export function CampusNetworkView({
  currentUid,
  members,
  onToggleConnect,
  onNavigate,
}: CampusNetworkViewProps) {
  const [viewMode, setViewMode] = useState<'cards' | 'list'>('cards');
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState<string>('All Departments');
  const [yearFilter, setYearFilter] = useState<string>('All Years');
  const [roleFilter, setRoleFilter] = useState<string>('All Roles');

  const filteredMembers = members.filter((m) => {
    const q = search.trim().toLowerCase();
    if (q) {
      const matches =
        m.name.toLowerCase().includes(q) ||
        m.bio.toLowerCase().includes(q) ||
        m.departmentCode.toLowerCase().includes(q) ||
        m.skills.some((s) => s.toLowerCase().includes(q)) ||
        m.clubs.some((c) => c.toLowerCase().includes(q));
      if (!matches) return false;
    }
    if (deptFilter !== 'All Departments' && m.departmentCode !== deptFilter) return false;
    if (yearFilter !== 'All Years' && m.currentYear !== yearFilter) return false;
    if (roleFilter !== 'All Roles' && m.role !== roleFilter) return false;
    return true;
  });

  const renderActionButton = (member: UserProfile) => {
    if (member.id === currentUid) {
      return (
        <span className="px-3 py-1.5 rounded bg-soft-blue text-on-soft-blue font-label text-label-md shrink-0">
          You
        </span>
      );
    }
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggleConnect(member.id);
        }}
        className={`px-3 py-1.5 rounded font-label text-label-md transition-colors duration-state-change shrink-0 ${
          member.connectionStatus === 'connected'
            ? 'bg-success-container text-on-success-container'
            : member.connectionStatus === 'pending'
              ? 'bg-light-surface border border-light-outline-variant text-light-on-surface-variant'
              : 'bg-light-primary text-light-on-primary hover:bg-navy-900'
        }`}
      >
        {member.connectionStatus === 'connected'
          ? 'Connected'
          : member.connectionStatus === 'pending'
            ? 'Pending'
            : 'Connect'}
      </button>
    );
  };

  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-xl pb-24 lg:pb-gutter-xl max-w-7xl w-full mx-auto flex flex-col gap-gutter-lg">
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg text-navy-900">Campus Network</h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Discover verified students, seniors, faculty, and alumni across campus
          </p>
        </div>

        {/* View Toggle */}
        <div className="inline-flex items-center p-1 rounded bg-light-surface border border-light-outline-variant shrink-0">
          <button
            type="button"
            aria-pressed={viewMode === 'cards'}
            onClick={() => setViewMode('cards')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm font-label text-label-md transition-colors ${
              viewMode === 'cards' ? 'bg-soft-blue text-on-soft-blue' : 'text-light-on-surface-variant hover:text-navy-900'
            }`}
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              grid_view
            </span>
            <span>Cards</span>
          </button>
          <button
            type="button"
            aria-pressed={viewMode === 'list'}
            onClick={() => setViewMode('list')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm font-label text-label-md transition-colors ${
              viewMode === 'list' ? 'bg-soft-blue text-on-soft-blue' : 'text-light-on-surface-variant hover:text-navy-900'
            }`}
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              view_list
            </span>
            <span>List</span>
          </button>
        </div>
      </section>

      {/* Search & Filter Bar */}
      <section className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-md shadow-sm flex flex-col gap-gutter-md">
        <div className="flex flex-col sm:flex-row gap-gutter-sm">
          <label className="relative flex-1 flex items-center">
            <span className="sr-only font-label text-label-md">Search people</span>
            <span
              className="material-symbols-outlined absolute left-3 text-light-on-surface-variant text-title-lg pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, skill (e.g. TypeScript, PostgreSQL), or club..."
              className="w-full pl-10 pr-gutter-md py-2.5 rounded bg-light-surface-container-low border border-light-outline-variant text-body-md text-light-on-surface placeholder:text-light-muted focus:bg-light-surface focus:border-light-primary focus:ring-2 focus:ring-soft-blue focus:outline-none"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <select
            aria-label="Filter by department"
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="px-3 py-1.5 rounded bg-light-surface border border-light-outline-variant text-label-md font-label text-navy-900"
          >
            <option value="All Departments">All Departments</option>
            <option value="CSE">CSE</option>
            <option value="IT">IT</option>
            <option value="ECE">ECE</option>
            <option value="EE">EE</option>
            <option value="ME">ME</option>
          </select>

          <select
            aria-label="Filter by year"
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            className="px-3 py-1.5 rounded bg-light-surface border border-light-outline-variant text-label-md font-label text-navy-900"
          >
            <option value="All Years">All Years</option>
            <option value="1st Year">1st Year</option>
            <option value="2nd Year">2nd Year</option>
            <option value="3rd Year">3rd Year</option>
            <option value="4th Year">4th Year</option>
            <option value="Alumni">Alumni</option>
          </select>

          <select
            aria-label="Filter by role"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-1.5 rounded bg-light-surface border border-light-outline-variant text-label-md font-label text-navy-900"
          >
            <option value="All Roles">All Roles</option>
            <option value="Student">Student</option>
            <option value="Faculty">Faculty</option>
            <option value="Alumni">Alumni</option>
          </select>
        </div>
      </section>

      {filteredMembers.length === 0 ? (
        <section className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
          <p className="font-title text-title-md text-navy-900">No members match these filters</p>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Try clearing your search query or resetting department/year filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setDeptFilter('All Departments');
              setYearFilter('All Years');
              setRoleFilter('All Roles');
            }}
            className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md"
          >
            Reset filters
          </button>
        </section>
      ) : viewMode === 'cards' ? (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
          {filteredMembers.map((member) => (
            <article
              key={member.id}
              onClick={() =>
                onNavigate(member.id === currentUid ? 'profile' : 'member-profile', { memberId: member.id })
              }
              className="bg-light-surface border border-light-outline-variant hover:border-light-primary rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md h-full cursor-pointer transition-colors"
            >
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-start gap-gutter-sm">
                  <Avatar
                    src={member.avatarUrl}
                    name={member.name}
                    initials={member.initials}
                    className="w-12 h-12 rounded-full object-cover border border-light-outline-variant shrink-0"
                    fallbackClassName="w-12 h-12 rounded-full bg-soft-blue border border-light-outline-variant text-navy-900 flex items-center justify-center font-title text-title-md shrink-0"
                  />
                  <div className="flex flex-col min-w-0">
                    <h2 className="font-title text-title-md text-navy-900 truncate">{member.name}</h2>
                    <span className="font-body text-body-sm text-light-on-surface-variant truncate">
                      {member.departmentCode} • {member.currentYear} • {member.role}
                    </span>
                  </div>
                </div>
                <p className="font-body text-body-sm text-light-on-surface">{member.bio}</p>
                <div className="flex flex-wrap gap-gutter-xs">
                  {member.skills.slice(0, 3).map((skill) => (
                    <span
                      key={skill}
                      className="px-2.5 py-0.5 rounded-full bg-soft-blue text-on-soft-blue font-label text-label-md"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
              <footer className="pt-gutter-sm border-t border-light-outline-variant flex items-center justify-between gap-gutter-sm">
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  {member.verified ? 'Verified member' : member.semester}
                </span>
                {renderActionButton(member)}
              </footer>
            </article>
          ))}
        </section>
      ) : (
        <section className="bg-light-surface border border-light-outline-variant rounded-md shadow-sm divide-y divide-light-outline-variant">
          {filteredMembers.map((member) => (
            <div
              key={member.id}
              onClick={() =>
                onNavigate(member.id === currentUid ? 'profile' : 'member-profile', { memberId: member.id })
              }
              className="p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md hover:bg-light-surface-container-low cursor-pointer transition-colors"
            >
              <div className="flex items-center gap-gutter-md min-w-0">
                <Avatar
                  src={member.avatarUrl}
                  name={member.name}
                  initials={member.initials}
                  className="w-11 h-11 rounded-full object-cover border border-light-outline-variant shrink-0"
                  fallbackClassName="w-11 h-11 rounded-full bg-soft-blue border border-light-outline-variant text-navy-900 flex items-center justify-center font-title text-title-sm shrink-0"
                />
                <div className="flex flex-col min-w-0">
                  <span className="font-title text-title-md text-navy-900 truncate">{member.name}</span>
                  <span className="font-body text-body-sm text-light-on-surface-variant truncate">
                    {member.departmentCode} • {member.currentYear} • {member.skills.slice(0, 3).join(', ')}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-gutter-sm shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onNavigate(member.id === currentUid ? 'profile' : 'member-profile', { memberId: member.id });
                  }}
                  className="px-3 py-1.5 rounded bg-light-surface border border-light-outline-variant text-navy-900 font-label text-label-md hover:bg-soft-blue"
                >
                  View profile
                </button>
                {renderActionButton(member)}
              </div>
            </div>
          ))}
        </section>
      )}
    </main>
  );
}

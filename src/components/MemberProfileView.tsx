import { useState } from 'react';
import { PageRoute, UserProfile } from '../data/campusData';
import { Avatar } from './Avatar';
import { ConnectionActionControls } from './ConnectionActionControls';

interface MemberProfileViewProps {
  currentUid: string;
  member: UserProfile;
  isOwnProfile?: boolean;
  onBack: () => void;
  onSendConnectionRequest: (memberId: string) => void;
  onAcceptConnectionRequest: (memberId: string) => void;
  onRemoveConnection: (memberId: string) => void;
  onMessageMember: (member: UserProfile) => void;
  onNavigate: (route: PageRoute, opts?: { memberId?: string }) => void;
}

export function MemberProfileView({
  currentUid,
  member,
  isOwnProfile = false,
  onBack,
  onSendConnectionRequest,
  onAcceptConnectionRequest,
  onRemoveConnection,
  onMessageMember,
  onNavigate,
}: MemberProfileViewProps) {
  const [reported, setReported] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  const isConnected = member.connectionDirection === 'connected' || member.connectionStatus === 'connected';

  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-xl pb-24 lg:pb-gutter-xl max-w-6xl w-full mx-auto flex flex-col gap-gutter-lg">
      {!isOwnProfile && (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-light-primary font-label text-label-lg hover:underline self-start cursor-pointer"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            arrow_back
          </span>
          <span>Back to Campus Network</span>
        </button>
      )}

      {/* Profile Header Card */}
      <article className="bg-light-surface border border-light-outline-variant rounded-md overflow-hidden shadow-sm">
        <div className="h-28 bg-navy-900 banner-navy" />
        <div className="p-gutter-lg flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md -mt-12">
          <div className="flex flex-col sm:flex-row sm:items-end gap-gutter-md">
            <Avatar
              src={member.avatarUrl}
              name={member.name}
              initials={member.initials}
              className="w-24 h-24 rounded-full object-cover border-4 border-light-surface shadow-sm shrink-0"
              fallbackClassName="w-24 h-24 rounded-full bg-soft-blue border-4 border-light-surface text-navy-900 flex items-center justify-center font-headline text-headline-md shadow-sm shrink-0"
            />
            <div className="flex flex-col gap-gutter-xs pt-2">
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <h1 className="font-headline text-headline-md text-navy-900">{member.name}</h1>
                {member.verified && (
                  <span className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-md">
                    Verified {member.role.toLowerCase()}
                  </span>
                )}
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant">{member.subtitle}</p>
            </div>
          </div>

          {!isOwnProfile ? (
            <div className="flex flex-wrap items-center gap-gutter-sm shrink-0 relative">
              <ConnectionActionControls
                member={member}
                currentUid={currentUid}
                size="lg"
                onSendRequest={onSendConnectionRequest}
                onAcceptRequest={onAcceptConnectionRequest}
                onRemoveConnection={onRemoveConnection}
              />

              {isConnected ? (
                <button
                  type="button"
                  onClick={() => onMessageMember(member)}
                  className="px-gutter-md py-2 rounded bg-light-surface border border-light-outline-variant text-navy-900 hover:bg-soft-blue font-label text-label-lg transition-colors duration-state-change cursor-pointer whitespace-nowrap"
                >
                  Message
                </button>
              ) : (
                <button
                  type="button"
                  disabled
                  title={`Connect with ${member.name} first to send direct messages`}
                  className="inline-flex items-center gap-1.5 px-gutter-md py-2 rounded bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant font-label text-label-md opacity-75 cursor-not-allowed whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                    lock
                  </span>
                  <span>Connect to message</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setMoreOpen((v) => !v)}
                aria-label="More profile options"
                className="inline-flex items-center justify-center w-10 h-10 rounded border border-light-outline-variant text-light-on-surface-variant hover:bg-soft-blue cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  more_horiz
                </span>
              </button>
              {moreOpen && (
                <div className="absolute right-0 top-12 z-30 w-52 rounded-md bg-light-surface border border-light-outline-variant shadow-lg p-1.5 flex flex-col">
                  {isConnected ? (
                    <button
                      type="button"
                      onClick={() => {
                        setMoreOpen(false);
                        onNavigate('call', { memberId: member.id });
                      }}
                      className="px-3 py-2 rounded text-left hover:bg-soft-blue font-label text-label-md text-navy-900 flex items-center gap-2 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        call
                      </span>
                      <span>Start 1:1 call</span>
                    </button>
                  ) : (
                    <span className="px-3 py-2 font-body text-body-sm text-light-on-surface-variant">
                      Connect to unlock 1:1 calls
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(window.location.href).catch(() => {});
                      setMoreOpen(false);
                    }}
                    className="px-3 py-2 rounded text-left hover:bg-soft-blue font-label text-label-md text-navy-900 flex items-center gap-2 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      link
                    </span>
                    <span>Copy profile link</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('onboarding')}
              className="px-gutter-md py-2 rounded bg-light-surface border border-light-outline-variant text-navy-900 hover:bg-soft-blue font-label text-label-lg transition-colors duration-state-change shrink-0 cursor-pointer whitespace-nowrap"
            >
              Edit academic details
            </button>
          )}
        </div>
      </article>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Main Column */}
        <div className="lg:col-span-8 flex flex-col gap-gutter-lg">
          {/* About */}
          <article className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-sm">
            <h2 className="font-title text-title-lg text-navy-900">About</h2>
            <p className="font-body text-body-md text-light-on-surface max-w-prose">{member.bio}</p>
          </article>

          {/* Projects */}
          <article className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <h2 className="font-title text-title-lg text-navy-900">Projects</h2>
            {member.projects.length === 0 ? (
              <p className="font-body text-body-sm text-light-on-surface-variant">
                No projects listed yet.
              </p>
            ) : (
              <div className="flex flex-col divide-y divide-light-outline-variant">
                {member.projects.map((proj) => (
                  <div key={proj.title} className="py-3 first:pt-0 last:pb-0 flex flex-col gap-gutter-xs">
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <h3 className="font-title text-title-md text-navy-900">{proj.title}</h3>
                      <span className="px-2.5 py-0.5 rounded-full bg-soft-blue text-on-soft-blue font-label text-label-md shrink-0">
                        {proj.tag}
                      </span>
                    </div>
                    <p className="font-body text-body-sm text-light-on-surface-variant">{proj.description}</p>
                  </div>
                ))}
              </div>
            )}
          </article>
        </div>

        {/* Right Rail */}
        <div className="lg:col-span-4 flex flex-col gap-gutter-lg">
          {/* Skills */}
          <article className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-sm">
            <h2 className="font-title text-title-md text-navy-900">Skills</h2>
            <div className="flex flex-wrap gap-gutter-xs">
              {member.skills.map((skill) => (
                <span
                  key={skill}
                  className="px-2.5 py-1 rounded-full bg-soft-blue text-on-soft-blue font-label text-label-md"
                >
                  {skill}
                </span>
              ))}
            </div>
          </article>

          {/* Clubs & Communities */}
          <article className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-sm">
            <h2 className="font-title text-title-md text-navy-900">Clubs &amp; communities</h2>
            <div className="flex flex-col gap-gutter-xs">
              {member.clubs.length === 0 ? (
                <span className="font-body text-body-sm text-light-on-surface-variant">No clubs listed yet.</span>
              ) : (
                member.clubs.map((club) => (
                  <span key={club} className="font-body text-body-md text-navy-900">
                    • {club}
                  </span>
                ))
              )}
            </div>
          </article>

          {/* Connections & Report */}
          <article className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between">
              <span className="font-title text-title-sm text-navy-900">Connections</span>
              <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                {member.totalConnections} peers
                {!isOwnProfile && member.mutualConnections > 0 ? ` • ${member.mutualConnections} mutual` : ''}
              </span>
            </div>
            {!isOwnProfile && (
              <button
                type="button"
                onClick={() => setReported(true)}
                className="text-left text-danger font-label text-label-md hover:underline pt-gutter-xs cursor-pointer"
              >
                {reported ? 'Profile reported for review' : 'Report profile'}
              </button>
            )}
          </article>
        </div>
      </div>
    </main>
  );
}

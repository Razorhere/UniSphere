import { useState } from 'react';
import {
  ClubAnnouncement,
  ClubItem,
  ClubMessage,
  ClubSubGroup,
  PageRoute,
} from '../data/campusData';
import { Avatar } from './Avatar';

interface ClubDetailViewProps {
  club: ClubItem;
  currentUid: string;
  isAdmin: boolean;
  announcements: ClubAnnouncement[];
  subGroups: ClubSubGroup[];
  activeGroupId: string | null;
  onSelectGroup: (groupId: string) => void;
  messages: ClubMessage[];
  onJoinClub: (clubId: string) => void;
  onEditClub: (updates: { name: string; category: string; description: string; icon?: string; meta?: string }) => Promise<void>;
  onPostAnnouncement: (input: { title: string; body: string }) => Promise<void>;
  onDeleteAnnouncement: (announcementId: string) => Promise<void>;
  onSendClubMessage: (groupId: string, text: string) => void;
  onCreateGroup: (name: string) => void;
  onNavigate: (route: PageRoute) => void;
}

export function ClubDetailView({
  club,
  currentUid,
  isAdmin,
  announcements,
  subGroups,
  activeGroupId,
  onSelectGroup,
  messages,
  onJoinClub,
  onEditClub,
  onPostAnnouncement,
  onDeleteAnnouncement,
  onSendClubMessage,
  onCreateGroup,
  onNavigate,
}: ClubDetailViewProps) {
  const [groupSearch, setGroupSearch] = useState('');
  const [chatDraft, setChatDraft] = useState('');
  const [newGroupOpen, setNewGroupOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [editClubOpen, setEditClubOpen] = useState(false);
  const [editName, setEditName] = useState(club.name);
  const [editCategory, setEditCategory] = useState(club.category || 'Technical Society');
  const [editDesc, setEditDesc] = useState(club.description);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Official Club Announcements composer (Student Manager & Campus Admin only)
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [postingAnn, setPostingAnn] = useState(false);
  const [annError, setAnnError] = useState<string | null>(null);

  const canManage = isAdmin || club.managerUid === currentUid;
  const isMember = club.status === 'joined' || canManage;

  const visibleGroups = subGroups.filter((g) =>
    g.name.toLowerCase().includes(groupSearch.trim().toLowerCase())
  );
  const activeGroup = subGroups.find((g) => g.id === activeGroupId) ?? subGroups[0];
  const groupMessages = messages.filter((m) => m.groupId === activeGroup?.id);

  const flashToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2500);
  };

  const handleSend = () => {
    const text = chatDraft.trim();
    if (!text || !activeGroup || !isMember) return;
    onSendClubMessage(activeGroup.id, text);
    setChatDraft('');
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newGroupName.trim();
    if (!name || !canManage) return;
    onCreateGroup(name);
    setNewGroupName('');
    setNewGroupOpen(false);
  };

  const handleSaveClubEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim() || !canManage) return;
    await onEditClub({
      name: editName.trim(),
      category: editCategory.trim() || 'Technical Society',
      description: editDesc.trim() || club.description,
      icon: club.icon,
      meta: `${club.memberCount} member${club.memberCount === 1 ? '' : 's'} • ${subGroups.length} group${subGroups.length === 1 ? '' : 's'}`,
    });
    setEditClubOpen(false);
    flashToast('Club details updated');
  };

  const handlePublishAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage || !annBody.trim()) return;
    setAnnError(null);
    setPostingAnn(true);
    try {
      await onPostAnnouncement({
        title: annTitle.trim() || `${club.name} Announcement`,
        body: annBody.trim(),
      });
      setAnnTitle('');
      setAnnBody('');
      flashToast('Club announcement published');
    } catch (err: unknown) {
      setAnnError(err instanceof Error ? err.message : 'Could not publish club announcement.');
    } finally {
      setPostingAnn(false);
    }
  };

  const managerInitials =
    club.leadManager
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('') || 'SM';

  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-xl pb-24 lg:pb-gutter-xl max-w-7xl w-full mx-auto flex flex-col gap-gutter-lg">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => onNavigate('clubs')}
          className="inline-flex items-center gap-1.5 text-light-primary font-label text-label-lg hover:underline cursor-pointer"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            arrow_back
          </span>
          <span>All Clubs</span>
        </button>
        {toastMsg && (
          <span className="px-3 py-1 rounded bg-success-container text-on-success-container font-label text-label-md">
            {toastMsg}
          </span>
        )}
      </div>

      {/* Community Header */}
      <article className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <span className="inline-flex items-center justify-center w-14 h-14 rounded-md bg-soft-blue text-light-primary shrink-0">
            <span className="material-symbols-outlined text-headline-lg" aria-hidden="true">
              {club.icon}
            </span>
          </span>
          <div className="flex flex-col gap-gutter-xs">
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <h1 className="font-headline text-headline-md text-navy-900">{club.name}</h1>
              <span className="px-2.5 py-0.5 rounded-full bg-soft-blue text-on-soft-blue font-label text-label-md">
                {club.category || 'Community'}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-md">
                {isMember ? 'Joined' : 'Preview'}
              </span>
            </div>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              {club.memberCount} {club.memberCount === 1 ? 'member' : 'members'} • {subGroups.length}{' '}
              {subGroups.length === 1 ? 'group' : 'groups'} • Student Manager: {club.leadManager}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
          {!isMember && (
            <button
              type="button"
              onClick={() => onJoinClub(club.id)}
              className="px-gutter-md py-2 rounded bg-light-primary text-light-on-primary hover:bg-navy-900 font-label text-label-md flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                person_add
              </span>
              <span>Join club</span>
            </button>
          )}
          {canManage && (
            <>
              <button
                type="button"
                onClick={() => {
                  setEditName(club.name);
                  setEditCategory(club.category || 'Technical Society');
                  setEditDesc(club.description);
                  setEditClubOpen(true);
                }}
                className="px-gutter-md py-2 rounded bg-light-surface border border-light-outline-variant text-navy-900 hover:bg-soft-blue font-label text-label-md transition-colors cursor-pointer whitespace-nowrap"
              >
                Edit club
              </button>
              <button
                type="button"
                onClick={() => setNewGroupOpen(true)}
                className="px-gutter-md py-2 rounded bg-light-primary text-light-on-primary hover:bg-navy-900 font-label text-label-md flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  group_add
                </span>
                <span>New group</span>
              </button>
            </>
          )}
        </div>
      </article>

      {/* Community Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Left Rail */}
        <aside
          aria-label="Community channels and groups"
          className="lg:col-span-4 bg-light-surface border border-light-outline-variant rounded-md p-gutter-md shadow-sm flex flex-col gap-gutter-md"
        >
          {/* About Club Summary */}
          <div className="flex flex-col gap-1 pb-gutter-sm border-b border-light-outline-variant">
            <span className="font-label text-label-md text-light-on-surface-variant">About this club</span>
            <p className="font-body text-body-sm text-light-on-surface">{club.description}</p>
          </div>

          {/* Group Search */}
          <label className="relative flex items-center w-full">
            <span className="sr-only font-label text-label-md">Search groups</span>
            <span
              className="material-symbols-outlined absolute left-3 text-light-on-surface-variant text-title-md pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              value={groupSearch}
              onChange={(e) => setGroupSearch(e.target.value)}
              placeholder="Search groups or channels..."
              className="w-full pl-9 pr-3 py-2 rounded bg-light-surface-container-low border border-light-outline-variant text-body-sm text-light-on-surface placeholder:text-light-muted focus:bg-light-surface focus:border-light-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            />
          </label>

          {/* Sub-groups Inside Club */}
          <div className="flex flex-col gap-gutter-xs pt-gutter-xs">
            <div className="flex items-center justify-between px-1">
              <span className="font-label text-label-md text-light-on-surface-variant">
                Groups in this club ({subGroups.length})
              </span>
              {canManage && (
                <button
                  type="button"
                  onClick={() => setNewGroupOpen(true)}
                  className="font-label text-label-md text-light-primary hover:underline cursor-pointer"
                >
                  + Create
                </button>
              )}
            </div>

            {visibleGroups.length === 0 ? (
              <p className="font-body text-body-sm text-light-on-surface-variant px-1 py-2">
                No discussion groups yet.
              </p>
            ) : (
              visibleGroups.map((group) => {
                const selected = group.id === activeGroup?.id;
                return (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => onSelectGroup(group.id)}
                    className={`w-full p-2.5 rounded-md text-left flex items-start gap-gutter-sm transition-colors cursor-pointer ${
                      selected
                        ? 'bg-light-surface-container-low border border-light-outline-variant'
                        : 'hover:bg-light-surface-container-low'
                    }`}
                  >
                    <span
                      className={`inline-flex items-center justify-center w-9 h-9 rounded-full font-label text-label-md shrink-0 ${
                        selected ? 'bg-navy-900 text-on-navy-900' : 'bg-soft-blue text-on-soft-blue'
                      }`}
                    >
                      {group.initials}
                    </span>
                    <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                      <span className="font-title text-title-sm text-navy-900 truncate">{group.name}</span>
                      <span className="font-body text-body-sm text-light-on-surface-variant truncate">
                        {group.preview}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Delegated Student Manager */}
          <div className="flex flex-col gap-gutter-xs pt-gutter-sm border-t border-light-outline-variant">
            <span className="px-1 font-label text-label-md text-light-on-surface-variant">
              Club Student Manager
            </span>
            <div className="flex items-center gap-gutter-sm px-1 py-1">
              <div className="w-8 h-8 rounded-full bg-soft-blue text-navy-900 flex items-center justify-center font-label text-label-md shrink-0">
                {managerInitials}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-title text-title-sm text-navy-900 truncate">{club.leadManager}</span>
                <span className="font-body text-body-sm text-light-on-surface-variant truncate">
                  {club.managerUid === currentUid ? 'You manage this club' : 'Delegated Lead Manager'}
                </span>
              </div>
            </div>
          </div>
        </aside>

        {/* Right Column: Official Club Announcements + Active Group Chat */}
        <div className="lg:col-span-8 flex flex-col gap-gutter-lg">
          {/* 1. Official Club Announcements (Student Manager & Admin Post; Members Read-Only) */}
          <section className="bg-light-surface border border-light-outline-variant rounded-md shadow-sm overflow-hidden flex flex-col">
            <header className="px-gutter-lg py-3.5 border-b border-light-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm bg-light-surface">
              <div className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-title-lg text-light-primary" aria-hidden="true">
                  campaign
                </span>
                <div className="flex flex-col">
                  <h2 className="font-title text-title-md text-navy-900">Club Announcements</h2>
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    {canManage
                      ? 'You can broadcast official announcements to all members'
                      : `Read-only broadcast channel • Posted by ${club.leadManager} & Admins`}
                  </span>
                </div>
              </div>
              <span className="font-label text-label-md text-light-primary shrink-0">
                {canManage ? 'Manager Posting Enabled' : 'Read-Only Channel'}
              </span>
            </header>

            <div className="p-gutter-lg bg-light-surface-container-low flex flex-col gap-gutter-md">
              {/* Announcement Composer — visible ONLY to the Club's Student Manager & Campus Admins */}
              {canManage && (
                <form
                  onSubmit={(e) => void handlePublishAnnouncement(e)}
                  className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-title text-title-sm text-navy-900">
                      Post an official club announcement
                    </span>
                    <span className="font-label text-label-md text-light-on-surface-variant">
                      {club.managerUid === currentUid && !isAdmin ? 'Student Manager' : 'Campus Admin'}
                    </span>
                  </div>
                  {annError && (
                    <div role="alert" className="p-2.5 rounded bg-danger-container text-on-danger-container font-body text-body-sm">
                      {annError}
                    </div>
                  )}
                  <input
                    type="text"
                    maxLength={140}
                    value={annTitle}
                    onChange={(e) => setAnnTitle(e.target.value)}
                    placeholder="Announcement headline (optional)"
                    className="w-full px-3 py-2 rounded bg-light-surface-container-low border border-light-outline-variant text-body-sm text-light-on-surface focus:bg-light-surface focus:border-light-primary focus:outline-none"
                  />
                  <textarea
                    rows={2}
                    required
                    maxLength={2000}
                    value={annBody}
                    onChange={(e) => setAnnBody(e.target.value)}
                    placeholder={`Write an announcement for ${club.name} members...`}
                    className="w-full px-3 py-2 rounded bg-light-surface-container-low border border-light-outline-variant text-body-md text-light-on-surface focus:bg-light-surface focus:border-light-primary focus:outline-none"
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={postingAnn || !annBody.trim()}
                      className="inline-flex items-center gap-1.5 px-gutter-md py-2 rounded bg-light-primary text-light-on-primary hover:bg-navy-900 font-label text-label-md transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
                    >
                      <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                        campaign
                      </span>
                      <span>{postingAnn ? 'Posting...' : 'Post announcement'}</span>
                    </button>
                  </div>
                </form>
              )}

              {/* Live Announcements Feed */}
              {announcements.length === 0 ? (
                <div className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-md">
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    No official club announcements yet.
                    {canManage ? ' Post the first update above.' : ''}
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-gutter-sm max-h-80 overflow-y-auto">
                  {announcements.map((ann) => (
                    <article
                      key={ann.id}
                      className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-md flex flex-col gap-1.5"
                    >
                      <div className="flex items-start justify-between gap-gutter-sm">
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <h3 className="font-title text-title-sm text-navy-900">{ann.title}</h3>
                          <span className="font-label text-label-md text-light-on-surface-variant">
                            {ann.authorName} • {ann.authorRole} • {ann.time}
                          </span>
                        </div>
                        {canManage && (
                          <button
                            type="button"
                            onClick={() => void onDeleteAnnouncement(ann.id)}
                            className="px-2 py-0.5 rounded border border-light-outline-variant text-danger hover:bg-danger-container font-label text-label-sm shrink-0 cursor-pointer"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                      <p className="font-body text-body-md text-light-on-surface whitespace-pre-line">
                        {ann.body}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* 2. Sub-Group Chat Area */}
          {activeGroup && (
            <section className="bg-light-surface border border-light-outline-variant rounded-md shadow-sm overflow-hidden flex flex-col">
              <header className="px-gutter-lg py-3.5 border-b border-light-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-sm">
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-navy-900 text-on-navy-900 font-label text-label-md shrink-0">
                    {activeGroup.initials}
                  </span>
                  <div className="flex flex-col">
                    <h2 className="font-title text-title-md text-navy-900">{activeGroup.name}</h2>
                    <span className="font-body text-body-sm text-light-on-surface-variant">
                      {activeGroup.membersSummary}
                    </span>
                  </div>
                </div>
              </header>

              {!isMember ? (
                <div className="p-gutter-xl bg-light-surface-container-low flex flex-col items-center text-center gap-gutter-sm">
                  <span className="material-symbols-outlined text-headline-md text-light-primary" aria-hidden="true">
                    lock
                  </span>
                  <h3 className="font-title text-title-md text-navy-900">Members-only discussion channel</h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant max-w-md">
                    Join {club.name} to view live messages and participate in {activeGroup.name}.
                  </p>
                  <button
                    type="button"
                    onClick={() => onJoinClub(club.id)}
                    className="px-gutter-md py-2 rounded bg-light-primary text-light-on-primary hover:bg-navy-900 font-label text-label-md cursor-pointer"
                  >
                    Join {club.name}
                  </button>
                </div>
              ) : (
                <>
                  <div className="p-gutter-lg bg-light-surface-container-low flex flex-col gap-gutter-md min-h-64 max-h-[45vh] overflow-y-auto">
                    {groupMessages.length === 0 ? (
                      <p className="self-center font-body text-body-sm text-light-on-surface-variant my-auto">
                        No messages in {activeGroup.name} yet. Start the conversation below.
                      </p>
                    ) : (
                      groupMessages.map((msg) =>
                        msg.isMe ? (
                          <div
                            key={msg.id}
                            className="self-end bg-light-primary text-light-on-primary rounded-2xl rounded-tr-sm px-4 py-2.5 shadow-sm max-w-xl flex flex-col gap-1"
                          >
                            <p className="font-body text-body-sm">{msg.text}</p>
                            <div className="flex items-center justify-end gap-1 text-ice-200">
                              <span className="font-label text-label-md">{msg.time}</span>
                              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                                done_all
                              </span>
                            </div>
                          </div>
                        ) : (
                          <div key={msg.id} className="flex items-start gap-gutter-sm max-w-xl">
                            <Avatar
                              src={msg.senderAvatar}
                              name={msg.senderName}
                              initials={msg.senderName
                                .split(' ')
                                .map((n) => n[0])
                                .join('')
                                .slice(0, 2)}
                              className="w-8 h-8 rounded-full object-cover shrink-0"
                            />
                            <div className="bg-light-surface border border-light-outline-variant rounded-2xl rounded-tl-sm px-4 py-2.5 shadow-sm flex flex-col gap-1.5">
                              <div className="flex items-center justify-between gap-gutter-md">
                                <span className="font-label text-label-md text-light-primary">
                                  {msg.senderMeta ?? msg.senderName}
                                </span>
                                <span className="font-label text-label-md text-light-on-surface-variant">{msg.time}</span>
                              </div>
                              <p className="font-body text-body-sm text-light-on-surface">{msg.text}</p>
                            </div>
                          </div>
                        )
                      )
                    )}
                  </div>

                  <footer className="p-gutter-md bg-light-surface border-t border-light-outline-variant flex items-center gap-gutter-sm">
                    <input
                      type="text"
                      value={chatDraft}
                      onChange={(e) => setChatDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleSend();
                        }
                      }}
                      placeholder={`Message ${activeGroup.name}...`}
                      className="flex-1 px-gutter-md py-2 rounded bg-light-surface-container-low border border-light-outline-variant text-body-md text-light-on-surface placeholder:text-light-muted focus:bg-light-surface focus:border-light-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                    />
                    <button
                      type="button"
                      onClick={handleSend}
                      className="inline-flex items-center gap-1.5 px-gutter-md py-2 rounded bg-light-primary text-light-on-primary hover:bg-navy-900 font-label text-label-md shrink-0 transition-colors cursor-pointer"
                    >
                      <span>Send</span>
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        send
                      </span>
                    </button>
                  </footer>
                </>
              )}
            </section>
          )}
        </div>
      </div>

      {/* Create Sub-Group Modal (Manager/Admin Only) */}
      {canManage && newGroupOpen && (
        <div
          className="fixed inset-0 z-50 bg-navy-900/50 flex items-center justify-center p-4"
          onClick={() => setNewGroupOpen(false)}
        >
          <form
            onSubmit={handleCreate}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-light-surface border border-light-outline-variant rounded-md shadow-xl p-gutter-lg flex flex-col gap-gutter-md"
          >
            <h2 className="font-title text-title-lg text-navy-900">Create new sub-group</h2>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-navy-900">Group name</span>
              <input
                type="text"
                required
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                placeholder="e.g. System Design Study Circle"
                className="px-3 py-2 rounded bg-light-surface-container-low border border-light-outline-variant text-body-md focus:border-light-primary focus:outline-none"
              />
            </label>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setNewGroupOpen(false)}
                className="px-4 py-2 rounded border border-light-outline-variant text-navy-900 font-label text-label-md cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md cursor-pointer"
              >
                Create group
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Club Modal (Manager/Admin Only) */}
      {canManage && editClubOpen && (
        <div
          className="fixed inset-0 z-50 bg-navy-900/50 flex items-center justify-center p-4"
          onClick={() => setEditClubOpen(false)}
        >
          <form
            onSubmit={(e) => void handleSaveClubEdit(e)}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-light-surface border border-light-outline-variant rounded-md shadow-xl p-gutter-lg flex flex-col gap-gutter-md"
          >
            <h2 className="font-title text-title-lg text-navy-900">Edit club details</h2>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy-900">Club name</span>
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="px-3 py-2 rounded bg-light-surface-container-low border border-light-outline-variant text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy-900">Category</span>
              <input
                type="text"
                required
                value={editCategory}
                onChange={(e) => setEditCategory(e.target.value)}
                className="px-3 py-2 rounded bg-light-surface-container-low border border-light-outline-variant text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy-900">Description</span>
              <textarea
                rows={3}
                required
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                className="px-3 py-2 rounded bg-light-surface-container-low border border-light-outline-variant text-body-md"
              />
            </label>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditClubOpen(false)}
                className="px-4 py-2 rounded border border-light-outline-variant text-navy-900 font-label text-label-md cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md cursor-pointer"
              >
                Save changes
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}

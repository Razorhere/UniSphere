import { useState } from 'react';
import {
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
  subGroups: ClubSubGroup[];
  activeGroupId: string | null;
  onSelectGroup: (groupId: string) => void;
  messages: ClubMessage[];
  onJoinClub: (clubId: string) => void;
  onEditClub: (updates: { name: string; category: string; description: string; icon?: string; meta?: string }) => Promise<void>;
  onSendClubMessage: (groupId: string, text: string) => void;
  onCreateGroup: (name: string) => void;
  onNavigate: (route: PageRoute) => void;
}

export function ClubDetailView({
  club,
  currentUid,
  isAdmin,
  subGroups,
  activeGroupId,
  onSelectGroup,
  messages,
  onJoinClub,
  onEditClub,
  onSendClubMessage,
  onCreateGroup,
  onNavigate,
}: ClubDetailViewProps) {
  const [groupSearch, setGroupSearch] = useState('');
  const [chatDraft, setChatDraft] = useState('');
  const [reactions, setReactions] = useState({ thumbs: 1, fire: 1, userThumbs: false, userFire: false });
  const [newGroupOpen, setNewGroupOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [editClubOpen, setEditClubOpen] = useState(false);
  const [editName, setEditName] = useState(club.name);
  const [editCategory, setEditCategory] = useState(club.category || 'Technical Society');
  const [editDesc, setEditDesc] = useState(club.description);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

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
          className="inline-flex items-center gap-1.5 text-light-primary font-label text-label-lg hover:underline"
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
              className="px-gutter-md py-2 rounded bg-light-primary text-light-on-primary hover:bg-navy-900 font-label text-label-md flex items-center gap-1.5 transition-colors"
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
                className="px-gutter-md py-2 rounded bg-light-surface border border-light-outline-variant text-navy-900 hover:bg-soft-blue font-label text-label-md transition-colors"
              >
                Edit club
              </button>
              <button
                type="button"
                onClick={() => setNewGroupOpen(true)}
                className="px-gutter-md py-2 rounded bg-light-primary text-light-on-primary hover:bg-navy-900 font-label text-label-md flex items-center gap-1.5 transition-colors"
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
                  className="font-label text-label-md text-light-primary hover:underline"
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
                    className={`w-full p-2.5 rounded-md text-left flex items-start gap-gutter-sm transition-colors ${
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
                  Delegated Lead Manager
                </span>
              </div>
            </div>
          </div>
        </aside>

        {/* Right Column: Overview + Active Group Chat */}
        <div className="lg:col-span-8 flex flex-col gap-gutter-lg">
          {/* 1. Club Overview / Broadcast */}
          <section className="bg-light-surface border border-light-outline-variant rounded-md shadow-sm overflow-hidden flex flex-col">
            <header className="px-gutter-lg py-3.5 border-b border-light-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm bg-light-surface">
              <div className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-title-lg text-light-primary" aria-hidden="true">
                  campaign
                </span>
                <div className="flex flex-col">
                  <h2 className="font-title text-title-md text-navy-900">About &amp; Announcements</h2>
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    Managed by {club.leadManager}
                  </span>
                </div>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-navy-900 text-on-navy-900 font-label text-label-md shrink-0">
                Manager Curated
              </span>
            </header>

            <div className="p-gutter-lg bg-light-surface-container-low flex flex-col gap-gutter-md">
              <article className="bg-light-surface border border-light-outline-variant rounded-2xl rounded-tl-sm p-gutter-md shadow-sm flex flex-col gap-2 max-w-2xl">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <div className="flex items-center gap-gutter-xs">
                    <span className="font-title text-title-sm text-navy-900">{club.leadManager}</span>
                    <span className="px-2 py-0.5 rounded-full bg-soft-blue text-on-soft-blue font-label text-label-md">
                      Student Manager
                    </span>
                  </div>
                </div>
                <p className="font-body text-body-md text-light-on-surface">{club.description}</p>
                <div className="flex flex-wrap items-center gap-gutter-xs pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      setReactions((r) => ({
                        ...r,
                        userThumbs: !r.userThumbs,
                        thumbs: r.userThumbs ? r.thumbs - 1 : r.thumbs + 1,
                      }))
                    }
                    className={`px-2.5 py-0.5 rounded-full border font-label text-label-md transition-colors ${
                      reactions.userThumbs
                        ? 'bg-soft-blue border-light-primary text-light-primary'
                        : 'bg-light-surface-container-low border-light-outline-variant text-navy-900'
                    }`}
                  >
                    👍 {reactions.thumbs}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setReactions((r) => ({
                        ...r,
                        userFire: !r.userFire,
                        fire: r.userFire ? r.fire - 1 : r.fire + 1,
                      }))
                    }
                    className={`px-2.5 py-0.5 rounded-full border font-label text-label-md transition-colors ${
                      reactions.userFire
                        ? 'bg-soft-blue border-light-primary text-light-primary'
                        : 'bg-light-surface-container-low border-light-outline-variant text-navy-900'
                    }`}
                  >
                    🔥 {reactions.fire}
                  </button>
                </div>
              </article>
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
                    className="px-gutter-md py-2 rounded bg-light-primary text-light-on-primary hover:bg-navy-900 font-label text-label-md"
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
                      className="inline-flex items-center gap-1.5 px-gutter-md py-2 rounded bg-light-primary text-light-on-primary hover:bg-navy-900 font-label text-label-md shrink-0 transition-colors"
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
                className="px-4 py-2 rounded border border-light-outline-variant text-navy-900 font-label text-label-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md"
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
                className="px-4 py-2 rounded border border-light-outline-variant text-navy-900 font-label text-label-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md"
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

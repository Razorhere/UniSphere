import { useState } from 'react';
import {
  ConversationItem,
  DirectMessage,
  PageRoute,
  UserProfile,
} from '../data/campusData';
import { Avatar } from './Avatar';

interface MessagesViewProps {
  currentUid: string;
  conversations: ConversationItem[];
  activeConvId: string | null;
  onSelectConversation: (convId: string) => void;
  messages: DirectMessage[];
  members: UserProfile[];
  onSendMessage: (conversationId: string, text: string) => void;
  onStartNewConversation: (member: UserProfile) => Promise<string>;
  onStartCall: (callTargetName: string, callTargetAvatar?: string, startWithVideo?: boolean) => void;
  onNavigate: (route: PageRoute) => void;
}

export function MessagesView({
  currentUid,
  conversations,
  activeConvId,
  onSelectConversation,
  messages,
  members,
  onSendMessage,
  onStartNewConversation,
  onStartCall,
  onNavigate,
}: MessagesViewProps) {
  const [filterText, setFilterText] = useState('');
  const [draft, setDraft] = useState('');
  const [newChatModalOpen, setNewChatModalOpen] = useState(false);

  const activeConv = conversations.find((c) => c.id === activeConvId) ?? conversations[0];
  const visibleConversations = conversations.filter((c) =>
    c.name.toLowerCase().includes(filterText.trim().toLowerCase())
  );
  const threadMessages = messages.filter((m) => m.conversationId === activeConv?.id);
  const peerCandidates = members.filter((m) => m.id !== currentUid);

  const handleSend = () => {
    const text = draft.trim();
    if (!text || !activeConv) return;
    onSendMessage(activeConv.id, text);
    setDraft('');
  };

  const handleCallClick = (video: boolean) => {
    if (!activeConv) return;
    const targetName = activeConv.name;
    const targetAvatar = activeConv.avatarUrl;
    onStartCall(targetName, targetAvatar, video);
  };

  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-lg pb-24 lg:pb-gutter-lg max-w-7xl w-full mx-auto">
      <div className="bg-light-surface border border-light-outline-variant rounded-md shadow-sm grid grid-cols-1 lg:grid-cols-12 min-h-[75vh]">
        {/* Column 1: Conversation List */}
        <section
          aria-label="Conversations"
          className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-light-outline-variant flex flex-col"
        >
          <header className="p-gutter-md border-b border-light-outline-variant flex items-center justify-between gap-gutter-sm">
            <h1 className="font-title text-title-lg text-navy-900">Messages</h1>
            <button
              type="button"
              onClick={() => setNewChatModalOpen(true)}
              aria-label="New conversation"
              className="inline-flex items-center justify-center w-9 h-9 rounded bg-soft-blue text-on-soft-blue hover:bg-light-primary hover:text-light-on-primary transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                edit_square
              </span>
            </button>
          </header>

          <div className="p-gutter-sm border-b border-light-outline-variant">
            <input
              type="search"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Filter chats..."
              className="w-full px-3 py-2 rounded bg-light-surface-container-low border border-light-outline-variant text-body-sm text-light-on-surface placeholder:text-light-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus:border-light-primary"
            />
          </div>

          <div className="flex flex-col divide-y divide-light-outline-variant">
            {visibleConversations.length === 0 ? (
              <div className="p-gutter-md flex flex-col gap-2 text-center">
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  No conversations yet.
                </p>
                <button
                  type="button"
                  onClick={() => setNewChatModalOpen(true)}
                  className="self-center px-3 py-1.5 rounded bg-light-primary text-light-on-primary font-label text-label-md"
                >
                  Start a chat
                </button>
              </div>
            ) : (
              visibleConversations.map((conv) => {
                const isSelected = conv.id === activeConv?.id;
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => onSelectConversation(conv.id)}
                    className={`p-gutter-md text-left flex items-start gap-gutter-sm transition-colors duration-state-change ${
                      isSelected ? 'bg-soft-blue' : 'hover:bg-light-surface-container-low'
                    }`}
                  >
                    {conv.avatarUrl ? (
                      <Avatar
                        src={conv.avatarUrl}
                        name={conv.name}
                        initials={conv.initials ?? 'U'}
                        className="w-10 h-10 rounded-full object-cover border border-light-outline-variant shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center font-label text-label-md shrink-0">
                        <span>{conv.initials}</span>
                      </div>
                    )}

                    <div className="flex-1 min-w-0 flex flex-col gap-gutter-xs">
                      <div className="flex items-center justify-between gap-gutter-xs">
                        <span className="font-title text-title-sm text-navy-900 truncate">{conv.name}</span>
                        <span className="font-label text-label-md text-light-on-surface-variant tabular-nums shrink-0">
                          {conv.lastTime}
                        </span>
                      </div>
                      <span
                        className={`font-body text-body-sm truncate ${
                          isSelected ? 'text-navy-900' : 'text-light-on-surface-variant'
                        }`}
                      >
                        {conv.lastMessage}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </section>

        {/* Column 2: Active Conversation */}
        {activeConv ? (
          <section
            aria-label="Active conversation"
            className="lg:col-span-5 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-light-outline-variant"
          >
            <header className="p-gutter-md border-b border-light-outline-variant flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm min-w-0">
                {activeConv.avatarUrl ? (
                  <Avatar
                    src={activeConv.avatarUrl}
                    name={activeConv.name}
                    initials={activeConv.initials ?? 'U'}
                    className="w-10 h-10 rounded-full object-cover border border-light-outline-variant shrink-0"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center font-label text-label-md shrink-0">
                    <span>{activeConv.initials}</span>
                  </div>
                )}
                <div className="flex flex-col min-w-0">
                  <span className="font-title text-title-md text-navy-900 truncate">{activeConv.name}</span>
                  <span className="font-body text-body-sm text-light-on-surface-variant truncate">
                    {activeConv.subtitle}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-gutter-xs shrink-0">
                <button
                  type="button"
                  onClick={() => handleCallClick(false)}
                  aria-label="Start audio call"
                  className="inline-flex items-center justify-center w-9 h-9 rounded text-light-on-surface-variant hover:bg-soft-blue hover:text-navy-900"
                >
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                    call
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCallClick(true)}
                  aria-label="Start video call"
                  className="inline-flex items-center justify-center w-9 h-9 rounded text-light-on-surface-variant hover:bg-soft-blue hover:text-navy-900"
                >
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                    videocam
                  </span>
                </button>
              </div>
            </header>

            <div className="flex-1 p-gutter-md flex flex-col gap-gutter-md overflow-y-auto bg-light-surface-container-low min-h-80 max-h-[58vh]">
              {threadMessages.length === 0 ? (
                <p className="self-center my-auto font-body text-body-sm text-light-on-surface-variant">
                  Send a message to start this conversation.
                </p>
              ) : (
                threadMessages.map((msg) =>
                  msg.isMe ? (
                    <div key={msg.id} className="flex items-end justify-end gap-gutter-sm self-end max-w-md">
                      <div className="flex flex-col items-end gap-gutter-xs">
                        <span className="font-label text-label-md text-light-on-surface-variant">
                          You • {msg.time}
                        </span>
                        <div className="p-3 rounded-md bg-light-primary text-light-on-primary text-body-md">
                          <p>{msg.text}</p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div key={msg.id} className="flex items-start gap-gutter-sm max-w-md">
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
                      <div className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-md text-light-on-surface-variant">
                          {msg.senderName} • {msg.time}
                        </span>
                        <div className="p-3 rounded-md bg-light-surface border border-light-outline-variant text-body-md text-light-on-surface">
                          <p>{msg.text}</p>
                        </div>
                      </div>
                    </div>
                  )
                )
              )}
            </div>

            <footer className="p-gutter-md bg-light-surface border-t border-light-outline-variant flex items-center gap-gutter-sm">
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder="Write a message..."
                className="flex-1 px-gutter-md py-2 rounded bg-light-surface-container-low border border-light-outline-variant text-body-md text-light-on-surface placeholder:text-light-muted focus:bg-light-surface focus:border-light-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
              />
              <button
                type="button"
                onClick={handleSend}
                aria-label="Send message"
                className="inline-flex items-center justify-center px-gutter-md py-2 rounded bg-light-primary text-light-on-primary hover:bg-navy-900 font-label text-label-lg transition-colors duration-state-change shrink-0"
              >
                Send
              </button>
            </footer>
          </section>
        ) : (
          <section className="lg:col-span-8 flex flex-col items-center justify-center p-gutter-xl text-center gap-gutter-sm">
            <span className="material-symbols-outlined text-headline-lg text-light-primary" aria-hidden="true">
              forum
            </span>
            <h2 className="font-title text-title-md text-navy-900">Select or start a conversation</h2>
            <p className="font-body text-body-sm text-light-on-surface-variant max-w-sm">
              Choose a classmate from the Campus Network to begin messaging in real time.
            </p>
            <button
              type="button"
              onClick={() => setNewChatModalOpen(true)}
              className="px-gutter-md py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md"
            >
              New message
            </button>
          </section>
        )}

        {/* Column 3: Details Panel */}
        {activeConv && (
          <aside aria-label="Conversation details" className="hidden lg:flex lg:col-span-3 flex-col p-gutter-md gap-gutter-lg">
            <div className="flex flex-col items-center text-center gap-gutter-xs pb-gutter-md border-b border-light-outline-variant">
              {activeConv.avatarUrl ? (
                <Avatar
                  src={activeConv.avatarUrl}
                  name={activeConv.name}
                  initials={activeConv.initials ?? 'U'}
                  className="w-14 h-14 rounded-full object-cover border border-light-outline-variant"
                />
              ) : (
                <div className="w-14 h-14 rounded-full bg-soft-blue text-on-soft-blue flex items-center justify-center font-title text-title-lg">
                  <span>{activeConv.initials}</span>
                </div>
              )}
              <h2 className="font-title text-title-md text-navy-900">{activeConv.name}</h2>
              <span className="font-body text-body-sm text-light-on-surface-variant">{activeConv.subtitle}</span>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              <span className="font-label text-label-md text-light-on-surface-variant">
                Participants ({activeConv.members.length})
              </span>
              {activeConv.members.map((m) => (
                <div key={m.name} className="flex items-center gap-gutter-sm">
                  <Avatar
                    src={m.avatarUrl}
                    name={m.name}
                    initials={m.initials}
                    className="w-8 h-8 rounded-full object-cover shrink-0"
                    fallbackClassName="w-8 h-8 rounded-full bg-soft-blue text-on-soft-blue flex items-center justify-center font-label text-label-md shrink-0"
                  />
                  <span className="font-body text-body-sm text-navy-900 truncate">{m.name}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-gutter-sm pt-gutter-md border-t border-light-outline-variant">
              <span className="font-label text-label-md text-light-on-surface-variant">Shared files</span>
              {activeConv.sharedFiles.length === 0 ? (
                <span className="font-body text-body-sm text-light-muted">No files shared yet</span>
              ) : (
                activeConv.sharedFiles.map((file) => (
                  <button
                    key={file.name}
                    type="button"
                    onClick={() => onNavigate(file.targetRoute)}
                    className="p-2.5 rounded bg-light-surface-container-low border border-light-outline-variant flex items-center gap-gutter-sm hover:border-light-primary text-left"
                  >
                    <span className="material-symbols-outlined text-title-lg text-light-primary" aria-hidden="true">
                      picture_as_pdf
                    </span>
                    <span className="font-body text-body-sm text-navy-900 truncate">{file.name}</span>
                  </button>
                ))
              )}
            </div>
          </aside>
        )}
      </div>

      {/* New Chat Modal */}
      {newChatModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-navy-900/50 flex items-center justify-center p-4"
          onClick={() => setNewChatModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-light-surface border border-light-outline-variant rounded-md shadow-xl p-gutter-lg flex flex-col gap-gutter-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-title text-title-lg text-navy-900">Start new conversation</h2>
              <button
                type="button"
                onClick={() => setNewChatModalOpen(false)}
                className="text-light-on-surface-variant hover:text-navy-900"
                aria-label="Close"
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <div className="flex flex-col divide-y divide-light-outline-variant max-h-72 overflow-y-auto">
              {peerCandidates.length === 0 ? (
                <p className="font-body text-body-sm text-light-on-surface-variant py-3">
                  No other peers found yet.
                </p>
              ) : (
                peerCandidates.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={async () => {
                      const targetConvId = await onStartNewConversation(m);
                      onSelectConversation(targetConvId);
                      setNewChatModalOpen(false);
                    }}
                    className="py-2.5 flex items-center justify-between gap-3 hover:bg-soft-blue px-2 rounded text-left"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar src={m.avatarUrl} name={m.name} initials={m.initials} className="w-9 h-9 rounded-full object-cover shrink-0" />
                      <div className="flex flex-col min-w-0">
                        <span className="font-title text-title-sm text-navy-900 truncate">{m.name}</span>
                        <span className="font-body text-body-sm text-light-on-surface-variant truncate">{m.subtitle}</span>
                      </div>
                    </div>
                    <span className="font-label text-label-md text-light-primary shrink-0">Message</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

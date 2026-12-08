import { useEffect, useRef, useState } from 'react';
import { PageRoute } from '../data/campusData';
import { auth } from '../lib/firebase';

interface SourceCitation {
  title: string;
  meta: string;
  route: PageRoute;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  bullets?: string[];
  sources?: SourceCitation[];
}

interface UnisphereAIViewProps {
  initialPrompt: string | null;
  onConsumeInitialPrompt: () => void;
  onNavigate: (route: PageRoute) => void;
}

const SUGGESTED_PROMPTS = [
  'What classes do I have tomorrow?',
  'Find DBMS previous-year questions.',
  'Summarize recent campus announcements.',
  'What events are coming up this week?',
];

const INITIAL_THREAD: ChatMessage[] = [
  {
    id: 'seed-user-1',
    role: 'user',
    text: 'Find DBMS previous-year questions for Semester 5.',
  },
  {
    id: 'seed-ai-1',
    role: 'assistant',
    text: 'Here are the verified CS-501 Database Management Systems previous-year question papers available in your Resource Library:',
    bullets: [
      '2024 End-Sem & Mid-Sem Question Set (Normalization, B+ Trees, Concurrency Control)',
      '2023 End-Sem Question Paper with SQL Query Solutions',
    ],
    sources: [
      {
        title: 'CS-501 DBMS PYQ (2024)',
        meta: 'Resource Library • CSE Sem 5',
        route: 'resources',
      },
      {
        title: 'CS-501 DBMS PYQ (2023)',
        meta: 'Resource Library • CSE Sem 5',
        route: 'resources',
      },
    ],
  },
];

function inferSourcesForPrompt(prompt: string): SourceCitation[] {
  const lower = prompt.toLowerCase();
  const sources: SourceCitation[] = [];
  if (lower.includes('dbms') || lower.includes('cs-501') || lower.includes('pyq') || lower.includes('notes')) {
    sources.push(
      { title: 'CS-501 DBMS PYQ (2024)', meta: 'Resource Library • CSE Sem 5', route: 'resources' },
      { title: 'CS-501 DBMS Mid-Sem Mock Test', meta: 'Resource Library • Admin Published', route: 'resources' }
    );
  } else if (lower.includes('class') || lower.includes('tomorrow') || lower.includes('timetable') || lower.includes('event')) {
    sources.push(
      { title: 'December 2026 Campus Calendar', meta: 'Calendar • Classes & Deadlines', route: 'calendar' },
      { title: 'Semester 5 Timetable & Subjects', meta: 'Academics • B.Tech CSE', route: 'academics' }
    );
  } else if (lower.includes('announcement') || lower.includes('club') || lower.includes('robotics')) {
    sources.push(
      { title: 'Campus Announcements Feed', meta: 'Dashboard • Verified Notices', route: 'dashboard' },
      { title: 'Clubs & Communities Directory', meta: 'BCET Technical Guilds', route: 'clubs' }
    );
  } else {
    sources.push({ title: 'BCET Resource Library', meta: 'Authorized Campus Index', route: 'resources' });
  }
  return sources;
}

export function UnisphereAIView({
  initialPrompt,
  onConsumeInitialPrompt,
  onNavigate,
}: UnisphereAIViewProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_THREAD);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const consumedRef = useRef<string | null>(null);

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;

    setErrorMsg(null);
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const currentUser = auth.currentUser;
      if (!currentUser) {
        throw new Error('Please sign in with your campus account to use Unisphere AI.');
      }
      const idToken = await currentUser.getIdToken();

      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          messages: nextHistory.map((m) => ({
            role: m.role,
            text: m.bullets ? `${m.text}\n${m.bullets.map((b) => `- ${b}`).join('\n')}` : m.text,
          })),
        }),
      });

      const data = (await response.json()) as { reply?: string; error?: string };
      if (!response.ok || !data.reply) {
        throw new Error(data.error || `Request failed with status ${response.status}`);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.reply!,
          sources: inferSourcesForPrompt(trimmed),
        },
      ]);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to reach Unisphere AI service.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialPrompt && initialPrompt !== consumedRef.current) {
      consumedRef.current = initialPrompt;
      onConsumeInitialPrompt();
      void sendPrompt(initialPrompt);
    }
  }, [initialPrompt, onConsumeInitialPrompt]);

  useEffect(() => {
    if (messages.length > INITIAL_THREAD.length || loading) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, loading]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendPrompt(input);
  };

  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-xl pb-24 lg:pb-gutter-xl max-w-4xl w-full mx-auto flex flex-col justify-between gap-gutter-lg">
      {/* Header & Scope Notice */}
      <section className="flex flex-col gap-gutter-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg text-navy-900">Unisphere AI</h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Ask questions about your timetable, study resources, and campus announcements.
            </p>
          </div>
          {messages.length > INITIAL_THREAD.length && (
            <button
              type="button"
              onClick={() => {
                setMessages(INITIAL_THREAD);
                setErrorMsg(null);
              }}
              className="px-3 py-1.5 rounded bg-light-surface border border-light-outline-variant text-navy-900 font-label text-label-md hover:bg-soft-blue self-start sm:self-auto"
            >
              Reset thread
            </button>
          )}
        </div>

        <div className="p-gutter-md rounded-md bg-soft-blue border border-light-outline-variant flex items-start gap-gutter-sm">
          <span className="material-symbols-outlined text-title-lg text-light-primary shrink-0 mt-0.5" aria-hidden="true">
            lock
          </span>
          <p className="font-body text-body-sm text-navy-900">
            Answers are generated strictly from schedules, public notices, and Resource Library documents you are authorized to access.
          </p>
        </div>

        {/* Suggested Prompt Chips */}
        <div className="flex flex-wrap gap-gutter-sm">
          {SUGGESTED_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={loading}
              onClick={() => void sendPrompt(prompt)}
              className="px-3 py-1.5 rounded-full bg-light-surface border border-light-outline-variant hover:border-light-primary text-navy-900 font-label text-label-md transition-colors duration-state-change disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>
      </section>

      {/* Conversation Thread */}
      <section className="flex-1 flex flex-col gap-gutter-lg">
        {messages.map((msg) =>
          msg.role === 'user' ? (
            <div key={msg.id} className="flex justify-end">
              <div className="max-w-xl p-gutter-md rounded-md bg-light-primary text-light-on-primary">
                <p className="font-body text-body-md whitespace-pre-wrap">{msg.text}</p>
              </div>
            </div>
          ) : (
            <article
              key={msg.id}
              className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
            >
              <header className="flex items-center gap-gutter-sm">
                <span className="inline-flex items-center justify-center w-8 h-8 rounded bg-soft-blue text-light-primary shrink-0">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    auto_awesome
                  </span>
                </span>
                <span className="font-title text-title-sm text-navy-900">Unisphere AI</span>
              </header>

              <div className="flex flex-col gap-gutter-sm text-body-md text-light-on-surface max-w-prose">
                <p className="whitespace-pre-wrap">{msg.text}</p>
                {msg.bullets && msg.bullets.length > 0 && (
                  <ul className="list-disc pl-5 flex flex-col gap-gutter-xs">
                    {msg.bullets.map((bullet) => (
                      <li key={bullet}>{bullet}</li>
                    ))}
                  </ul>
                )}
              </div>

              {msg.sources && msg.sources.length > 0 && (
                <div className="pt-gutter-sm border-t border-light-outline-variant flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-light-on-surface-variant">Sources</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                    {msg.sources.map((src) => (
                      <button
                        key={src.title}
                        type="button"
                        onClick={() => onNavigate(src.route)}
                        className="p-3 rounded bg-light-surface-container-low border border-light-outline-variant hover:border-light-primary flex items-center gap-gutter-sm text-left transition-colors"
                      >
                        <span className="material-symbols-outlined text-title-lg text-light-primary shrink-0" aria-hidden="true">
                          description
                        </span>
                        <div className="flex flex-col min-w-0">
                          <span className="font-title text-title-sm text-navy-900 truncate">{src.title}</span>
                          <span className="font-body text-body-sm text-light-on-surface-variant truncate">
                            {src.meta}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </article>
          )
        )}

        {/* Loading Skeleton State matching Workflow States */}
        {loading && (
          <article className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <span className="w-8 h-8 rounded-full bg-light-surface-container-high animate-pulse shrink-0" />
              <div className="flex-1 flex flex-col gap-1.5">
                <div className="h-3.5 w-48 rounded bg-light-surface-container-high animate-pulse" />
                <div className="h-3 w-32 rounded bg-light-surface-container animate-pulse" />
              </div>
            </div>
            <div className="p-gutter-md rounded bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-2">
              <div className="h-3.5 w-full rounded bg-light-surface-container-high animate-pulse" />
              <div className="h-3.5 w-5/6 rounded bg-light-surface-container-high animate-pulse" />
              <div className="h-3.5 w-2/3 rounded bg-light-surface-container animate-pulse" />
            </div>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              Checking authorized campus documents and course notes...
            </span>
          </article>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="p-gutter-md rounded-md bg-danger-container border border-light-outline-variant text-on-danger-container flex items-start justify-between gap-gutter-md"
          >
            <div className="flex items-start gap-gutter-sm">
              <span className="material-symbols-outlined text-title-lg shrink-0" aria-hidden="true">
                error
              </span>
              <div className="flex flex-col gap-0.5">
                <span className="font-title text-title-sm">Could not complete AI request</span>
                <span className="font-body text-body-sm">{errorMsg}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="font-label text-label-md underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}
        <div ref={bottomRef} />
      </section>

      {/* Bottom Composer */}
      <form
        onSubmit={handleSubmit}
        className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-sm shadow-sm flex items-center gap-gutter-sm"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask Unisphere AI about classes, notes, or events..."
          className="flex-1 px-gutter-md py-2.5 rounded bg-light-surface-container-low border border-light-outline-variant text-body-md text-light-on-surface placeholder:text-light-muted focus:bg-light-surface focus:border-light-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="inline-flex items-center justify-center gap-1.5 px-gutter-md py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-navy-900 font-label text-label-lg transition-colors duration-state-change shrink-0 disabled:opacity-50"
        >
          <span>Ask</span>
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            send
          </span>
        </button>
      </form>
    </main>
  );
}

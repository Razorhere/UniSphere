import { useEffect, useState } from 'react';
import { AVATARS, PageRoute } from '../data/campusData';
import { Avatar } from './Avatar';

interface TaskProgressViewProps {
  onNavigate: (route: PageRoute) => void;
}

export function TaskProgressView({ onNavigate }: TaskProgressViewProps) {
  const [paused, setPaused] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  const [progress, setProgress] = useState(68);
  const [copied, setCopied] = useState(false);
  const [logs, setLogs] = useState([
    { time: '11:16:04', text: 'Exporting Gantt charts...', highlight: false },
    { time: '11:08:42', text: 'Priya Sen updated report.md', highlight: false },
    { time: '11:02:14', text: '14/14 unit tests passed', highlight: true },
    { time: '10:15:30', text: 'Test suite initialized', highlight: false },
  ]);

  useEffect(() => {
    if (paused || cancelled || progress >= 100) return;
    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) return 100;
        const next = Math.min(100, prev + 4);
        if (next === 100) {
          setLogs((l) => [
            { time: '11:18:10', text: 'PDF report compiled and ready for CS-503 portal', highlight: true },
            ...l,
          ]);
        }
        return next;
      });
    }, 3500);
    return () => clearInterval(timer);
  }, [paused, cancelled, progress]);

  const handleRerun = () => {
    setCancelled(false);
    setPaused(false);
    setProgress(68);
    const now = new Date();
    const ts = now.toTimeString().slice(0, 8);
    setLogs((prev) => [
      { time: ts, text: 'Re-running 14 unit tests & PDF export...', highlight: true },
      ...prev,
    ]);
  };

  const handleCopyLog = () => {
    const text = logs.map((l) => `${l.time}  ${l.text}`).join('\n');
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const completedCount = progress >= 100 ? 3 : 2;
  const statusBadge = cancelled
    ? { label: 'Cancelled', cls: 'bg-danger-container text-on-danger-container' }
    : paused
      ? { label: 'Paused', cls: 'bg-warning-container text-on-warning-container' }
      : progress >= 100
        ? { label: 'Ready to submit', cls: 'bg-success-container text-on-success-container' }
        : { label: 'In progress', cls: 'bg-soft-blue text-on-soft-blue' };

  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-xl pb-24 lg:pb-gutter-xl max-w-7xl w-full mx-auto flex flex-col gap-gutter-lg">
      {/* Contextual Breadcrumb & Page Header */}
      <section className="flex flex-col gap-gutter-sm">
        <button
          type="button"
          onClick={() => onNavigate('academics')}
          className="inline-flex items-center gap-1.5 text-light-primary font-label text-label-lg hover:underline self-start"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            arrow_back
          </span>
          <span>Back to Academics</span>
        </button>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg text-navy-900">Task execution progress</h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              CS-503 Operating Systems • Group Submission Pipeline (Sample workflow)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              disabled={cancelled || progress >= 100}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2.5 rounded bg-light-surface border border-light-outline-variant text-navy-900 font-label text-label-lg hover:bg-soft-blue disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                {paused ? 'play_arrow' : 'pause'}
              </span>
              <span>{paused ? 'Resume run' : 'Pause run'}</span>
            </button>

            <button
              type="button"
              onClick={handleRerun}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-navy-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                refresh
              </span>
              <span>Re-run checks</span>
            </button>
          </div>
        </div>
      </section>

      {/* Overall Progress Summary Banner */}
      <article className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <h2 className="font-title text-title-lg text-navy-900">CPU Scheduling Simulator (Round Robin)</h2>
              <span className={`px-2.5 py-0.5 rounded-full font-label text-label-md ${statusBadge.cls}`}>
                {statusBadge.label}
              </span>
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
              {progress >= 100
                ? 'Step 3 complete • Ready for Step 4 peer review sign-off'
                : `Step 3 of 4 running • Elapsed 14m 22s • Estimated ${Math.max(1, Math.round((100 - progress) / 8))}m remaining`}
            </p>
          </div>

          <div className="flex items-center gap-gutter-xs shrink-0">
            <span className="font-headline text-headline-lg text-navy-900 tabular-nums">{progress}%</span>
            <span className="font-body text-body-sm text-light-on-surface-variant">complete</span>
          </div>
        </div>

        {/* Progress Track */}
        <div
          className="w-full h-3 rounded-full bg-light-surface-container-high overflow-hidden"
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Overall task completion"
        >
          <div
            className="h-full rounded-full bg-light-primary transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Quick Metrics Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-md pt-gutter-sm border-t border-light-outline-variant">
          <div className="flex flex-col">
            <span className="font-label text-label-md text-light-on-surface-variant">Completed steps</span>
            <span className="font-title text-title-md text-navy-900 tabular-nums">{completedCount} / 4</span>
          </div>
          <div className="flex flex-col">
            <span className="font-label text-label-md text-light-on-surface-variant">Unit tests</span>
            <span className="font-title text-title-md text-success tabular-nums">14 / 14 passed</span>
          </div>
          <div className="flex flex-col">
            <span className="font-label text-label-md text-light-on-surface-variant">Due date</span>
            <span className="font-title text-title-md text-navy-900 tabular-nums">Dec 11, 11:59 PM</span>
          </div>
          <div className="flex flex-col">
            <span className="font-label text-label-md text-light-on-surface-variant">Artifacts</span>
            <span className="font-title text-title-md text-navy-900 tabular-nums">3 files ready</span>
          </div>
        </div>
      </article>

      {/* Two-Column Detail Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Main Column: Step-by-Step Execution Timeline */}
        <div className="lg:col-span-8 flex flex-col gap-gutter-lg">
          <article className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-title text-title-lg text-navy-900">Execution stages</h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Sequential build, test, and submission checklist
                </p>
              </div>
            </header>

            <div className="flex flex-col gap-gutter-md">
              {/* Step 1: Completed */}
              <div className="p-gutter-md rounded bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
                  <div className="flex items-center gap-gutter-sm">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-success text-on-success shrink-0">
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        check
                      </span>
                    </span>
                    <span className="font-title text-title-sm text-navy-900">
                      1. Define Round Robin &amp; SJF test cases
                    </span>
                  </div>
                  <span className="self-start sm:self-center px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-md shrink-0">
                    Completed
                  </span>
                </div>
                <p className="font-body text-body-sm text-light-on-surface-variant pl-9">
                  Verified arrival times, burst durations, and quantum=2ms edge cases. Completed by Aarav Chatterjee at 10:15 AM.
                </p>
              </div>

              {/* Step 2: Completed */}
              <div className="p-gutter-md rounded bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
                  <div className="flex items-center gap-gutter-sm">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-success text-on-success shrink-0">
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        check
                      </span>
                    </span>
                    <span className="font-title text-title-sm text-navy-900">
                      2. Run unit tests &amp; memory profiler
                    </span>
                  </div>
                  <span className="self-start sm:self-center px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-md shrink-0 tabular-nums">
                    14/14 Passed
                  </span>
                </div>
                <p className="font-body text-body-sm text-light-on-surface-variant pl-9 text-balance">
                  Zero memory leaks detected across 500 simulated processes. Completed at 11:02 AM.
                </p>
              </div>

              {/* Step 3: Active */}
              <div
                className={`p-gutter-md rounded border flex flex-col gap-gutter-sm ${
                  progress >= 100
                    ? 'bg-light-surface-container-low border-light-outline-variant'
                    : 'bg-soft-blue border-light-primary'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
                  <div className="flex items-center gap-gutter-sm">
                    <span
                      className={`inline-flex items-center justify-center w-7 h-7 rounded-full shrink-0 ${
                        progress >= 100
                          ? 'bg-success text-on-success'
                          : 'bg-light-primary text-light-on-primary'
                      }`}
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        {progress >= 100 ? 'check' : 'sync'}
                      </span>
                    </span>
                    <span className="font-title text-title-sm text-navy-900">
                      3. Generate PDF report &amp; attach output logs
                    </span>
                  </div>
                  <span
                    className={`self-start sm:self-center px-2.5 py-0.5 rounded-full font-label text-label-md shrink-0 tabular-nums ${
                      progress >= 100
                        ? 'bg-success-container text-on-success-container'
                        : 'bg-light-primary text-light-on-primary'
                    }`}
                  >
                    {progress >= 100 ? 'Completed' : `Running • ${progress}%`}
                  </span>
                </div>
                <p className="font-body text-body-sm text-navy-900 pl-9">
                  Rendering Gantt chart comparisons and compiling stdout traces. Priya Sen is reviewing Section 3.
                </p>
                <div className="pl-9">
                  <div className="w-full h-2 rounded-full bg-light-surface overflow-hidden">
                    <div
                      className="h-full rounded-full bg-light-primary transition-all duration-300"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Step 4: Queued */}
              <div className="p-gutter-md rounded bg-light-surface border border-light-outline-variant flex flex-col gap-gutter-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
                  <div className="flex items-center gap-gutter-sm">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-light-surface-container-high text-light-on-surface-variant shrink-0">
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        schedule
                      </span>
                    </span>
                    <span className="font-title text-title-sm text-navy-900 text-balance">
                      4. Peer review &amp; submit to CS-503 portal
                    </span>
                  </div>
                  <span className="self-start sm:self-center px-2.5 py-0.5 rounded-full bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant font-label text-label-md shrink-0">
                    Queued
                  </span>
                </div>
                <p className="font-body text-body-sm text-light-on-surface-variant pl-9">
                  Waiting for Step 3 report generation to finish before final sign-off.
                </p>
              </div>
            </div>
          </article>
        </div>

        {/* Right Rail: Live Execution Log & Collaborators */}
        <div className="lg:col-span-4 flex flex-col gap-gutter-lg">
          {/* Execution Log */}
          <article className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-title text-title-md text-navy-900">Execution log</h2>
              <button
                type="button"
                onClick={handleCopyLog}
                className="text-light-primary font-label text-label-md hover:underline shrink-0"
              >
                {copied ? 'Copied!' : 'Copy log'}
              </button>
            </header>

            <div className="p-gutter-sm rounded bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-xs font-mono text-mono-sm text-navy-900 tabular-nums">
              {logs.map((entry, idx) => (
                <div key={`${entry.time}-${idx}`} className="flex items-start gap-gutter-sm">
                  <span
                    className={`shrink-0 ${
                      entry.highlight ? 'text-on-success-container' : 'text-light-on-surface-variant'
                    }`}
                  >
                    {entry.time}
                  </span>
                  <span>{entry.text}</span>
                </div>
              ))}
            </div>
          </article>

          {/* Collaborators & Task Controls */}
          <article className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <h2 className="font-title text-title-md text-navy-900">Team &amp; actions</h2>

            <div className="flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-sm min-w-0">
                  <Avatar
                    src={AVATARS.aarav}
                    name="Aarav Chatterjee"
                    initials="AC"
                    className="w-9 h-9 rounded-full object-cover border border-light-outline-variant shrink-0"
                  />
                  <div className="flex flex-col min-w-0">
                    <span className="font-title text-title-sm text-navy-900 truncate">Aarav Chatterjee</span>
                    <span className="font-body text-body-sm text-light-on-surface-variant truncate">
                      Owner • CSE 3rd Year
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-sm min-w-0">
                  <Avatar
                    src={AVATARS.priya}
                    name="Priya Sen"
                    initials="PS"
                    className="w-9 h-9 rounded-full object-cover border border-light-outline-variant shrink-0"
                  />
                  <div className="flex flex-col min-w-0">
                    <span className="font-title text-title-sm text-navy-900 truncate">Priya Sen</span>
                    <span className="font-body text-body-sm text-light-on-surface-variant truncate">
                      Editor • CSE 3rd Year
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <footer className="pt-gutter-sm border-t border-light-outline-variant flex items-center justify-between gap-gutter-sm">
              <button
                type="button"
                onClick={() => setCancelled(true)}
                className="text-danger font-label text-label-md hover:underline"
              >
                {cancelled ? 'Task cancelled' : 'Cancel task'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('messages')}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-soft-blue text-on-soft-blue hover:bg-light-primary hover:text-light-on-primary font-label text-label-md transition-colors duration-state-change"
              >
                Message team
              </button>
            </footer>
          </article>
        </div>
      </div>
    </main>
  );
}

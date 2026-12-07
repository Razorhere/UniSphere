import { useState } from 'react';
import { PageRoute } from '../data/campusData';

interface WorkflowStatesViewProps {
  onNavigate: (route: PageRoute) => void;
  onOpenUploadModal: () => void;
}

export function WorkflowStatesView({ onNavigate, onOpenUploadModal }: WorkflowStatesViewProps) {
  const [uploadRetryState, setUploadRetryState] = useState<'error' | 'retrying' | 'recovered'>('error');

  const handleRetry = () => {
    setUploadRetryState('retrying');
    setTimeout(() => setUploadRetryState('recovered'), 900);
  };

  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-xl pb-24 lg:pb-gutter-xl max-w-7xl w-full mx-auto flex flex-col gap-gutter-lg">
      <div className="flex flex-col gap-gutter-xs">
        <h1 className="font-headline text-headline-lg text-navy-900">Workflow States</h1>
        <p className="font-body text-body-md text-light-on-surface-variant">
          Empty, loading, error, and success states for core student and admin workflows
        </p>
      </div>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg items-stretch">
        {/* 1. Empty State */}
        <article className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md">
          <div className="flex items-center justify-between border-b border-light-outline-variant pb-gutter-sm">
            <h2 className="font-title text-title-md text-navy-900">Empty state — Resource Library</h2>
            <span className="px-2.5 py-0.5 rounded-full bg-soft-blue text-on-soft-blue font-label text-label-md">
              Empty
            </span>
          </div>
          <div className="py-gutter-lg flex flex-col items-center text-center gap-gutter-sm">
            <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-soft-blue text-light-primary">
              <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                folder_off
              </span>
            </span>
            <h3 className="font-title text-title-md text-navy-900">No resources match these filters</h3>
            <p className="font-body text-body-sm text-light-on-surface-variant max-w-sm">
              There are no notes or practice tests for 2nd Year • CS-409 yet. Try clearing your filters or upload a study note for peers.
            </p>
            <div className="flex items-center gap-gutter-sm pt-gutter-xs">
              <button
                type="button"
                onClick={() => onNavigate('resources')}
                className="px-gutter-md py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-navy-900 transition-colors"
              >
                Clear filters
              </button>
              <button
                type="button"
                onClick={onOpenUploadModal}
                className="px-gutter-md py-2 rounded bg-light-surface border border-light-outline-variant text-navy-900 font-label text-label-md hover:bg-soft-blue transition-colors"
              >
                Upload resource
              </button>
            </div>
          </div>
        </article>

        {/* 2. Loading State */}
        <article className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md">
          <div className="flex items-center justify-between border-b border-light-outline-variant pb-gutter-sm">
            <h2 className="font-title text-title-md text-navy-900">Loading state — Unisphere AI</h2>
            <span className="px-2.5 py-0.5 rounded-full bg-soft-blue text-on-soft-blue font-label text-label-md">
              Loading
            </span>
          </div>
          <div className="flex flex-col gap-gutter-md py-gutter-sm">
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
            <div className="flex items-center justify-between gap-2">
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Checking authorized campus documents and course notes...
              </span>
              <button
                type="button"
                onClick={() => onNavigate('ai')}
                className="text-light-primary font-label text-label-md hover:underline shrink-0"
              >
                Open AI →
              </button>
            </div>
          </div>
        </article>

        {/* 3. Error State */}
        <article className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md">
          <div className="flex items-center justify-between border-b border-light-outline-variant pb-gutter-sm">
            <h2 className="font-title text-title-md text-navy-900">Error state — File upload failed</h2>
            <span
              className={`px-2.5 py-0.5 rounded-full font-label text-label-md ${
                uploadRetryState === 'recovered'
                  ? 'bg-success-container text-on-success-container'
                  : 'bg-danger-container text-on-danger-container'
              }`}
            >
              {uploadRetryState === 'recovered' ? 'Recovered' : uploadRetryState === 'retrying' ? 'Retrying...' : 'Error'}
            </span>
          </div>

          {uploadRetryState === 'recovered' ? (
            <div className="p-gutter-md rounded bg-success-container border border-light-outline-variant flex items-start gap-gutter-sm">
              <span className="material-symbols-outlined text-title-lg text-on-success-container shrink-0" aria-hidden="true">
                check_circle
              </span>
              <div className="flex flex-col gap-1">
                <h3 className="font-title text-title-sm text-on-success-container">CS-501_Notes.pdf uploaded</h3>
                <p className="font-body text-body-sm text-on-success-container">
                  Retry succeeded and queued the PDF for campus moderation review.
                </p>
              </div>
            </div>
          ) : (
            <div className="p-gutter-md rounded bg-danger-container border border-light-outline-variant flex items-start gap-gutter-sm">
              <span className="material-symbols-outlined text-title-lg text-on-danger-container shrink-0" aria-hidden="true">
                error
              </span>
              <div className="flex flex-col gap-1">
                <h3 className="font-title text-title-sm text-on-danger-container">Could not upload CS-501_Notes.pdf</h3>
                <p className="font-body text-body-sm text-on-danger-container">
                  The file exceeds the 15 MB limit or the connection timed out. Compress the PDF and try again.
                </p>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-gutter-sm">
            <button
              type="button"
              onClick={() => setUploadRetryState('error')}
              className="px-gutter-md py-2 rounded bg-light-surface border border-light-outline-variant text-navy-900 font-label text-label-md hover:bg-soft-blue"
            >
              {uploadRetryState === 'recovered' ? 'Reset state' : 'Cancel'}
            </button>
            {uploadRetryState !== 'recovered' && (
              <button
                type="button"
                disabled={uploadRetryState === 'retrying'}
                onClick={handleRetry}
                className="px-gutter-md py-2 rounded bg-danger text-on-danger font-label text-label-md hover:opacity-90 disabled:opacity-60"
              >
                {uploadRetryState === 'retrying' ? 'Retrying...' : 'Retry upload'}
              </button>
            )}
          </div>
        </article>

        {/* 4. Success State */}
        <article className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md">
          <div className="flex items-center justify-between border-b border-light-outline-variant pb-gutter-sm">
            <h2 className="font-title text-title-md text-navy-900">Success state — Published to 3rd Year</h2>
            <span className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-md">
              Success
            </span>
          </div>
          <div className="p-gutter-md rounded bg-success-container border border-light-outline-variant flex items-start gap-gutter-sm">
            <span className="material-symbols-outlined text-title-lg text-on-success-container shrink-0" aria-hidden="true">
              check_circle
            </span>
            <div className="flex flex-col gap-1">
              <h3 className="font-title text-title-sm text-on-success-container">
                Practice test published for 3rd Year CSE
              </h3>
              <p className="font-body text-body-sm text-on-success-container">
                &#34;CS-501 DBMS Mid-Sem Mock Test&#34; is now visible in Resource Library for 3rd Year students.
              </p>
            </div>
          </div>
          <div className="flex items-center justify-end gap-gutter-sm">
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="px-gutter-md py-2 rounded bg-light-surface border border-light-outline-variant text-navy-900 font-label text-label-md hover:bg-soft-blue"
            >
              Add another
            </button>
            <button
              type="button"
              onClick={() => onNavigate('resources')}
              className="px-gutter-md py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-navy-900"
            >
              View in library
            </button>
          </div>
        </article>
      </section>
    </main>
  );
}

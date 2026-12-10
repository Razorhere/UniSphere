import { useEffect, useState } from 'react';
import { ResourceItem } from '../data/campusData';
import {
  attachmentToBlobUrl,
  formatFileSize,
  getResourceAttachment,
  isInlinePreviewableMime,
  ResourceAttachmentPayload,
  triggerAttachmentDownload,
} from '../lib/campusFirestore';

interface ResourcesViewProps {
  institutionId: string;
  resources: ResourceItem[];
  currentUid: string;
  isAdmin: boolean;
  onOpenUploadModal: () => void;
  onEditResource: (res: ResourceItem) => void;
  onDeleteResource: (id: string) => void;
}

const RESOURCE_TYPES = [
  'All types',
  'PYQs',
  'Notes',
  'Practice Tests',
  'Lab Manuals',
  'Project References',
] as const;

const SAMPLE_MOCK_QUESTIONS = [
  {
    q: 'Which normal form eliminates transitive functional dependencies of non-prime attributes on a candidate key?',
    options: ['1NF', '2NF', '3NF', 'BCNF'],
    correct: 2,
  },
  {
    q: 'In a B+ tree of order p, where are actual data record pointers stored?',
    options: ['Internal nodes only', 'Root node only', 'Leaf nodes only', 'Every node'],
    correct: 2,
  },
];

export function ResourcesView({
  institutionId,
  resources,
  currentUid,
  isAdmin,
  onOpenUploadModal,
  onEditResource,
  onDeleteResource,
}: ResourcesViewProps) {
  const [search, setSearch] = useState('');
  const [yearFilter, setYearFilter] = useState('All Years');
  const [typeFilter, setTypeFilter] = useState<(typeof RESOURCE_TYPES)[number]>('All types');
  const [selectedResource, setSelectedResource] = useState<ResourceItem | null>(null);
  const [mockAnswers, setMockAnswers] = useState<Record<number, number>>({});

  // Attachment loading & safe Blob preview state
  const [loadedAttachment, setLoadedAttachment] = useState<ResourceAttachmentPayload | null>(null);
  const [loadingAttachment, setLoadingAttachment] = useState(false);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const [showInlinePreview, setShowInlinePreview] = useState(false);
  const [previewBlobUrl, setPreviewBlobUrl] = useState<string | null>(null);

  useEffect(() => {
    setLoadedAttachment(null);
    setAttachmentError(null);
    setShowInlinePreview(false);
    setLoadingAttachment(false);
  }, [selectedResource?.id]);

  useEffect(() => {
    if (!showInlinePreview || !loadedAttachment || !isInlinePreviewableMime(loadedAttachment.mimeType)) {
      setPreviewBlobUrl(null);
      return;
    }
    const url = attachmentToBlobUrl(loadedAttachment);
    setPreviewBlobUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [showInlinePreview, loadedAttachment]);

  const fetchAttachmentIfNeeded = async (
    res: ResourceItem
  ): Promise<ResourceAttachmentPayload | null> => {
    if (loadedAttachment) return loadedAttachment;
    setLoadingAttachment(true);
    setAttachmentError(null);
    try {
      const payload = await getResourceAttachment(institutionId, res.id);
      if (!payload) {
        setAttachmentError('Attached file could not be found.');
        return null;
      }
      setLoadedAttachment(payload);
      return payload;
    } catch (err: unknown) {
      setAttachmentError(err instanceof Error ? err.message : 'Unable to load attachment.');
      return null;
    } finally {
      setLoadingAttachment(false);
    }
  };

  const handleDownloadAttachment = async (res: ResourceItem) => {
    const payload = await fetchAttachmentIfNeeded(res);
    if (payload) {
      triggerAttachmentDownload(payload);
    }
  };

  const handleTogglePreview = async (res: ResourceItem) => {
    if (showInlinePreview) {
      setShowInlinePreview(false);
      return;
    }
    const payload = await fetchAttachmentIfNeeded(res);
    if (payload && isInlinePreviewableMime(payload.mimeType)) {
      setShowInlinePreview(true);
    }
  };

  const canManageResource = (res: ResourceItem) =>
    isAdmin || (res.uploaderUid === currentUid && res.status === 'pending');

  const filtered = resources.filter((r) => {
    const q = search.trim().toLowerCase();
    if (q) {
      const match =
        r.title.toLowerCase().includes(q) ||
        r.courseCode.toLowerCase().includes(q) ||
        r.meta.toLowerCase().includes(q) ||
        (r.attachmentName?.toLowerCase().includes(q) ?? false);
      if (!match) return false;
    }
    if (yearFilter !== 'All Years' && r.year !== yearFilter) return false;
    if (typeFilter !== 'All types' && r.type !== typeFilter) return false;
    return true;
  });

  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-xl pb-24 lg:pb-gutter-xl max-w-7xl w-full mx-auto flex flex-col gap-gutter-lg">
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg text-navy-900">Resource Library</h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Previous-year questions, PDF notes, lab manuals, and project references
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenUploadModal}
          className="inline-flex items-center gap-1.5 px-gutter-md py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-navy-900 font-label text-label-lg shrink-0 transition-colors cursor-pointer"
        >
          <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
            upload_file
          </span>
          <span>Upload resource</span>
        </button>
      </section>

      {/* Search & Category Filters */}
      <section className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-md shadow-sm flex flex-col gap-gutter-md">
        <div className="flex flex-col sm:flex-row gap-gutter-sm">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by subject, topic, file name, or course code (e.g. CS-501, DBMS)..."
            className="flex-1 px-gutter-md py-2.5 rounded bg-light-surface-container-low border border-light-outline-variant text-body-md text-light-on-surface placeholder:text-light-muted focus:bg-light-surface focus:border-light-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
          />
          <select
            aria-label="Filter by academic year"
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            className="sm:w-44 px-3 py-2.5 rounded bg-light-surface-container-low border border-light-outline-variant text-body-md text-light-on-surface focus:bg-light-surface focus:border-light-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
          >
            <option value="All Years">All Years</option>
            <option value="1st Year">1st Year</option>
            <option value="2nd Year">2nd Year</option>
            <option value="3rd Year">3rd Year</option>
            <option value="4th Year">4th Year</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          {RESOURCE_TYPES.map((t) => {
            const active = typeFilter === t;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`px-3 py-1 rounded-full font-label text-label-md transition-colors cursor-pointer ${
                  active
                    ? 'bg-light-primary text-light-on-primary'
                    : t === 'PYQs'
                      ? 'bg-soft-blue text-on-soft-blue hover:opacity-85'
                      : 'bg-light-surface-container-low border border-light-outline-variant text-navy-900 hover:bg-soft-blue'
                }`}
              >
                {t}
              </button>
            );
          })}
        </div>
      </section>

      {/* Compact Resource List */}
      <article className="bg-light-surface border border-light-outline-variant rounded-md shadow-sm divide-y divide-light-outline-variant">
        {filtered.length === 0 ? (
          <div className="p-gutter-xl py-gutter-xl flex flex-col items-center text-center gap-gutter-sm">
            <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-soft-blue text-light-primary">
              <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                folder_off
              </span>
            </span>
            <h2 className="font-title text-title-md text-navy-900">No resources match these filters</h2>
            <p className="font-body text-body-sm text-light-on-surface-variant max-w-sm">
              There are no matching notes or practice tests for {yearFilter} • {typeFilter}. Try clearing your filters or upload a study file for peers.
            </p>
            <div className="flex items-center gap-gutter-sm pt-gutter-xs">
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setYearFilter('All Years');
                  setTypeFilter('All types');
                }}
                className="px-gutter-md py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-navy-900 transition-colors cursor-pointer"
              >
                Clear filters
              </button>
              <button
                type="button"
                onClick={onOpenUploadModal}
                className="px-gutter-md py-2 rounded bg-light-surface border border-light-outline-variant text-navy-900 font-label text-label-md hover:bg-soft-blue transition-colors cursor-pointer"
              >
                Upload resource
              </button>
            </div>
          </div>
        ) : (
          filtered.map((item) => (
            <div
              key={item.id}
              className="w-full p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md hover:bg-light-surface-container-low transition-colors"
            >
              <button
                type="button"
                onClick={() => {
                  setMockAnswers({});
                  setSelectedResource(item);
                }}
                className="flex items-start gap-gutter-sm text-left flex-1 min-w-0 cursor-pointer"
              >
                <span className="material-symbols-outlined text-headline-md text-light-primary shrink-0" aria-hidden="true">
                  {item.icon}
                </span>
                <div className="flex flex-col gap-gutter-xs min-w-0">
                  <h2 className="font-title text-title-md text-navy-900">{item.title}</h2>
                  <span className="font-body text-body-sm text-light-on-surface-variant">{item.meta}</span>
                  {item.hasAttachment && item.attachmentName && (
                    <span className="inline-flex items-center gap-1 font-label text-label-sm text-light-primary">
                      <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                        {item.attachmentMime === 'application/pdf' ? 'picture_as_pdf' : 'attach_file'}
                      </span>
                      <span className="truncate max-w-xs">{item.attachmentName}</span>
                      {item.attachmentSize ? <span>({formatFileSize(item.attachmentSize)})</span> : null}
                    </span>
                  )}
                </div>
              </button>
              <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
                <span
                  className={`px-2.5 py-0.5 rounded-full font-label text-label-md ${
                    item.type === 'Practice Tests'
                      ? 'bg-warning-container text-on-warning-container'
                      : 'bg-soft-blue text-on-soft-blue'
                  }`}
                >
                  {item.badgeType}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full font-label text-label-md ${
                    item.statusVariant === 'navy'
                      ? 'bg-navy-900 text-on-navy-900'
                      : item.statusVariant === 'success'
                        ? 'bg-success-container text-on-success-container'
                        : 'bg-warning-container text-on-warning-container'
                  }`}
                >
                  {item.statusLabel}
                </span>
                {canManageResource(item) && (
                  <>
                    <button
                      type="button"
                      onClick={() => onEditResource(item)}
                      className="px-2.5 py-1 rounded border border-light-outline-variant text-navy-900 hover:bg-soft-blue font-label text-label-sm cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteResource(item.id)}
                      className="px-2.5 py-1 rounded border border-light-outline-variant text-danger hover:bg-danger-container font-label text-label-sm cursor-pointer"
                    >
                      Delete
                    </button>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </article>

      {/* Resource Preview / File Viewer / Interactive Mock Test Modal */}
      {selectedResource && (
        <div
          className="fixed inset-0 z-50 bg-navy-900/50 flex items-center justify-center p-4"
          onClick={() => setSelectedResource(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-light-surface border border-light-outline-variant rounded-md shadow-xl p-gutter-lg flex flex-col gap-gutter-md max-h-[88vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-col gap-1">
                <span className="font-mono text-mono-sm text-light-primary">{selectedResource.courseCode}</span>
                <h2 className="font-title text-title-lg text-navy-900">{selectedResource.title}</h2>
                <span className="font-body text-body-sm text-light-on-surface-variant">{selectedResource.meta}</span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedResource(null)}
                className="text-light-on-surface-variant hover:text-navy-900 cursor-pointer"
                aria-label="Close preview"
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <p className="font-body text-body-md text-light-on-surface">{selectedResource.summary}</p>

            {selectedResource.hasAttachment && selectedResource.attachmentName && (
              <div className="p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="inline-flex items-center justify-center w-10 h-10 rounded bg-soft-blue text-light-primary shrink-0">
                      <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                        {selectedResource.attachmentMime === 'application/pdf' ? 'picture_as_pdf' : 'attach_file'}
                      </span>
                    </span>
                    <div className="flex flex-col min-w-0">
                      <span className="font-title text-title-sm text-navy-900 truncate">
                        {selectedResource.attachmentName}
                      </span>
                      <span className="font-body text-body-sm text-light-on-surface-variant">
                        {formatFileSize(selectedResource.attachmentSize)}
                        {selectedResource.attachmentMime === 'application/pdf' ? ' • PDF Document' : ''}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {isInlinePreviewableMime(selectedResource.attachmentMime) && (
                      <button
                        type="button"
                        disabled={loadingAttachment}
                        onClick={() => void handleTogglePreview(selectedResource)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-light-surface border border-light-outline-variant text-navy-900 hover:bg-soft-blue font-label text-label-md disabled:opacity-60 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                          {showInlinePreview ? 'visibility_off' : 'visibility'}
                        </span>
                        <span>{showInlinePreview ? 'Hide preview' : 'Preview'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={loadingAttachment}
                      onClick={() => void handleDownloadAttachment(selectedResource)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-light-primary text-light-on-primary hover:bg-navy-900 font-label text-label-md disabled:opacity-60 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                        download
                      </span>
                      <span>{loadingAttachment ? 'Loading...' : 'Download'}</span>
                    </button>
                  </div>
                </div>

                {attachmentError && (
                  <p className="font-body text-body-sm text-danger">{attachmentError}</p>
                )}

                {showInlinePreview && previewBlobUrl && loadedAttachment && (
                  <div className="pt-2 border-t border-light-outline-variant">
                    {loadedAttachment.mimeType === 'application/pdf' ? (
                      <iframe
                        src={previewBlobUrl}
                        title={loadedAttachment.fileName}
                        className="w-full h-[420px] rounded border border-light-outline-variant bg-white"
                      />
                    ) : (
                      <img
                        src={previewBlobUrl}
                        alt={loadedAttachment.fileName}
                        className="max-h-[420px] w-auto mx-auto rounded border border-light-outline-variant object-contain"
                      />
                    )}
                  </div>
                )}
              </div>
            )}

            {selectedResource.type === 'Practice Tests' && (
              <div className="flex flex-col gap-gutter-md pt-2 border-t border-light-outline-variant">
                <span className="font-title text-title-sm text-navy-900">Sample Questions Preview</span>
                {SAMPLE_MOCK_QUESTIONS.map((qItem, qIdx) => (
                  <div
                    key={qItem.q}
                    className="p-gutter-md rounded bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-2"
                  >
                    <p className="font-title text-title-sm text-navy-900">
                      {qIdx + 1}. {qItem.q}
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {qItem.options.map((opt, optIdx) => {
                        const chosen = mockAnswers[qIdx] === optIdx;
                        const isRight = optIdx === qItem.correct;
                        const answered = mockAnswers[qIdx] !== undefined;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setMockAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))}
                            className={`px-3 py-2 rounded border text-left font-body text-body-sm transition-colors cursor-pointer ${
                              answered && isRight
                                ? 'bg-success-container border-success text-on-success-container'
                                : answered && chosen && !isRight
                                  ? 'bg-danger-container border-danger text-on-danger-container'
                                  : 'bg-light-surface border-light-outline-variant hover:bg-soft-blue text-navy-900'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-light-outline-variant">
              {canManageResource(selectedResource) && (
                <button
                  type="button"
                  onClick={() => {
                    const target = selectedResource;
                    setSelectedResource(null);
                    onEditResource(target);
                  }}
                  className="px-4 py-2 rounded border border-light-outline-variant text-navy-900 font-label text-label-md hover:bg-soft-blue cursor-pointer"
                >
                  Edit resource
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedResource(null)}
                className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

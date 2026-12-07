import { useState } from 'react';
import { OpportunityItem } from '../data/campusData';

interface OpportunitiesViewProps {
  opportunities: OpportunityItem[];
  currentUid: string;
  isAdmin: boolean;
  onToggleSave: (id: string) => void;
  onSaveOpportunity: (
    input: Omit<OpportunityItem, 'id' | 'saved' | 'authorUid' | 'authorName'>,
    existingId?: string
  ) => Promise<void>;
  onDeleteOpportunity: (id: string) => Promise<void>;
}

const CATEGORIES = ['All', 'Internship', 'Hackathon', 'Workshop', 'Project'] as const;

export function OpportunitiesView({
  opportunities,
  currentUid,
  isAdmin,
  onToggleSave,
  onSaveOpportunity,
  onDeleteOpportunity,
}: OpportunitiesViewProps) {
  const [activeCategory, setActiveCategory] = useState<(typeof CATEGORIES)[number]>('All');
  const [selectedOpp, setSelectedOpp] = useState<OpportunityItem | null>(null);
  const [appliedIds, setAppliedIds] = useState<Record<string, boolean>>({});

  // Create / Edit modal state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [category, setCategory] = useState<OpportunityItem['category']>('Hackathon');
  const [closesLabel, setClosesLabel] = useState('Closes Dec 22');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [organizer, setOrganizer] = useState('');
  const [location, setLocation] = useState('Durgapur • Campus');
  const [requirementsText, setRequirementsText] = useState('Open to all B.Tech students');

  const visible = opportunities.filter((o) =>
    activeCategory === 'All' ? true : o.category === activeCategory
  );

  const canManage = (opp: OpportunityItem) => isAdmin || opp.authorUid === currentUid;

  const openCreate = () => {
    setEditingId(undefined);
    setCategory('Hackathon');
    setClosesLabel('Closes Dec 22');
    setTitle('');
    setDescription('');
    setOrganizer('');
    setLocation('Durgapur • Campus');
    setRequirementsText('Open to all students');
    setEditorOpen(true);
  };

  const openEdit = (opp: OpportunityItem) => {
    setEditingId(opp.id);
    setCategory(opp.category);
    setClosesLabel(opp.closesLabel);
    setTitle(opp.title);
    setDescription(opp.description);
    setOrganizer(opp.organizer);
    setLocation(opp.location);
    setRequirementsText(opp.requirements.join('\n'));
    setEditorOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;
    const reqs = requirementsText
      .split(/\n|,/)
      .map((r) => r.trim())
      .filter(Boolean);
    await onSaveOpportunity(
      {
        category,
        closesLabel: closesLabel.trim() || 'Rolling',
        title: title.trim(),
        description: description.trim(),
        organizer: organizer.trim() || 'Campus Community',
        location: location.trim() || 'Campus',
        requirements: reqs.length > 0 ? reqs : ['Open to campus members'],
      },
      editingId
    );
    setEditorOpen(false);
  };

  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-xl pb-24 lg:pb-gutter-xl max-w-7xl w-full mx-auto flex flex-col gap-gutter-lg">
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg text-navy-900">Opportunities</h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Internships, hackathons, workshops, and collaborative campus projects
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-gutter-md py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-navy-900 font-label text-label-lg shrink-0 transition-colors"
        >
          <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
            add
          </span>
          <span>Post opportunity</span>
        </button>
      </section>

      <div className="flex flex-wrap gap-gutter-sm">
        {CATEGORIES.map((cat) => {
          const active = activeCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`px-3 py-1 rounded-full font-label text-label-md transition-colors ${
                active
                  ? 'bg-light-primary text-light-on-primary'
                  : cat === 'Internship'
                    ? 'bg-soft-blue text-on-soft-blue hover:opacity-85'
                    : 'bg-light-surface border border-light-outline-variant text-navy-900 hover:bg-soft-blue'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch">
        {visible.length === 0 ? (
          <div className="md:col-span-2 bg-light-surface border border-light-outline-variant rounded-md p-gutter-xl text-center">
            <p className="font-body text-body-sm text-light-on-surface-variant">
              No opportunities in this category yet. Click &ldquo;Post opportunity&rdquo; to share one.
            </p>
          </div>
        ) : (
          visible.map((opp) => (
            <article
              key={opp.id}
              className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md h-full"
            >
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-label text-label-md ${
                      opp.category === 'Internship'
                        ? 'bg-light-tertiary-container text-light-on-tertiary-container'
                        : 'bg-soft-blue text-on-soft-blue'
                    }`}
                  >
                    {opp.category}
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                    {opp.closesLabel}
                  </span>
                </div>
                <h2 className="font-title text-title-lg text-navy-900">{opp.title}</h2>
                <p className="font-body text-body-md text-light-on-surface-variant">{opp.description}</p>
              </div>
              <footer className="pt-gutter-sm border-t border-light-outline-variant flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onToggleSave(opp.id)}
                  className={`inline-flex items-center gap-1 font-label text-label-md ${
                    opp.saved ? 'text-light-primary' : 'text-light-on-surface-variant hover:text-navy-900'
                  }`}
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    {opp.saved ? 'bookmark' : 'bookmark_border'}
                  </span>
                  <span>{opp.saved ? 'Saved' : 'Save'}</span>
                </button>
                <div className="flex items-center gap-2">
                  {canManage(opp) && (
                    <>
                      <button
                        type="button"
                        onClick={() => openEdit(opp)}
                        className="px-2.5 py-1.5 rounded border border-light-outline-variant text-navy-900 hover:bg-soft-blue font-label text-label-md"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDeleteOpportunity(opp.id)}
                        className="px-2.5 py-1.5 rounded border border-light-outline-variant text-danger hover:bg-danger-container font-label text-label-md"
                      >
                        Delete
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedOpp(opp)}
                    className="px-3 py-1.5 rounded bg-light-primary text-light-on-primary hover:bg-navy-900 font-label text-label-md transition-colors"
                  >
                    View details
                  </button>
                </div>
              </footer>
            </article>
          ))
        )}
      </section>

      {/* Opportunity Details Modal */}
      {selectedOpp && (
        <div
          className="fixed inset-0 z-50 bg-navy-900/50 flex items-center justify-center p-4"
          onClick={() => setSelectedOpp(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-light-surface border border-light-outline-variant rounded-md shadow-xl p-gutter-lg flex flex-col gap-gutter-md"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-1">
                <span className="font-label text-label-md text-light-primary">
                  {selectedOpp.category} • {selectedOpp.closesLabel}
                </span>
                <h2 className="font-title text-title-lg text-navy-900">{selectedOpp.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOpp(null)}
                className="text-light-on-surface-variant hover:text-navy-900"
                aria-label="Close"
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <p className="font-body text-body-md text-light-on-surface">{selectedOpp.description}</p>
            <div className="p-3 rounded bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-1">
              <span className="font-title text-title-sm text-navy-900">{selectedOpp.organizer}</span>
              <span className="font-body text-body-sm text-light-on-surface-variant">{selectedOpp.location}</span>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="font-title text-title-sm text-navy-900">Eligibility &amp; checklist</span>
              <ul className="list-disc pl-5 flex flex-col gap-1 font-body text-body-sm text-light-on-surface-variant">
                {selectedOpp.requirements.map((req) => (
                  <li key={req}>{req}</li>
                ))}
              </ul>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-light-outline-variant">
              <button
                type="button"
                onClick={() => setSelectedOpp(null)}
                className="px-4 py-2 rounded border border-light-outline-variant text-navy-900 font-label text-label-md"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => setAppliedIds((prev) => ({ ...prev, [selectedOpp.id]: true }))}
                className={`px-4 py-2 rounded font-label text-label-md ${
                  appliedIds[selectedOpp.id]
                    ? 'bg-success-container text-on-success-container'
                    : 'bg-light-primary text-light-on-primary hover:bg-navy-900'
                }`}
              >
                {appliedIds[selectedOpp.id] ? 'Interest submitted' : 'Express interest'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Post / Edit Opportunity Modal */}
      {editorOpen && (
        <div
          className="fixed inset-0 z-50 bg-navy-900/50 flex items-center justify-center p-4"
          onClick={() => setEditorOpen(false)}
        >
          <form
            onSubmit={(e) => void handleSave(e)}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-light-surface border border-light-outline-variant rounded-md shadow-xl p-gutter-lg flex flex-col gap-gutter-md max-h-[88vh] overflow-y-auto"
          >
            <h2 className="font-title text-title-lg text-navy-900">
              {editingId ? 'Edit opportunity' : 'Post campus opportunity'}
            </h2>
            <div className="grid grid-cols-2 gap-gutter-sm">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-navy-900">Category</span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as OpportunityItem['category'])}
                  className="px-3 py-2 rounded bg-light-surface-container-low border border-light-outline-variant text-body-sm"
                >
                  <option value="Hackathon">Hackathon</option>
                  <option value="Internship">Internship</option>
                  <option value="Workshop">Workshop</option>
                  <option value="Project">Project</option>
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-navy-900">Deadline label</span>
                <input
                  type="text"
                  required
                  value={closesLabel}
                  onChange={(e) => setClosesLabel(e.target.value)}
                  placeholder="Closes Dec 22"
                  className="px-3 py-2 rounded bg-light-surface-container-low border border-light-outline-variant text-body-sm"
                />
              </label>
            </div>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy-900">Title</span>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Summer Backend Engineering Internship"
                className="px-3 py-2 rounded bg-light-surface-container-low border border-light-outline-variant text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy-900">Description</span>
              <textarea
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Role overview, prizes, or project scope..."
                className="px-3 py-2 rounded bg-light-surface-container-low border border-light-outline-variant text-body-md"
              />
            </label>
            <div className="grid grid-cols-2 gap-gutter-sm">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-navy-900">Organizer</span>
                <input
                  type="text"
                  required
                  value={organizer}
                  onChange={(e) => setOrganizer(e.target.value)}
                  placeholder="Placement Cell / Club"
                  className="px-3 py-2 rounded bg-light-surface-container-low border border-light-outline-variant text-body-sm"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-navy-900">Location</span>
                <input
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Remote / Durgapur"
                  className="px-3 py-2 rounded bg-light-surface-container-low border border-light-outline-variant text-body-sm"
                />
              </label>
            </div>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy-900">Requirements (one per line)</span>
              <textarea
                rows={2}
                value={requirementsText}
                onChange={(e) => setRequirementsText(e.target.value)}
                className="px-3 py-2 rounded bg-light-surface-container-low border border-light-outline-variant text-body-sm"
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="px-4 py-2 rounded border border-light-outline-variant text-navy-900 font-label text-label-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md"
              >
                {editingId ? 'Save changes' : 'Publish opportunity'}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}

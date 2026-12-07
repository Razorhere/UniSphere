import { useState } from 'react';
import { ChecklistTask, PageRoute, SubjectItem } from '../data/campusData';

interface AcademicsViewProps {
  subjects: SubjectItem[];
  tasks: ChecklistTask[];
  isAdmin: boolean;
  onToggleTask: (taskId: string) => void;
  onAddTask: (label: string) => void;
  onEditTask: (taskId: string, label: string) => void;
  onDeleteTask: (taskId: string) => void;
  onSaveSubject: (input: Omit<SubjectItem, 'id'>, existingId?: string) => Promise<void>;
  onDeleteSubject: (id: string) => Promise<void>;
  onNavigate: (route: PageRoute) => void;
}

export function AcademicsView({
  subjects,
  tasks,
  isAdmin,
  onToggleTask,
  onAddTask,
  onEditTask,
  onDeleteTask,
  onSaveSubject,
  onDeleteSubject,
  onNavigate,
}: AcademicsViewProps) {
  const [selectedSemester, setSelectedSemester] = useState('All Semesters');
  const [newTaskLabel, setNewTaskLabel] = useState('');
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editingTaskDraft, setEditingTaskDraft] = useState('');

  // Admin course form
  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [editingSubjectId, setEditingSubjectId] = useState<string | undefined>(undefined);
  const [code, setCode] = useState('CS-502');
  const [name, setName] = useState('');
  const [instructor, setInstructor] = useState('');
  const [credits, setCredits] = useState(4);
  const [semester, setSemester] = useState('Semester 5 (Current)');
  const [targetRoute, setTargetRoute] = useState<PageRoute>('resources');

  const visibleSubjects =
    selectedSemester === 'All Semesters'
      ? subjects
      : subjects.filter((s) => s.semester === selectedSemester);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTaskLabel.trim();
    if (!trimmed) return;
    onAddTask(trimmed);
    setNewTaskLabel('');
  };

  const openNewCourse = () => {
    setEditingSubjectId(undefined);
    setCode('CS-502');
    setName('');
    setInstructor('');
    setCredits(4);
    setSemester('Semester 5 (Current)');
    setTargetRoute('resources');
    setCourseModalOpen(true);
  };

  const openEditCourse = (s: SubjectItem) => {
    setEditingSubjectId(s.id);
    setCode(s.code);
    setName(s.name);
    setInstructor(s.instructor);
    setCredits(s.credits);
    setSemester(s.semester);
    setTargetRoute(s.targetRoute);
    setCourseModalOpen(true);
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) return;
    await onSaveSubject(
      {
        code: code.trim(),
        name: name.trim(),
        instructor: instructor.trim() || 'Faculty',
        credits: Number(credits) || 3,
        semester,
        actionLabel: 'View notes & PYQs →',
        targetRoute,
      },
      editingSubjectId
    );
    setCourseModalOpen(false);
  };

  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-xl pb-24 lg:pb-gutter-xl max-w-7xl w-full mx-auto flex flex-col gap-gutter-lg">
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg text-navy-900">Academics</h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Courses, instructors, and your personal study checklist
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-gutter-sm">
          {isAdmin && (
            <button
              type="button"
              onClick={openNewCourse}
              className="inline-flex items-center gap-1.5 px-gutter-md py-2 rounded bg-light-primary text-light-on-primary hover:bg-navy-900 font-label text-label-md transition-colors"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                add
              </span>
              <span>Add course</span>
            </button>
          )}
          <select
            aria-label="Select semester"
            value={selectedSemester}
            onChange={(e) => setSelectedSemester(e.target.value)}
            className="px-gutter-md py-2 rounded bg-light-surface border border-light-outline-variant font-label text-label-lg text-navy-900 focus:border-light-primary focus:outline-none"
          >
            <option value="All Semesters">All Semesters</option>
            <option value="Semester 5 (Current)">Semester 5 (Current)</option>
            <option value="Semester 4">Semester 4</option>
            <option value="Semester 3">Semester 3</option>
          </select>
        </div>
      </section>

      {/* Subjects Grid */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
        {visibleSubjects.length === 0 ? (
          <div className="md:col-span-3 bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg text-center">
            <p className="font-body text-body-sm text-light-on-surface-variant">
              No subjects found for {selectedSemester}.
            </p>
          </div>
        ) : (
          visibleSubjects.map((subject) => (
            <article
              key={subject.id}
              className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-sm h-full"
            >
              <div className="flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-mono-sm text-light-primary">{subject.code}</span>
                  {isAdmin && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditCourse(subject)}
                        className="px-2 py-0.5 rounded border border-light-outline-variant text-navy-900 hover:bg-soft-blue font-label text-label-sm"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDeleteSubject(subject.id)}
                        className="px-2 py-0.5 rounded border border-light-outline-variant text-danger hover:bg-danger-container font-label text-label-sm"
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
                <h2 className="font-title text-title-md text-navy-900">{subject.name}</h2>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  {subject.instructor} • {subject.credits} Credits
                </span>
              </div>
              <button
                type="button"
                onClick={() => onNavigate(subject.targetRoute)}
                className="text-left text-light-primary font-label text-label-md hover:underline"
              >
                {subject.actionLabel}
              </button>
            </article>
          ))
        )}
      </section>

      {/* Personal Task List */}
      <article className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
          <h2 className="font-title text-title-lg text-navy-900">Personal task checklist</h2>
          <form onSubmit={handleAdd} className="flex items-center gap-2">
            <input
              type="text"
              value={newTaskLabel}
              onChange={(e) => setNewTaskLabel(e.target.value)}
              placeholder="Add personal study task..."
              className="px-3 py-1.5 rounded bg-light-surface-container-low border border-light-outline-variant text-body-sm text-light-on-surface placeholder:text-light-muted focus:bg-light-surface focus:border-light-primary focus:outline-none"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-navy-900 transition-colors shrink-0"
            >
              Add task
            </button>
          </form>
        </div>

        <div className="flex flex-col divide-y divide-light-outline-variant">
          {tasks.length === 0 ? (
            <p className="font-body text-body-sm text-light-on-surface-variant py-2">
              No personal study tasks yet. Add your first task above.
            </p>
          ) : (
            tasks.map((task) => (
              <div
                key={task.id}
                className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm"
              >
                {editingTaskId === task.id ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (editingTaskDraft.trim()) {
                        onEditTask(task.id, editingTaskDraft.trim());
                      }
                      setEditingTaskId(null);
                    }}
                    className="flex items-center gap-2 flex-1"
                  >
                    <input
                      type="text"
                      value={editingTaskDraft}
                      onChange={(e) => setEditingTaskDraft(e.target.value)}
                      className="flex-1 px-3 py-1 rounded bg-light-surface-container-low border border-light-primary text-body-sm text-light-on-surface"
                    />
                    <button
                      type="submit"
                      className="px-2.5 py-1 rounded bg-light-primary text-light-on-primary font-label text-label-sm"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingTaskId(null)}
                      className="px-2.5 py-1 rounded border border-light-outline-variant text-navy-900 font-label text-label-sm"
                    >
                      Cancel
                    </button>
                  </form>
                ) : (
                  <label className="flex items-center gap-gutter-sm cursor-pointer flex-1 min-w-0">
                    <input
                      type="checkbox"
                      checked={task.done}
                      onChange={() => onToggleTask(task.id)}
                      className="rounded border-light-outline-variant text-light-primary focus:ring-light-primary"
                    />
                    <span
                      className={`font-body text-body-md ${
                        task.done ? 'text-light-on-surface-variant line-through' : 'text-navy-900'
                      }`}
                    >
                      {task.label}
                    </span>
                  </label>
                )}

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-label text-label-md ${
                      task.done
                        ? 'bg-success-container text-on-success-container'
                        : task.badgeVariant === 'warning'
                          ? 'bg-warning-container text-on-warning-container'
                          : 'bg-soft-blue text-on-soft-blue'
                    }`}
                  >
                    {task.done ? 'Done' : task.badge}
                  </span>
                  {editingTaskId !== task.id && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTaskId(task.id);
                          setEditingTaskDraft(task.label);
                        }}
                        className="px-2 py-0.5 rounded border border-light-outline-variant text-navy-900 hover:bg-soft-blue font-label text-label-sm"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTask(task.id)}
                        className="px-2 py-0.5 rounded border border-light-outline-variant text-danger hover:bg-danger-container font-label text-label-sm"
                      >
                        Delete
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </article>

      {/* Admin Add/Edit Subject Modal */}
      {isAdmin && courseModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-navy-900/50 flex items-center justify-center p-4"
          onClick={() => setCourseModalOpen(false)}
        >
          <form
            onSubmit={(e) => void handleSaveCourse(e)}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-light-surface border border-light-outline-variant rounded-md shadow-xl p-gutter-lg flex flex-col gap-gutter-md"
          >
            <h2 className="font-title text-title-lg text-navy-900">
              {editingSubjectId ? 'Edit course' : 'Add course'}
            </h2>
            <div className="grid grid-cols-2 gap-gutter-sm">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-navy-900">Course code</span>
                <input
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="px-3 py-2 rounded bg-light-surface-container-low border border-light-outline-variant font-mono text-body-sm"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-navy-900">Credits</span>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={credits}
                  onChange={(e) => setCredits(Number(e.target.value))}
                  className="px-3 py-2 rounded bg-light-surface-container-low border border-light-outline-variant text-body-sm"
                />
              </label>
            </div>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy-900">Course name</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Operating Systems"
                className="px-3 py-2 rounded bg-light-surface-container-low border border-light-outline-variant text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy-900">Instructor</span>
              <input
                type="text"
                required
                value={instructor}
                onChange={(e) => setInstructor(e.target.value)}
                placeholder="e.g. Prof. R. Chatterjee"
                className="px-3 py-2 rounded bg-light-surface-container-low border border-light-outline-variant text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy-900">Semester</span>
              <select
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className="px-3 py-2 rounded bg-light-surface-container-low border border-light-outline-variant text-body-md"
              >
                <option value="Semester 5 (Current)">Semester 5 (Current)</option>
                <option value="Semester 4">Semester 4</option>
                <option value="Semester 3">Semester 3</option>
              </select>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCourseModalOpen(false)}
                className="px-4 py-2 rounded border border-light-outline-variant text-navy-900 font-label text-label-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md"
              >
                {editingSubjectId ? 'Save changes' : 'Create course'}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}

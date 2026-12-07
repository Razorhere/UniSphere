import { useEffect, useState } from 'react';
import { CalendarEvent, ResourceItem } from '../data/campusData';

interface UploadResourceModalProps {
  isOpen: boolean;
  currentUserName: string;
  isAdmin: boolean;
  initialResource?: ResourceItem | null;
  onClose: () => void;
  onSaveResource: (
    resource: Omit<ResourceItem, 'id' | 'uploaderUid' | 'uploaderName' | 'status'>,
    opts?: { existingId?: string; publishDirect?: boolean }
  ) => void;
}

export function UploadResourceModal({
  isOpen,
  currentUserName,
  isAdmin,
  initialResource,
  onClose,
  onSaveResource,
}: UploadResourceModalProps) {
  const [title, setTitle] = useState('');
  const [courseCode, setCourseCode] = useState('CS-501');
  const [year, setYear] = useState('3rd Year');
  const [type, setType] = useState<ResourceItem['type']>('Notes');
  const [summary, setSummary] = useState('');
  const [publishDirect, setPublishDirect] = useState(isAdmin);

  useEffect(() => {
    if (!isOpen) return;
    if (initialResource) {
      setTitle(initialResource.title);
      setCourseCode(initialResource.courseCode);
      setYear(initialResource.year);
      setType(initialResource.type);
      setSummary(initialResource.summary);
      setPublishDirect(initialResource.status === 'published' || initialResource.status === 'approved');
    } else {
      setTitle('');
      setCourseCode('CS-501');
      setYear('3rd Year');
      setType('Notes');
      setSummary('');
      setPublishDirect(isAdmin);
    }
  }, [isOpen, initialResource, isAdmin]);

  if (!isOpen) return null;

  const iconMap: Record<ResourceItem['type'], string> = {
    PYQs: 'picture_as_pdf',
    Notes: 'description',
    'Practice Tests': 'quiz',
    'Lab Manuals': 'menu_book',
    'Project References': 'folder_open',
  };

  const badgeTypeMap: Record<ResourceItem['type'], string> = {
    PYQs: 'PYQ',
    Notes: 'Notes',
    'Practice Tests': 'Practice Test',
    'Lab Manuals': 'Lab Manual',
    'Project References': 'Project Ref',
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const direct = isAdmin && publishDirect;
    onSaveResource(
      {
        title: title.trim(),
        meta: `${year} • ${courseCode.trim() || 'CS-501'} • Uploaded by ${currentUserName}`,
        year,
        type,
        badgeType: badgeTypeMap[type],
        statusLabel: initialResource
          ? initialResource.statusLabel
          : direct
            ? 'Admin Published'
            : 'Pending review',
        statusVariant: initialResource
          ? initialResource.statusVariant
          : direct
            ? 'navy'
            : 'warning',
        icon: iconMap[type],
        courseCode: courseCode.trim() || 'CS-501',
        summary: summary.trim() || `Contributed ${type.toLowerCase()} resource for ${courseCode}.`,
      },
      { existingId: initialResource?.id, publishDirect: direct }
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-navy-900/50 flex items-center justify-center p-gutter-md"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-light-surface border border-light-outline-variant rounded-lg p-gutter-lg shadow-xl flex flex-col gap-gutter-md"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-gutter-sm border-b border-light-outline-variant">
          <h2 className="font-title text-title-lg text-navy-900">
            {initialResource ? 'Edit campus resource' : 'Upload campus resource'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-light-on-surface-variant hover:text-navy-900"
            aria-label="Close modal"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-navy-900">Resource title</span>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. CS-503 Deadlock Avoidance Lecture Notes"
              className="px-gutter-md py-2 rounded bg-light-surface border border-light-outline-variant text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-navy-900">Course code</span>
              <input
                type="text"
                value={courseCode}
                onChange={(e) => setCourseCode(e.target.value)}
                className="px-3 py-2 rounded bg-light-surface border border-light-outline-variant font-mono text-body-sm text-light-on-surface focus:border-light-primary focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-navy-900">Academic year</span>
              <select
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="px-3 py-2 rounded bg-light-surface border border-light-outline-variant text-body-sm text-light-on-surface focus:border-light-primary focus:outline-none"
              >
                <option>1st Year</option>
                <option>2nd Year</option>
                <option>3rd Year</option>
                <option>4th Year</option>
              </select>
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-navy-900">Type</span>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as ResourceItem['type'])}
                className="px-3 py-2 rounded bg-light-surface border border-light-outline-variant text-body-sm text-light-on-surface focus:border-light-primary focus:outline-none"
              >
                <option value="Notes">Notes</option>
                <option value="PYQs">PYQs</option>
                <option value="Practice Tests">Practice Tests</option>
                <option value="Lab Manuals">Lab Manuals</option>
                <option value="Project References">Project References</option>
              </select>
            </label>
          </div>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-navy-900">Summary</span>
            <textarea
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Brief overview of topics covered..."
              className="px-gutter-md py-2 rounded bg-light-surface border border-light-outline-variant text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
            />
          </label>

          {isAdmin && !initialResource && (
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={publishDirect}
                onChange={(e) => setPublishDirect(e.target.checked)}
                className="rounded border-light-outline-variant text-light-primary"
              />
              <span className="font-body text-body-sm text-navy-900">
                Publish directly to all students (Admin)
              </span>
            </label>
          )}

          <div className="pt-gutter-sm border-t border-light-outline-variant flex items-center justify-end gap-gutter-sm">
            <button
              type="button"
              onClick={onClose}
              className="px-gutter-md py-2 rounded bg-light-surface border border-light-outline-variant text-navy-900 font-label text-label-md hover:bg-soft-blue"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-gutter-md py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-navy-900"
            >
              {initialResource ? 'Save changes' : 'Submit resource'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface AddCalendarEventModalProps {
  isOpen: boolean;
  isAdmin: boolean;
  initialEvent?: CalendarEvent | null;
  onClose: () => void;
  onSaveEvent: (event: Omit<CalendarEvent, 'id' | 'ownerUid'>, existingId?: string) => void;
}

const DAY_KEY_TO_NUMBER: Record<CalendarEvent['dayKey'], number> = {
  mon7: 7,
  tue8: 8,
  wed9: 9,
  thu10: 10,
  fri11: 11,
};

export function AddCalendarEventModal({
  isOpen,
  isAdmin,
  initialEvent,
  onClose,
  onSaveEvent,
}: AddCalendarEventModalProps) {
  const [title, setTitle] = useState('');
  const [dayKey, setDayKey] = useState<CalendarEvent['dayKey']>('wed9');
  const [category, setCategory] = useState<CalendarEvent['category']>('Clubs');
  const [time, setTime] = useState('04:30 PM');
  const [location, setLocation] = useState('CSE Lab 1');
  const [scope, setScope] = useState<'personal' | 'campus'>('personal');

  useEffect(() => {
    if (!isOpen) return;
    if (initialEvent) {
      setTitle(initialEvent.title);
      setDayKey(initialEvent.dayKey);
      setCategory(initialEvent.category);
      setTime(initialEvent.time);
      setLocation(initialEvent.location || '');
      setScope(initialEvent.scope || 'personal');
    } else {
      setTitle('');
      setDayKey('wed9');
      setCategory('Clubs');
      setTime('04:30 PM');
      setLocation('CSE Lab 1');
      setScope(isAdmin ? 'campus' : 'personal');
    }
  }, [isOpen, initialEvent, isAdmin]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSaveEvent(
      {
        title: title.trim(),
        dayKey,
        dayNumber: DAY_KEY_TO_NUMBER[dayKey],
        category,
        time: time.trim() || '04:00 PM',
        location: location.trim() || 'Campus',
        scope: isAdmin ? scope : 'personal',
      },
      initialEvent?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-navy-900/50 flex items-center justify-center p-gutter-md"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-light-surface border border-light-outline-variant rounded-lg p-gutter-lg shadow-xl flex flex-col gap-gutter-md"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-gutter-sm border-b border-light-outline-variant">
          <h2 className="font-title text-title-lg text-navy-900">
            {initialEvent ? 'Edit calendar event' : 'Add calendar event'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-light-on-surface-variant hover:text-navy-900"
            aria-label="Close modal"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-navy-900">Event title</span>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. DSA Binary Trees Study Call"
              className="px-gutter-md py-2 rounded bg-light-surface border border-light-outline-variant text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-2 gap-gutter-sm">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-navy-900">Day (Dec 2026)</span>
              <select
                value={dayKey}
                onChange={(e) => setDayKey(e.target.value as CalendarEvent['dayKey'])}
                className="px-3 py-2 rounded bg-light-surface border border-light-outline-variant text-body-sm text-light-on-surface focus:border-light-primary focus:outline-none"
              >
                <option value="mon7">Mon, Dec 7</option>
                <option value="tue8">Tue, Dec 8</option>
                <option value="wed9">Wed, Dec 9</option>
                <option value="thu10">Thu, Dec 10</option>
                <option value="fri11">Fri, Dec 11</option>
              </select>
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-navy-900">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CalendarEvent['category'])}
                className="px-3 py-2 rounded bg-light-surface border border-light-outline-variant text-body-sm text-light-on-surface focus:border-light-primary focus:outline-none"
              >
                <option value="Classes">Classes</option>
                <option value="Clubs">Clubs</option>
                <option value="Deadlines">Deadlines</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-gutter-sm">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-navy-900">Time</span>
              <input
                type="text"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="px-3 py-2 rounded bg-light-surface border border-light-outline-variant text-body-sm text-light-on-surface focus:border-light-primary focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-navy-900">Location</span>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="px-3 py-2 rounded bg-light-surface border border-light-outline-variant text-body-sm text-light-on-surface focus:border-light-primary focus:outline-none"
              />
            </label>
          </div>

          {isAdmin && !initialEvent && (
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-navy-900">Visibility scope</span>
              <select
                value={scope}
                onChange={(e) => setScope(e.target.value as 'personal' | 'campus')}
                className="px-3 py-2 rounded bg-light-surface border border-light-outline-variant text-body-sm text-light-on-surface"
              >
                <option value="campus">Campus-wide (visible to all students)</option>
                <option value="personal">Personal (only visible to you)</option>
              </select>
            </label>
          )}

          <div className="pt-gutter-sm border-t border-light-outline-variant flex items-center justify-end gap-gutter-sm">
            <button
              type="button"
              onClick={onClose}
              className="px-gutter-md py-2 rounded bg-light-surface border border-light-outline-variant text-navy-900 font-label text-label-md hover:bg-soft-blue"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-gutter-md py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-navy-900"
            >
              {initialEvent ? 'Save changes' : 'Add event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

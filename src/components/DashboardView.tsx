import { useState } from 'react';
import {
  AnnouncementItem,
  AssignmentItem,
  CalendarEvent,
  Institution,
  PageRoute,
  TimetableSlot,
  UserProfile,
} from '../data/campusData';
import { Avatar } from './Avatar';

interface DashboardViewProps {
  currentUser: UserProfile;
  activeInstitution: Institution;
  isAdmin: boolean;
  timetableSlots: TimetableSlot[];
  assignments: AssignmentItem[];
  announcements: AnnouncementItem[];
  events: CalendarEvent[];
  members: UserProfile[];
  onNavigate: (route: PageRoute, opts?: { memberId?: string; clubId?: string; aiPrompt?: string }) => void;
  onToggleConnect: (memberId: string) => void;
  onOpenUploadModal: () => void;
  onOpenAddEventModal: () => void;
  onSaveTimetableSlot: (input: Omit<TimetableSlot, 'id'>, existingId?: string) => Promise<void>;
  onDeleteTimetableSlot: (id: string) => Promise<void>;
  onSaveAssignment: (input: Omit<AssignmentItem, 'id'>, existingId?: string) => Promise<void>;
  onDeleteAssignment: (id: string) => Promise<void>;
  onSaveAnnouncement: (
    input: { category: string; variant: 'soft-blue' | 'tertiary'; title: string; body: string },
    existingId?: string
  ) => Promise<void>;
  onDeleteAnnouncement: (id: string) => Promise<void>;
}

export function DashboardView({
  currentUser,
  activeInstitution,
  isAdmin,
  timetableSlots,
  assignments,
  announcements,
  events,
  members,
  onNavigate,
  onToggleConnect,
  onOpenUploadModal,
  onOpenAddEventModal,
  onSaveTimetableSlot,
  onDeleteTimetableSlot,
  onSaveAssignment,
  onDeleteAssignment,
  onSaveAnnouncement,
  onDeleteAnnouncement,
}: DashboardViewProps) {
  const firstName = currentUser.name.split(' ')[0];
  const suggestedPeers = members.filter((m) => m.id !== currentUser.id).slice(0, 3);
  const upcomingEvents = events.slice(0, 3);

  // Admin inline editors
  const [slotFormOpen, setSlotFormOpen] = useState(false);
  const [editingSlotId, setEditingSlotId] = useState<string | undefined>(undefined);
  const [slotTime, setSlotTime] = useState('11:00 – 12:00');
  const [slotCode, setSlotCode] = useState('CS-503');
  const [slotTitle, setSlotTitle] = useState('');
  const [slotMeta, setSlotMeta] = useState('');
  const [slotStatus, setSlotStatus] = useState<TimetableSlot['status']>('Up next');

  const [asgFormOpen, setAsgFormOpen] = useState(false);
  const [editingAsgId, setEditingAsgId] = useState<string | undefined>(undefined);
  const [asgTitle, setAsgTitle] = useState('');
  const [asgCourse, setAsgCourse] = useState('');
  const [asgDue, setAsgDue] = useState('Dec 15');
  const [asgUrgency, setAsgUrgency] = useState<AssignmentItem['urgency']>('info');

  const [annFormOpen, setAnnFormOpen] = useState(false);
  const [editingAnnId, setEditingAnnId] = useState<string | undefined>(undefined);
  const [annCategory, setAnnCategory] = useState('Campus');
  const [annVariant, setAnnVariant] = useState<'soft-blue' | 'tertiary'>('soft-blue');
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');

  const openNewSlot = () => {
    setEditingSlotId(undefined);
    setSlotTime('11:00 – 12:00');
    setSlotCode('CS-503');
    setSlotTitle('');
    setSlotMeta('');
    setSlotStatus('Up next');
    setSlotFormOpen(true);
  };

  const openEditSlot = (slot: TimetableSlot) => {
    setEditingSlotId(slot.id);
    setSlotTime(slot.time);
    setSlotCode(slot.code);
    setSlotTitle(slot.title);
    setSlotMeta(slot.meta);
    setSlotStatus(slot.status);
    setSlotFormOpen(true);
  };

  const submitSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slotTitle.trim()) return;
    await onSaveTimetableSlot(
      {
        time: slotTime.trim() || '10:00 – 11:00',
        code: slotCode.trim() || 'CS-501',
        title: slotTitle.trim(),
        meta: slotMeta.trim() || 'Academic Block B',
        status: slotStatus,
      },
      editingSlotId
    );
    setSlotFormOpen(false);
  };

  const openNewAsg = () => {
    setEditingAsgId(undefined);
    setAsgTitle('');
    setAsgCourse('CS-501 Database Management Systems');
    setAsgDue('Dec 15');
    setAsgUrgency('info');
    setAsgFormOpen(true);
  };

  const openEditAsg = (item: AssignmentItem) => {
    setEditingAsgId(item.id);
    setAsgTitle(item.title);
    setAsgCourse(item.course);
    setAsgDue(item.dueLabel);
    setAsgUrgency(item.urgency);
    setAsgFormOpen(true);
  };

  const submitAsg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!asgTitle.trim()) return;
    await onSaveAssignment(
      {
        title: asgTitle.trim(),
        course: asgCourse.trim() || 'Campus Coursework',
        dueLabel: asgDue.trim() || 'Upcoming',
        urgency: asgUrgency,
        icon: 'assignment',
        hasTaskProgress: false,
      },
      editingAsgId
    );
    setAsgFormOpen(false);
  };

  const openNewAnn = () => {
    setEditingAnnId(undefined);
    setAnnCategory('Campus');
    setAnnVariant('soft-blue');
    setAnnTitle('');
    setAnnBody('');
    setAnnFormOpen(true);
  };

  const openEditAnn = (ann: AnnouncementItem) => {
    setEditingAnnId(ann.id);
    setAnnCategory(ann.category);
    setAnnVariant(ann.variant);
    setAnnTitle(ann.title);
    setAnnBody(ann.body);
    setAnnFormOpen(true);
  };

  const submitAnn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annBody.trim()) return;
    await onSaveAnnouncement(
      {
        category: annCategory.trim() || 'Campus',
        variant: annVariant,
        title: annTitle.trim(),
        body: annBody.trim(),
      },
      editingAnnId
    );
    setAnnFormOpen(false);
  };

  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-xl pb-24 lg:pb-gutter-xl max-w-7xl w-full mx-auto flex flex-col gap-gutter-lg">
      {/* Page Header */}
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg text-navy-900">Good morning, {firstName}</h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Monday, Dec 7 • {currentUser.program} {currentUser.departmentCode}, {currentUser.semester} • {activeInstitution.shortName}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
          <button
            type="button"
            onClick={onOpenUploadModal}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2.5 rounded bg-light-surface border border-light-outline-variant text-navy-900 font-label text-label-lg hover:bg-soft-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              upload_file
            </span>
            <span>Upload resource</span>
          </button>

          <button
            type="button"
            onClick={onOpenAddEventModal}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-navy-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              add
            </span>
            <span>Add to calendar</span>
          </button>
        </div>
      </section>

      {/* Two-Column Asymmetric Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Main Column (8 cols) */}
        <div className="lg:col-span-8 flex flex-col gap-gutter-lg">
          {/* 1. Today's Timetable Card */}
          <article className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-title text-title-lg text-navy-900">Today&#39;s timetable</h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {timetableSlots.length} scheduled {timetableSlots.length === 1 ? 'class' : 'classes'} • {activeInstitution.shortName}
                </p>
              </div>
              <div className="flex items-center gap-gutter-sm shrink-0">
                {isAdmin && (
                  <button
                    type="button"
                    onClick={openNewSlot}
                    className="px-2.5 py-1 rounded bg-soft-blue text-on-soft-blue hover:bg-light-primary hover:text-light-on-primary font-label text-label-md transition-colors"
                  >
                    + Add slot
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate('academics')}
                  className="inline-flex items-center gap-1 text-light-primary font-label text-label-lg hover:underline"
                >
                  <span>Full timetable</span>
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    arrow_forward
                  </span>
                </button>
              </div>
            </header>

            {isAdmin && slotFormOpen && (
              <form
                onSubmit={(e) => void submitSlot(e)}
                className="p-gutter-md rounded bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-sm"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
                  <input
                    type="text"
                    required
                    value={slotTime}
                    onChange={(e) => setSlotTime(e.target.value)}
                    placeholder="09:30 – 10:30"
                    className="px-3 py-1.5 rounded bg-light-surface border border-light-outline-variant text-body-sm text-light-on-surface"
                  />
                  <input
                    type="text"
                    required
                    value={slotCode}
                    onChange={(e) => setSlotCode(e.target.value)}
                    placeholder="CS-501"
                    className="px-3 py-1.5 rounded bg-light-surface border border-light-outline-variant font-mono text-body-sm text-light-on-surface"
                  />
                  <select
                    value={slotStatus}
                    onChange={(e) => setSlotStatus(e.target.value as TimetableSlot['status'])}
                    className="px-3 py-1.5 rounded bg-light-surface border border-light-outline-variant text-body-sm text-light-on-surface"
                  >
                    <option value="In progress">In progress</option>
                    <option value="Up next">Up next</option>
                    <option value="Lab">Lab</option>
                  </select>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                  <input
                    type="text"
                    required
                    value={slotTitle}
                    onChange={(e) => setSlotTitle(e.target.value)}
                    placeholder="CS-503 • Operating Systems"
                    className="px-3 py-1.5 rounded bg-light-surface border border-light-outline-variant text-body-sm text-light-on-surface"
                  />
                  <input
                    type="text"
                    value={slotMeta}
                    onChange={(e) => setSlotMeta(e.target.value)}
                    placeholder="Prof. Name • Room B-204"
                    className="px-3 py-1.5 rounded bg-light-surface border border-light-outline-variant text-body-sm text-light-on-surface"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setSlotFormOpen(false)}
                    className="px-3 py-1 rounded border border-light-outline-variant text-navy-900 font-label text-label-md"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1 rounded bg-light-primary text-light-on-primary font-label text-label-md"
                  >
                    {editingSlotId ? 'Update slot' : 'Save slot'}
                  </button>
                </div>
              </form>
            )}

            <div className="flex flex-col divide-y divide-light-outline-variant">
              {timetableSlots.length === 0 ? (
                <p className="font-body text-body-sm text-light-on-surface-variant py-2">
                  No timetable slots published yet.
                </p>
              ) : (
                timetableSlots.map((slot, index) => (
                  <div
                    key={slot.id}
                    className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm"
                  >
                    <div className="flex items-start sm:items-center gap-gutter-md">
                      <div
                        className={`px-2.5 py-1.5 rounded font-mono text-mono-sm tabular-nums shrink-0 ${
                          index === 0
                            ? 'bg-soft-blue text-on-soft-blue'
                            : 'bg-light-surface-container-low border border-light-outline-variant text-navy-900'
                        }`}
                      >
                        <span>{slot.time}</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="font-title text-title-sm text-navy-900">{slot.title}</span>
                        <span className="font-body text-body-sm text-light-on-surface-variant">{slot.meta}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
                      <span
                        className={`px-2.5 py-1 rounded-full font-label text-label-md ${
                          slot.status === 'In progress'
                            ? 'bg-success-container text-on-success-container'
                            : slot.status === 'Up next'
                              ? 'bg-soft-blue text-on-soft-blue'
                              : 'bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant'
                        }`}
                      >
                        {slot.status}
                      </span>
                      {isAdmin && (
                        <>
                          <button
                            type="button"
                            onClick={() => openEditSlot(slot)}
                            className="px-2 py-1 rounded border border-light-outline-variant text-navy-900 hover:bg-soft-blue font-label text-label-sm"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void onDeleteTimetableSlot(slot.id)}
                            className="px-2 py-1 rounded border border-light-outline-variant text-danger hover:bg-danger-container font-label text-label-sm"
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

          {/* 2. Upcoming Assignments & Tasks */}
          <article className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-title text-title-lg text-navy-900">Upcoming assignments &amp; tasks</h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Deadlines across your enrolled courses
                </p>
              </div>
              <div className="flex items-center gap-gutter-sm shrink-0">
                {isAdmin && (
                  <button
                    type="button"
                    onClick={openNewAsg}
                    className="px-2.5 py-1 rounded bg-soft-blue text-on-soft-blue hover:bg-light-primary hover:text-light-on-primary font-label text-label-md transition-colors"
                  >
                    + Add assignment
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate('academics')}
                  className="text-light-primary font-label text-label-lg hover:underline"
                >
                  View all
                </button>
              </div>
            </header>

            {isAdmin && asgFormOpen && (
              <form
                onSubmit={(e) => void submitAsg(e)}
                className="p-gutter-md rounded bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-sm"
              >
                <input
                  type="text"
                  required
                  value={asgTitle}
                  onChange={(e) => setAsgTitle(e.target.value)}
                  placeholder="Assignment title"
                  className="px-3 py-1.5 rounded bg-light-surface border border-light-outline-variant text-body-sm text-light-on-surface"
                />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
                  <input
                    type="text"
                    required
                    value={asgCourse}
                    onChange={(e) => setAsgCourse(e.target.value)}
                    placeholder="CS-501 • Lab Submission"
                    className="px-3 py-1.5 rounded bg-light-surface border border-light-outline-variant text-body-sm text-light-on-surface"
                  />
                  <input
                    type="text"
                    required
                    value={asgDue}
                    onChange={(e) => setAsgDue(e.target.value)}
                    placeholder="Due Dec 15"
                    className="px-3 py-1.5 rounded bg-light-surface border border-light-outline-variant text-body-sm text-light-on-surface"
                  />
                  <select
                    value={asgUrgency}
                    onChange={(e) => setAsgUrgency(e.target.value as AssignmentItem['urgency'])}
                    className="px-3 py-1.5 rounded bg-light-surface border border-light-outline-variant text-body-sm text-light-on-surface"
                  >
                    <option value="info">Standard</option>
                    <option value="warning">Urgent</option>
                  </select>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setAsgFormOpen(false)}
                    className="px-3 py-1 rounded border border-light-outline-variant text-navy-900 font-label text-label-md"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1 rounded bg-light-primary text-light-on-primary font-label text-label-md"
                  >
                    {editingAsgId ? 'Update assignment' : 'Save assignment'}
                  </button>
                </div>
              </form>
            )}

            <div className="flex flex-col gap-gutter-sm">
              {assignments.length === 0 ? (
                <p className="font-body text-body-sm text-light-on-surface-variant py-2">
                  No assignments posted yet.
                </p>
              ) : (
                assignments.map((item) => (
                  <div
                    key={item.id}
                    className="p-gutter-md rounded bg-light-surface-container-low border border-light-outline-variant hover:border-light-primary flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => onNavigate(item.hasTaskProgress ? 'task' : 'academics')}
                      className="flex items-start gap-gutter-sm text-left flex-1 min-w-0"
                    >
                      <span className="material-symbols-outlined text-title-lg text-light-primary mt-0.5" aria-hidden="true">
                        {item.icon}
                      </span>
                      <div className="flex flex-col min-w-0">
                        <span className="font-title text-title-sm text-navy-900">{item.title}</span>
                        <span className="font-body text-body-sm text-light-on-surface-variant">{item.course}</span>
                      </div>
                    </button>
                    <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
                      <span
                        className={`px-2.5 py-1 rounded-full font-label text-label-md tabular-nums ${
                          item.urgency === 'warning'
                            ? 'bg-warning-container text-on-warning-container'
                            : 'bg-soft-blue text-on-soft-blue'
                        }`}
                      >
                        {item.dueLabel}
                      </span>
                      {isAdmin && (
                        <>
                          <button
                            type="button"
                            onClick={() => openEditAsg(item)}
                            className="px-2 py-1 rounded border border-light-outline-variant text-navy-900 hover:bg-soft-blue font-label text-label-sm"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void onDeleteAssignment(item.id)}
                            className="px-2 py-1 rounded border border-light-outline-variant text-danger hover:bg-danger-container font-label text-label-sm"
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

          {/* 3. Announcements & Campus Updates */}
          <article className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-title text-title-lg text-navy-900">Announcements &amp; campus updates</h2>
                <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                  Verified notices from clubs, departments, and campus offices
                </p>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  onClick={openNewAnn}
                  className="px-2.5 py-1 rounded bg-soft-blue text-on-soft-blue hover:bg-light-primary hover:text-light-on-primary font-label text-label-md shrink-0 transition-colors"
                >
                  + Post notice
                </button>
              )}
            </header>

            {isAdmin && annFormOpen && (
              <form
                onSubmit={(e) => void submitAnn(e)}
                className="p-gutter-md rounded bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-sm"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                  <input
                    type="text"
                    required
                    value={annCategory}
                    onChange={(e) => setAnnCategory(e.target.value)}
                    placeholder="Category (e.g. Clubs, Academics)"
                    className="px-3 py-1.5 rounded bg-light-surface border border-light-outline-variant text-body-sm text-light-on-surface"
                  />
                  <select
                    value={annVariant}
                    onChange={(e) => setAnnVariant(e.target.value as 'soft-blue' | 'tertiary')}
                    className="px-3 py-1.5 rounded bg-light-surface border border-light-outline-variant text-body-sm text-light-on-surface"
                  >
                    <option value="soft-blue">Standard Notice</option>
                    <option value="tertiary">Highlight Notice</option>
                  </select>
                </div>
                <input
                  type="text"
                  required
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  placeholder="Announcement headline"
                  className="px-3 py-1.5 rounded bg-light-surface border border-light-outline-variant text-body-sm text-light-on-surface"
                />
                <textarea
                  rows={2}
                  required
                  value={annBody}
                  onChange={(e) => setAnnBody(e.target.value)}
                  placeholder="Details for students..."
                  className="px-3 py-1.5 rounded bg-light-surface border border-light-outline-variant text-body-sm text-light-on-surface"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setAnnFormOpen(false)}
                    className="px-3 py-1 rounded border border-light-outline-variant text-navy-900 font-label text-label-md"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1 rounded bg-light-primary text-light-on-primary font-label text-label-md"
                  >
                    {editingAnnId ? 'Update notice' : 'Publish notice'}
                  </button>
                </div>
              </form>
            )}

            <div className="flex flex-col divide-y divide-light-outline-variant">
              {announcements.length === 0 ? (
                <p className="font-body text-body-sm text-light-on-surface-variant py-2">
                  No campus announcements yet.
                </p>
              ) : (
                announcements.map((ann) => (
                  <div key={ann.id} className="py-3 first:pt-0 last:pb-0 flex flex-col gap-gutter-xs">
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-label text-label-md ${
                          ann.variant === 'soft-blue'
                            ? 'bg-soft-blue text-on-soft-blue'
                            : 'bg-light-tertiary-container text-light-on-tertiary-container'
                        }`}
                      >
                        {ann.category}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                          {ann.time}
                        </span>
                        {isAdmin && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditAnn(ann)}
                              className="px-2 py-0.5 rounded border border-light-outline-variant text-navy-900 hover:bg-soft-blue font-label text-label-sm"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => void onDeleteAnnouncement(ann.id)}
                              className="px-2 py-0.5 rounded border border-light-outline-variant text-danger hover:bg-danger-container font-label text-label-sm"
                            >
                              Delete
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                    <h3 className="font-title text-title-md text-navy-900">{ann.title}</h3>
                    <p className="font-body text-body-md text-light-on-surface-variant max-w-prose">{ann.body}</p>
                  </div>
                ))
              )}
            </div>
          </article>
        </div>

        {/* Right Rail (4 cols) */}
        <div className="lg:col-span-4 flex flex-col gap-gutter-lg">
          {/* 1. Compact Unisphere AI Card */}
          <article className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <header className="flex items-center gap-gutter-sm">
              <span className="inline-flex items-center justify-center w-9 h-9 rounded bg-soft-blue text-light-primary shrink-0">
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  auto_awesome
                </span>
              </span>
              <div className="flex flex-col">
                <h2 className="font-title text-title-md text-navy-900">Unisphere AI</h2>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Campus workspace assistant
                </span>
              </div>
            </header>

            <div className="flex flex-col gap-gutter-sm">
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Answers are based only on campus schedules and documents you are authorized to access.
              </p>
              <div className="flex flex-col gap-gutter-xs">
                <button
                  type="button"
                  onClick={() => onNavigate('ai', { aiPrompt: 'Find DBMS previous-year questions.' })}
                  className="text-left px-3 py-2 rounded bg-light-surface-container-low hover:bg-soft-blue border border-light-outline-variant text-navy-900 font-body text-body-sm transition-colors duration-state-change"
                >
                  &#34;Find DBMS previous-year questions.&#34;
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('ai', { aiPrompt: 'What classes do I have tomorrow?' })}
                  className="text-left px-3 py-2 rounded bg-light-surface-container-low hover:bg-soft-blue border border-light-outline-variant text-navy-900 font-body text-body-sm transition-colors duration-state-change"
                >
                  &#34;What classes do I have tomorrow?&#34;
                </button>
              </div>
            </div>

            <footer className="pt-gutter-sm border-t border-light-outline-variant flex items-center justify-end">
              <button
                type="button"
                onClick={() => onNavigate('ai')}
                className="inline-flex items-center justify-center gap-1.5 px-gutter-md py-2 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-navy-900 transition-colors duration-state-change"
              >
                Open Unisphere AI
              </button>
            </footer>
          </article>

          {/* 2. Upcoming Events */}
          <article className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-title text-title-md text-navy-900">Upcoming events</h2>
              <button
                type="button"
                onClick={() => onNavigate('calendar')}
                className="text-light-primary font-label text-label-md hover:underline"
              >
                Calendar
              </button>
            </header>

            <div className="flex flex-col gap-gutter-sm">
              {upcomingEvents.length === 0 ? (
                <p className="font-body text-body-sm text-light-on-surface-variant">No events scheduled yet.</p>
              ) : (
                upcomingEvents.map((ev, idx) => (
                  <div key={ev.id} className="flex items-start gap-gutter-sm">
                    <div
                      className={`w-11 py-1.5 rounded flex flex-col items-center shrink-0 tabular-nums ${
                        idx === 0
                          ? 'bg-soft-blue text-on-soft-blue'
                          : 'bg-light-surface-container-low border border-light-outline-variant text-navy-900'
                      }`}
                    >
                      <span className="font-label text-label-md uppercase">Dec</span>
                      <span className="font-title text-title-md leading-tight">
                        {String(ev.dayNumber).padStart(2, '0')}
                      </span>
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="font-title text-title-sm text-navy-900 truncate">{ev.title}</span>
                      <span className="font-body text-body-sm text-light-on-surface-variant truncate">
                        {ev.time} • {ev.category}
                        {ev.location ? ` • ${ev.location}` : ''}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </article>

          {/* 3. Suggested Connections */}
          <article className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-title text-title-md text-navy-900">Peer suggestions</h2>
              <button
                type="button"
                onClick={() => onNavigate('network')}
                className="text-light-primary font-label text-label-md hover:underline"
              >
                Directory
              </button>
            </header>

            <div className="flex flex-col gap-gutter-md">
              {suggestedPeers.length === 0 ? (
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Other verified peers will appear here as they join.
                </p>
              ) : (
                suggestedPeers.map((peer) => (
                  <div key={peer.id} className="flex items-center justify-between gap-gutter-sm">
                    <button
                      type="button"
                      onClick={() => onNavigate('member-profile', { memberId: peer.id })}
                      className="flex items-center gap-gutter-sm min-w-0 text-left hover:opacity-85"
                    >
                      <Avatar
                        src={peer.avatarUrl}
                        name={peer.name}
                        initials={peer.initials}
                        className="w-10 h-10 rounded-full object-cover border border-light-outline-variant shrink-0"
                        fallbackClassName="w-10 h-10 rounded-full bg-soft-blue border border-light-outline-variant text-navy-900 flex items-center justify-center font-title text-title-sm shrink-0"
                      />
                      <div className="flex flex-col min-w-0">
                        <span className="font-title text-title-sm text-navy-900 truncate">{peer.name}</span>
                        <span className="font-body text-body-sm text-light-on-surface-variant truncate">
                          {peer.departmentCode} • {peer.currentYear} • {peer.role}
                        </span>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleConnect(peer.id)}
                      className={`px-3 py-1.5 rounded font-label text-label-md transition-colors duration-state-change shrink-0 ${
                        peer.connectionStatus === 'connected'
                          ? 'bg-success-container text-on-success-container'
                          : peer.connectionStatus === 'pending'
                            ? 'bg-light-surface border border-light-outline-variant text-light-on-surface-variant'
                            : 'bg-soft-blue text-on-soft-blue hover:bg-light-primary hover:text-light-on-primary'
                      }`}
                    >
                      {peer.connectionStatus === 'connected'
                        ? 'Connected'
                        : peer.connectionStatus === 'pending'
                          ? 'Pending'
                          : 'Connect'}
                    </button>
                  </div>
                ))
              )}
            </div>
          </article>

          {/* 4. Quick Links to Resources */}
          <article className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-sm">
            <h2 className="font-title text-title-md text-navy-900">Quick resource links</h2>
            <div className="flex flex-col gap-gutter-xs">
              <button
                type="button"
                onClick={() => onNavigate('resources')}
                className="flex items-center justify-between px-3 py-2 rounded hover:bg-soft-blue text-navy-900 transition-colors duration-state-change text-left"
              >
                <span className="flex items-center gap-gutter-sm">
                  <span className="material-symbols-outlined text-title-lg text-light-primary" aria-hidden="true">
                    description
                  </span>
                  <span className="font-body text-body-md">Previous-Year Papers &amp; Notes</span>
                </span>
                <span className="material-symbols-outlined text-title-md text-light-on-surface-variant" aria-hidden="true">
                  chevron_right
                </span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('opportunities')}
                className="flex items-center justify-between px-3 py-2 rounded hover:bg-soft-blue text-navy-900 transition-colors duration-state-change text-left"
              >
                <span className="flex items-center gap-gutter-sm">
                  <span className="material-symbols-outlined text-title-lg text-light-primary" aria-hidden="true">
                    work
                  </span>
                  <span className="font-body text-body-md">Campus Hackathons &amp; Internships</span>
                </span>
                <span className="material-symbols-outlined text-title-md text-light-on-surface-variant" aria-hidden="true">
                  chevron_right
                </span>
              </button>
            </div>
          </article>
        </div>
      </div>
    </main>
  );
}

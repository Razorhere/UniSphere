import { useState } from 'react';
import { CalendarEvent } from '../data/campusData';

interface CalendarViewProps {
  events: CalendarEvent[];
  currentUid: string;
  isAdmin: boolean;
  onOpenAddEventModal: () => void;
  onEditEvent: (ev: CalendarEvent) => void;
  onDeleteEvent: (id: string) => void;
}

const WEEK_DAYS: Array<{ key: CalendarEvent['dayKey']; label: string; isToday?: boolean }> = [
  { key: 'mon7', label: 'Mon 7', isToday: true },
  { key: 'tue8', label: 'Tue 8' },
  { key: 'wed9', label: 'Wed 9' },
  { key: 'thu10', label: 'Thu 10' },
  { key: 'fri11', label: 'Fri 11' },
];

export function CalendarView({
  events,
  currentUid,
  isAdmin,
  onOpenAddEventModal,
  onEditEvent,
  onDeleteEvent,
}: CalendarViewProps) {
  const [viewMode, setViewMode] = useState<'week' | 'month'>('week');
  const [categoryFilter, setCategoryFilter] = useState<'All events' | 'Classes' | 'Clubs' | 'Deadlines'>('All events');
  const [highlightedDay, setHighlightedDay] = useState<number>(7);

  const filteredEvents = events.filter((ev) =>
    categoryFilter === 'All events' ? true : ev.category === categoryFilter
  );

  const canManageEvent = (ev: CalendarEvent) =>
    isAdmin || (ev.scope !== 'campus' && ev.ownerUid === currentUid);

  const getCardStyle = (ev: CalendarEvent, isPrimaryToday: boolean) => {
    if (isPrimaryToday) return 'bg-soft-blue border-light-primary text-on-soft-blue';
    if (ev.category === 'Deadlines') return 'bg-warning-container border-light-outline-variant text-on-warning-container';
    if (ev.category === 'Clubs') return 'bg-light-tertiary-container border-light-outline-variant text-light-on-tertiary-container';
    return 'bg-light-surface-container-low border-light-outline-variant text-light-on-surface-variant';
  };

  const monthDays = Array.from({ length: 31 }, (_, i) => i + 1);

  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-xl pb-24 lg:pb-gutter-xl max-w-7xl w-full mx-auto flex flex-col gap-gutter-lg">
      {/* Calendar Header & Controls */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg text-navy-900">Calendar</h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            December 2026 • Campus classes, deadlines, and your personal events
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <div className="inline-flex items-center rounded bg-light-surface border border-light-outline-variant p-1">
            <button
              type="button"
              onClick={() => setViewMode('week')}
              className={`px-3 py-1.5 rounded-sm font-label text-label-md transition-colors ${
                viewMode === 'week' ? 'bg-soft-blue text-on-soft-blue' : 'text-light-on-surface-variant hover:text-navy-900'
              }`}
            >
              Week
            </button>
            <button
              type="button"
              onClick={() => setViewMode('month')}
              className={`px-3 py-1.5 rounded-sm font-label text-label-md transition-colors ${
                viewMode === 'month' ? 'bg-soft-blue text-on-soft-blue' : 'text-light-on-surface-variant hover:text-navy-900'
              }`}
            >
              Month
            </button>
          </div>

          <button
            type="button"
            onClick={() => setHighlightedDay(7)}
            className="px-3 py-2 rounded bg-light-surface border border-light-outline-variant text-navy-900 font-label text-label-md hover:bg-soft-blue transition-colors"
          >
            Today
          </button>

          <button
            type="button"
            onClick={onOpenAddEventModal}
            className="inline-flex items-center gap-1.5 px-gutter-md py-2 rounded bg-light-primary text-light-on-primary hover:bg-navy-900 font-label text-label-lg transition-colors"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              add
            </span>
            <span>Add event</span>
          </button>
        </div>
      </section>

      {/* Category Filters */}
      <div className="flex flex-wrap items-center gap-gutter-sm">
        {(['All events', 'Classes', 'Clubs', 'Deadlines'] as const).map((cat) => {
          const active = categoryFilter === cat;
          let cls = 'px-3 py-1 rounded-full font-label text-label-md transition-colors ';
          if (active) {
            cls += 'bg-light-primary text-light-on-primary';
          } else if (cat === 'Classes') {
            cls += 'bg-soft-blue text-on-soft-blue hover:opacity-85';
          } else if (cat === 'Clubs') {
            cls += 'bg-light-tertiary-container text-light-on-tertiary-container hover:opacity-85';
          } else if (cat === 'Deadlines') {
            cls += 'bg-warning-container text-on-warning-container hover:opacity-85';
          } else {
            cls += 'bg-light-surface border border-light-outline-variant text-navy-900 hover:bg-soft-blue';
          }
          return (
            <button key={cat} type="button" onClick={() => setCategoryFilter(cat)} className={cls}>
              {cat}
            </button>
          );
        })}
      </div>

      {viewMode === 'week' ? (
        /* Week Schedule Grid */
        <section className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg shadow-sm grid grid-cols-1 md:grid-cols-5 gap-gutter-md">
          {WEEK_DAYS.map((day) => {
            const dayEvents = filteredEvents.filter((ev) => ev.dayKey === day.key);
            return (
              <div key={day.key} className="flex flex-col gap-gutter-sm">
                <div className="pb-gutter-xs border-b border-light-outline-variant flex items-center justify-between">
                  <span
                    className={`font-title text-title-sm ${
                      day.isToday ? 'text-light-primary' : 'text-navy-900'
                    }`}
                  >
                    {day.label}
                  </span>
                  {day.isToday && (
                    <span className="px-2 py-0.5 rounded-full bg-soft-blue text-on-soft-blue font-label text-label-md">
                      Today
                    </span>
                  )}
                </div>

                {dayEvents.length === 0 ? (
                  <p className="font-body text-body-sm text-light-muted py-2">No matching events</p>
                ) : (
                  dayEvents.map((ev, idx) => (
                    <div
                      key={ev.id}
                      className={`p-3 rounded border flex flex-col gap-1 ${getCardStyle(
                        ev,
                        Boolean(day.isToday && idx === 0 && ev.category === 'Classes')
                      )}`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-label text-label-md">
                          {ev.category === 'Deadlines' ? 'Deadline' : ev.category} • {ev.time}
                        </span>
                        {ev.scope === 'campus' && (
                          <span className="font-label text-label-sm opacity-80">Campus</span>
                        )}
                      </div>
                      <span className="font-title text-title-sm text-navy-900">{ev.title}</span>
                      {ev.location && (
                        <span className="font-body text-body-sm text-light-on-surface-variant">{ev.location}</span>
                      )}
                      {canManageEvent(ev) && (
                        <div className="flex items-center gap-2 pt-1 mt-0.5 border-t border-light-outline-variant/60">
                          <button
                            type="button"
                            onClick={() => onEditEvent(ev)}
                            className="font-label text-label-sm text-light-primary hover:underline"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteEvent(ev.id)}
                            className="font-label text-label-sm text-danger hover:underline"
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            );
          })}
        </section>
      ) : (
        /* Month View Grid (December 2026) */
        <section className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <div className="grid grid-cols-7 gap-2 text-center border-b border-light-outline-variant pb-2">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <span key={d} className="font-label text-label-md text-light-on-surface-variant">
                {d}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-2">
            <div className="min-h-20 rounded bg-light-surface-container-low/50 p-1.5" />
            {monthDays.map((dayNum) => {
              const dayEvs = filteredEvents.filter((e) => e.dayNumber === dayNum);
              const isToday = dayNum === highlightedDay;
              return (
                <button
                  key={dayNum}
                  type="button"
                  onClick={() => setHighlightedDay(dayNum)}
                  className={`min-h-20 rounded border p-1.5 flex flex-col items-start gap-1 text-left transition-colors ${
                    isToday
                      ? 'border-light-primary bg-soft-blue/60'
                      : 'border-light-outline-variant bg-light-surface hover:bg-light-surface-container-low'
                  }`}
                >
                  <span
                    className={`font-label text-label-md tabular-nums ${
                      isToday ? 'text-light-primary font-semibold' : 'text-navy-900'
                    }`}
                  >
                    {dayNum}
                  </span>
                  {dayEvs.map((ev) => (
                    <span
                      key={ev.id}
                      className="w-full truncate px-1.5 py-0.5 rounded bg-soft-blue text-on-soft-blue font-label text-label-sm"
                    >
                      {ev.title}
                    </span>
                  ))}
                </button>
              );
            })}
          </div>
        </section>
      )}
    </main>
  );
}

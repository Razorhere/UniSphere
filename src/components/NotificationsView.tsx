import { NotificationItem, PageRoute } from '../data/campusData';

interface NotificationsViewProps {
  notifications: NotificationItem[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onNavigate: (route: PageRoute, opts?: { memberId?: string }) => void;
}

export function NotificationsView({
  notifications,
  onMarkRead,
  onMarkAllRead,
  onNavigate,
}: NotificationsViewProps) {
  const unreadCount = notifications.filter((n) => n.unread).length;

  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-xl pb-24 lg:pb-gutter-xl max-w-4xl w-full mx-auto flex flex-col gap-gutter-lg">
      <section className="flex items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-sm">
          <h1 className="font-headline text-headline-lg text-navy-900">Notifications</h1>
          {unreadCount > 0 && (
            <span className="px-2.5 py-0.5 rounded-full bg-soft-blue text-on-soft-blue font-label text-label-md tabular-nums">
              {unreadCount} unread
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onMarkAllRead}
          disabled={unreadCount === 0}
          className="text-light-primary font-label text-label-md hover:underline disabled:opacity-50"
        >
          Mark all as read
        </button>
      </section>

      <article className="bg-light-surface border border-light-outline-variant rounded-md shadow-sm divide-y divide-light-outline-variant overflow-hidden">
        {notifications.map((notif) => (
          <button
            key={notif.id}
            type="button"
            onClick={() => {
              onMarkRead(notif.id);
              onNavigate(notif.targetRoute, notif.memberId ? { memberId: notif.memberId } : undefined);
            }}
            className={`w-full p-gutter-md flex items-start justify-between gap-gutter-md text-left transition-colors ${
              notif.unread ? 'bg-soft-blue hover:opacity-95' : 'hover:bg-light-surface-container-low'
            }`}
          >
            <div className="flex items-start gap-gutter-sm">
              <span
                className={`material-symbols-outlined text-title-lg mt-0.5 shrink-0 ${
                  notif.iconVariant === 'success' ? 'text-on-success-container' : 'text-light-primary'
                }`}
                aria-hidden="true"
              >
                {notif.icon}
              </span>
              <div className="flex flex-col gap-1">
                <span className="font-title text-title-sm text-navy-900">{notif.title}</span>
                <span className="font-body text-body-sm text-light-on-surface-variant">{notif.meta}</span>
              </div>
            </div>
            {notif.unread && (
              <span className="px-2 py-0.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-md shrink-0">
                Unread
              </span>
            )}
          </button>
        ))}
      </article>
    </main>
  );
}

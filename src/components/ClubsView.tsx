import { ClubItem, PageRoute } from '../data/campusData';

interface ClubsViewProps {
  clubs: ClubItem[];
  onToggleJoinClub: (clubId: string) => void;
  onNavigate: (route: PageRoute, opts?: { clubId?: string }) => void;
}

export function ClubsView({ clubs, onToggleJoinClub, onNavigate }: ClubsViewProps) {
  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-xl pb-24 lg:pb-gutter-xl max-w-7xl w-full mx-auto flex flex-col gap-gutter-lg">
      <div className="flex flex-col gap-gutter-xs">
        <h1 className="font-headline text-headline-lg text-navy-900">Clubs &amp; Communities</h1>
        <p className="font-body text-body-md text-light-on-surface-variant">
          Technical societies, cultural guilds, and student-led study groups at BCET
        </p>
      </div>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
        {clubs.map((club) => (
          <article
            key={club.id}
            className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md h-full"
          >
            <div className="flex flex-col gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span className="inline-flex items-center justify-center w-11 h-11 rounded bg-soft-blue text-light-primary shrink-0">
                  <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                    {club.icon}
                  </span>
                </span>
                <div className="flex flex-col">
                  <h2 className="font-title text-title-md text-navy-900">{club.name}</h2>
                  <span className="font-body text-body-sm text-light-on-surface-variant">{club.meta}</span>
                </div>
              </div>
              <p className="font-body text-body-sm text-light-on-surface">{club.description}</p>
            </div>
            <footer className="pt-gutter-sm border-t border-light-outline-variant flex items-center justify-between">
              {club.status === 'joined' ? (
                <span className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-md">
                  Joined
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => onToggleJoinClub(club.id)}
                  className="px-3 py-1.5 rounded bg-light-primary text-light-on-primary hover:bg-navy-900 font-label text-label-md transition-colors"
                >
                  {club.status === 'request' ? 'Request to join' : 'Join club'}
                </button>
              )}

              <button
                type="button"
                onClick={() => onNavigate('club-detail', { clubId: club.id })}
                className="text-light-primary font-label text-label-md hover:underline"
              >
                {club.status === 'joined' ? 'Open community →' : 'Details →'}
              </button>
            </footer>
          </article>
        ))}
      </section>
    </main>
  );
}

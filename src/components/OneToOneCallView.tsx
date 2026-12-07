import { useEffect, useState } from 'react';
import { Avatar } from './Avatar';

interface OneToOneCallViewProps {
  targetName: string;
  targetAvatar?: string;
  localUserName: string;
  localUserAvatar?: string;
  initialVideo: boolean;
  onEndCall: () => void;
}

export function OneToOneCallView({
  targetName,
  targetAvatar,
  localUserName,
  localUserAvatar,
  initialVideo,
  onEndCall,
}: OneToOneCallViewProps) {
  // Start at 04:18 (258 seconds) to match the Stitch reference design, ticking up live
  const [elapsedSeconds, setElapsedSeconds] = useState(258);
  const [micMuted, setMicMuted] = useState(false);
  const [cameraOn, setCameraOn] = useState(initialVideo);

  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const minutes = String(Math.floor(elapsedSeconds / 60)).padStart(2, '0');
  const seconds = String(elapsedSeconds % 60).padStart(2, '0');
  const initials = targetName
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  return (
    <div className="min-h-screen bg-navy-900 text-on-navy-900 font-body antialiased flex flex-col">
      <main className="min-h-screen flex flex-col justify-between p-gutter-lg max-w-6xl w-full mx-auto gap-gutter-lg">
        {/* Top Call Status Bar */}
        <header className="flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <span className="font-title text-title-md text-on-navy-900">{targetName}</span>
            <span className="px-2.5 py-0.5 rounded-full bg-navy-800 text-ice-200 font-label text-label-md tabular-nums">
              {minutes}:{seconds} • Connected
            </span>
          </div>
          <span className="px-3 py-1 rounded-full bg-navy-800 text-ice-200 font-label text-label-md">
            One-to-one call
          </span>
        </header>

        {/* Focused Remote Video / Audio-Only Stage + Local Preview */}
        <section className="relative flex-1 bg-navy-800 border border-light-primary rounded-lg flex flex-col items-center justify-center p-gutter-xl gap-gutter-md min-h-96">
          <Avatar
            src={targetAvatar}
            name={targetName}
            initials={initials}
            className="w-28 h-28 rounded-full object-cover border-4 border-sky-400"
            fallbackClassName="w-28 h-28 rounded-full bg-navy-900 border-4 border-sky-400 text-on-navy-900 flex items-center justify-center font-headline text-headline-lg"
          />
          <div className="text-center flex flex-col gap-1">
            <h1 className="font-headline text-headline-md text-on-navy-900">{targetName}</h1>
            <p className="font-body text-body-sm text-ice-200">
              {micMuted ? 'Microphone muted' : 'Audio active'} • {cameraOn ? 'Camera on' : 'Camera off'}
            </p>
          </div>

          {/* Local Preview Inset */}
          <div className="absolute bottom-4 right-4 w-40 h-28 rounded-md bg-navy-900 border border-sky-400 flex flex-col items-center justify-center gap-1 p-2">
            <Avatar
              src={localUserAvatar}
              name={localUserName}
              initials="AC"
              className="w-10 h-10 rounded-full object-cover"
              fallbackClassName="w-10 h-10 rounded-full bg-navy-800 text-on-navy-900 flex items-center justify-center font-title text-title-sm"
            />
            <span className="font-label text-label-md text-ice-200">
              You ({cameraOn ? 'Video on' : 'Preview'})
            </span>
          </div>
        </section>

        {/* Call Control Bar (One-to-One Only: Mic, Camera, End Call) */}
        <footer className="flex items-center justify-center gap-gutter-md pb-gutter-md">
          <button
            type="button"
            onClick={() => setMicMuted((m) => !m)}
            aria-label={micMuted ? 'Unmute microphone' : 'Mute microphone'}
            className={`inline-flex items-center justify-center w-12 h-12 rounded-full transition-colors duration-state-change ${
              micMuted
                ? 'bg-danger text-on-danger'
                : 'bg-navy-800 hover:bg-light-primary text-on-navy-900'
            }`}
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              {micMuted ? 'mic_off' : 'mic'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCameraOn((c) => !c)}
            aria-label={cameraOn ? 'Turn off camera' : 'Turn on camera'}
            className={`inline-flex items-center justify-center w-12 h-12 rounded-full transition-colors duration-state-change ${
              cameraOn
                ? 'bg-light-primary text-light-on-primary'
                : 'bg-navy-800 hover:bg-light-primary text-on-navy-900'
            }`}
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              {cameraOn ? 'videocam' : 'videocam_off'}
            </span>
          </button>

          <button
            type="button"
            onClick={onEndCall}
            aria-label="End call"
            className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg h-12 rounded-full bg-danger text-on-danger hover:opacity-90 font-label text-label-lg transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              call_end
            </span>
            <span>End call</span>
          </button>
        </footer>
      </main>
    </div>
  );
}

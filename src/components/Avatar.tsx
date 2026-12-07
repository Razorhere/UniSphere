import { useState } from 'react';

interface AvatarProps {
  src?: string;
  name: string;
  initials: string;
  className?: string;
  fallbackClassName?: string;
}

export function Avatar({
  src,
  name,
  initials,
  className = 'w-9 h-9 rounded-full object-cover border border-light-outline-variant shrink-0',
  fallbackClassName = 'w-9 h-9 rounded-full bg-soft-blue border border-light-outline-variant text-navy-900 flex items-center justify-center font-title text-title-sm shrink-0',
}: AvatarProps) {
  const [errored, setErrored] = useState(false);

  if (!src || errored) {
    return (
      <div className={fallbackClassName} aria-label={name}>
        <span>{initials}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setErrored(true)}
      className={className}
    />
  );
}

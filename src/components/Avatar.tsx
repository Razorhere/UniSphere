import { useState } from 'react';

interface AvatarProps {
  src?: string;
  name: string;
  initials: string;
  className?: string;
  fallbackClassName?: string;
}

export function sanitizeHttpsImageUrl(rawUrl?: string): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 500) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function Avatar({
  src,
  name,
  initials,
  className = 'w-9 h-9 rounded-full object-cover border border-light-outline-variant shrink-0',
  fallbackClassName = 'w-9 h-9 rounded-full bg-soft-blue border border-light-outline-variant text-navy-900 flex items-center justify-center font-title text-title-sm shrink-0',
}: AvatarProps) {
  const [errored, setErrored] = useState(false);
  const safeSrc = sanitizeHttpsImageUrl(src);

  if (!safeSrc || errored) {
    return (
      <div className={fallbackClassName} aria-label={name}>
        <span>{initials}</span>
      </div>
    );
  }

  return (
    <img
      src={safeSrc}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setErrored(true)}
      className={className}
    />
  );
}

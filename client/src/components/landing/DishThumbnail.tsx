interface DishThumbnailProps {
  dishKey: string;
  alt: string;
  size?: 'sm' | 'md';
}

export function DishThumbnail({ dishKey, alt, size = 'md' }: DishThumbnailProps) {
  const dims = size === 'sm' ? 'h-11 w-11 rounded-lg' : 'h-14 w-14 rounded-xl';

  const variantMap: Record<string, { bg: string; accent: string; ring: string }> = {
    'paneer-tikka': {
      bg: 'rgba(226, 202, 216, 0.55)',
      accent: '#C18DB4',
      ring: '#0E1B48',
    },
    'crispy-corn': {
      bg: 'rgba(135, 167, 208, 0.28)',
      accent: '#87A7D0',
      ring: '#27425D',
    },
    'butter-chicken': {
      bg: 'rgba(193, 141, 180, 0.25)',
      accent: '#27425D',
      ring: '#0E1B48',
    },
    'dal-makhani': {
      bg: 'rgba(14, 27, 72, 0.1)',
      accent: '#0E1B48',
      ring: '#87A7D0',
    },
    'garlic-naan': {
      bg: 'rgba(226, 202, 216, 0.4)',
      accent: '#87A7D0',
      ring: '#27425D',
    },
    'masala-chai': {
      bg: 'rgba(135, 167, 208, 0.25)',
      accent: '#C18DB4',
      ring: '#0E1B48',
    },
  };

  const theme = variantMap[dishKey] || variantMap['paneer-tikka'];

  return (
    <div
      className={`${dims} shrink-0 flex items-center justify-center overflow-hidden`}
      style={{
        backgroundColor: theme.bg,
        border: '1px solid rgba(14, 27, 72, 0.1)',
      }}
      role="img"
      aria-label={alt}
    >
      <svg viewBox="0 0 48 48" className="h-9 w-9" fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="16" fill="#FFFFFF" stroke={theme.ring} strokeWidth="2" />
        <circle cx="24" cy="24" r="11" fill={theme.accent} fillOpacity="0.28" />
        {dishKey === 'masala-chai' ? (
          <>
            <rect x="17" y="19" width="12" height="11" rx="3" fill={theme.ring} />
            <path d="M29 21h2.5a2.5 2.5 0 0 1 0 5H29" stroke={theme.ring} strokeWidth="2" />
            <path d="M20 15c0-1.5 1.5-2 1.5-3M25 15c0-1.5 1.5-2 1.5-3" stroke={theme.accent} strokeWidth="1.8" strokeLinecap="round" />
          </>
        ) : dishKey === 'garlic-naan' ? (
          <>
            <path d="M16 28c2-8 14-12 17-7 2 4-5 11-12 11-3 0-6-1.5-5-4Z" fill={theme.ring} fillOpacity="0.85" />
            <circle cx="23" cy="24" r="1.3" fill="#FFFFFF" />
            <circle cx="27" cy="22" r="1.2" fill="#FFFFFF" />
          </>
        ) : (
          <>
            <circle cx="20" cy="22" r="3" fill={theme.ring} />
            <circle cx="27" cy="21" r="2.6" fill={theme.accent} />
            <circle cx="23" cy="27" r="2.8" fill={theme.ring} fillOpacity="0.85" />
            <path d="M17 18c2-1.5 5-2 7-1" stroke={theme.ring} strokeWidth="1.5" strokeLinecap="round" />
          </>
        )}
      </svg>
    </div>
  );
}

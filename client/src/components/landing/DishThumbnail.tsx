interface DishThumbnailProps {
  dishKey: string;
  alt: string;
  size?: 'sm' | 'md';
}

export function DishThumbnail({ dishKey, alt, size = 'md' }: DishThumbnailProps) {
  const dims = size === 'sm' ? 'h-11 w-11 rounded-lg' : 'h-14 w-14 rounded-xl';

  const variantMap: Record<string, { bg: string; accent: string; ring: string }> = {
    'paneer-tikka': {
      bg: 'rgba(191, 137, 127, 0.24)',
      accent: '#BF897F',
      ring: '#3A3D3A',
    },
    'crispy-corn': {
      bg: 'rgba(218, 194, 178, 0.45)',
      accent: '#707B6D',
      ring: '#3A3D3A',
    },
    'butter-chicken': {
      bg: 'rgba(191, 137, 127, 0.22)',
      accent: '#BF897F',
      ring: '#3A3D3A',
    },
    'dal-makhani': {
      bg: 'rgba(112, 123, 109, 0.16)',
      accent: '#3A3D3A',
      ring: '#707B6D',
    },
    'garlic-naan': {
      bg: 'rgba(218, 194, 178, 0.4)',
      accent: '#BF897F',
      ring: '#3A3D3A',
    },
    'masala-chai': {
      bg: 'rgba(112, 123, 109, 0.18)',
      accent: '#BF897F',
      ring: '#3A3D3A',
    },
  };

  const theme = variantMap[dishKey] || variantMap['paneer-tikka'];

  return (
    <div
      className={`${dims} shrink-0 flex items-center justify-center overflow-hidden`}
      style={{
        backgroundColor: theme.bg,
        border: '1px solid rgba(218, 194, 178, 0.85)',
      }}
      role="img"
      aria-label={alt}
    >
      <svg viewBox="0 0 48 48" className="h-9 w-9" fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="16" fill="#FBF8EC" stroke={theme.ring} strokeWidth="2" />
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
            <circle cx="23" cy="24" r="1.3" fill="#FBF8EC" />
            <circle cx="27" cy="22" r="1.2" fill="#FBF8EC" />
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

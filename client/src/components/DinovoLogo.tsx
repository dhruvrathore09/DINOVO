interface DinovoLogoProps {
  variant?: 'dark' | 'light';
  size?: 'sm' | 'md';
}

export function DinovoLogo({ variant = 'dark', size = 'md' }: DinovoLogoProps) {
  const isLight = variant === 'light';
  const iconDims = size === 'sm' ? 'h-9 w-[44px]' : 'h-11 w-[52px]';
  const textSize = size === 'sm' ? 'text-lg' : 'text-[22px]';

  const dFill = isLight ? '#FFFFFF' : '#0E1B48';
  const accentStroke = isLight ? '#0E1F2F' : '#0E1B48';

  return (
    <span className="inline-flex items-center gap-1.5 select-none">
      <svg
        viewBox="8 7 110 89"
        className={`${iconDims} shrink-0 block -translate-y-0.5`}
        fill="none"
        aria-hidden="true"
      >
        {/* Upper D-body with centered 4-prong fork cutout, hugging closely above the swoop */}
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M27 22C24.5 22 23 23.8 23 26.5V77.5C47 70.5 74 58 94.5 41.5C85 27 67 22 46 22H27ZM42 34.5C42 33.2 43.3 32.7 44.1 33.8L44.8 46.2H48V33.8C48 32.6 50.2 32.6 50.2 33.8V46.2H53.8V33.8C53.8 32.6 56 32.6 56 33.8V46.2H59.2L59.9 33.8C60.7 32.7 62 33.2 62 34.5V49.2C62 54.2 58 57.6 54.2 58.6L55 68.5C52.2 69.8 49.8 70.8 47.6 71.5L48.4 58.6C44.4 57.6 42 54.2 42 49.2V34.5Z"
          fill={dFill}
        />

        {/* Lower-right D-curve hugging closely beneath the orbital swoop */}
        <path
          d="M31 92C56 92 84.5 81.5 97.5 63C100.2 59.2 101 54.2 100.2 49.2C79 66.5 52.5 80.5 31 92Z"
          fill={dFill}
        />

        {/* Dusty Mauve Orbital Swoop with tight uniform separation */}
        <path
          d="M22 79C10.5 85 8 90.8 14.5 92.4C31.5 96.2 71.5 76.2 97 54.8C109 44.6 111 36.2 99.5 36.2C96.8 36.2 95.8 37.4 98 38.3C104 40.8 102 46.8 91.2 54.5C67 71.8 32 86.2 19.5 84.8C15 84.3 17.5 82 22 79Z"
          fill="#C18DB4"
          stroke={accentStroke}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />

        {/* Dusty Mauve 4-Point Sparkle Star */}
        <path
          d="M104 9L107.2 18.6L116.8 21.8L107.2 25L104 34.6L100.8 25L91.2 21.8L100.8 18.6L104 9Z"
          fill="#C18DB4"
          stroke={accentStroke}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>

      <span
        className={`${textSize} font-display font-extrabold tracking-[0.05em] leading-none`}
        style={{ color: isLight ? 'var(--dinovo-white)' : 'var(--dinovo-navy)' }}
      >
        DINOVO
      </span>
    </span>
  );
}

import { Link } from 'react-router-dom';
import { ArrowRight, Check, Lock, Sparkles } from 'lucide-react';

interface ProLockGateProps {
  title: string;
  description: string;
  features?: string[];
  compact?: boolean;
  ctaLabel?: string;
}

export function ProLockGate({
  title,
  description,
  features,
  compact = false,
  ctaLabel = 'Upgrade to Dinovo Pro',
}: ProLockGateProps) {
  return (
    <div
      className={`rounded-2xl bg-[#FBF8EC] ${compact ? 'p-5' : 'p-7 sm:p-9'} space-y-5`}
      style={{
        border: '1.5px solid #BF897F',
        boxShadow: '0 18px 38px -24px rgba(191, 137, 127, 0.35)',
      }}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2 max-w-xl">
          <div className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wider bg-[#BF897F]/18 text-[#3A3D3A]">
            <Lock className="h-3 w-3 text-[#BF897F]" />
            Dinovo Pro Feature
          </div>
          <h2
            className={`font-bold ${compact ? 'text-base' : 'text-xl sm:text-2xl font-fraunces'}`}
            style={{ color: '#3A3D3A' }}
          >
            {title}
          </h2>
          <p className="text-xs sm:text-sm leading-relaxed" style={{ color: '#707B6D' }}>
            {description}
          </p>
        </div>

        <Link
          to="/dashboard/upgrade"
          className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs sm:text-sm font-semibold transition-transform hover:-translate-y-0.5 shrink-0"
          style={{
            backgroundColor: '#3A3D3A',
            color: '#F7F2E0',
          }}
        >
          <Sparkles className="h-3.5 w-3.5 text-[#BF897F]" />
          {ctaLabel}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {features && features.length > 0 && (
        <ul
          className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-4 text-xs"
          style={{ borderTop: '1px solid #DAC2B2', color: '#3A3D3A' }}
        >
          {features.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#BF897F]/20 text-[#3A3D3A]">
                <Check className="h-2.5 w-2.5" />
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

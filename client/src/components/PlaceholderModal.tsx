import { useEffect } from 'react';
import { ArrowRight, CalendarClock, X } from 'lucide-react';

export interface PlaceholderContext {
  title: string;
  subtitle: string;
  details: string;
  phaseNote: string;
}

interface PlaceholderModalProps {
  context: PlaceholderContext | null;
  onClose: () => void;
  onExploreDemo: () => void;
}

export function PlaceholderModal({ context, onClose, onExploreDemo }: PlaceholderModalProps) {
  useEffect(() => {
    if (!context) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [context, onClose]);

  if (!context) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(14, 27, 72, 0.56)', backdropFilter: 'blur(4px)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="placeholder-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white p-6 sm:p-7 shadow-2xl"
        style={{ border: '1px solid var(--dinovo-border)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span
              className="h-9 w-9 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'rgba(226, 202, 216, 0.45)',
                color: 'var(--dinovo-navy)',
              }}
            >
              <CalendarClock className="h-4 w-4" />
            </span>
            <div>
              <p
                className="text-[11px] font-semibold uppercase tracking-wider"
                style={{ color: 'var(--dinovo-mauve)' }}
              >
                {context.phaseNote}
              </p>
              <h3
                id="placeholder-modal-title"
                className="text-lg font-bold"
                style={{ color: 'var(--dinovo-navy)' }}
              >
                {context.title}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg cursor-pointer hover:bg-slate-100"
            style={{ color: 'var(--dinovo-slate-blue)' }}
            aria-label="Close dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-4 text-sm font-medium" style={{ color: 'var(--dinovo-navy)' }}>
          {context.subtitle}
        </p>
        <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--dinovo-slate-blue)' }}>
          {context.details}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
            style={{
              border: '1px solid var(--dinovo-border-strong)',
              color: 'var(--dinovo-navy)',
            }}
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onExploreDemo();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: 'var(--dinovo-navy)',
              color: 'var(--dinovo-white)',
            }}
          >
            Explore Interactive Demo
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

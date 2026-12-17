interface PlaceholderModulePageProps {
  title: string;
  description: string;
}

export function PlaceholderModulePage({ title, description }: PlaceholderModulePageProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold" style={{ color: 'var(--dinovo-navy)' }}>
          {title}
        </h1>
        <span
          className="rounded-full px-3 py-1 text-xs font-semibold"
          style={{
            backgroundColor: 'rgba(191, 137, 127, 0.22)',
            color: 'var(--dinovo-navy)',
          }}
        >
          Planned Module — Not Yet Implemented
        </span>
      </div>

      <div
        className="rounded-xl bg-[#FBF8EC] p-6"
        style={{ border: '1px solid var(--dinovo-border)' }}
      >
        <p className="text-sm" style={{ color: 'var(--dinovo-slate-blue)' }}>
          {description}
        </p>
        <p className="text-xs mt-3" style={{ color: 'var(--dinovo-slate-blue)' }}>
          Phase 2 establishes authentication, restaurant ownership, tenant isolation, dashboard
          navigation, and ordering mode settings. This module will be added in its dedicated
          development phase.
        </p>
      </div>
    </div>
  );
}

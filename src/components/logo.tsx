export function LogoMark({ className = "size-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="14" className="fill-navy-soft" />
      <path d="M36 8 16 36h13l-3 20 22-30H34z" className="fill-cyan" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      <span className="font-display text-lg font-bold tracking-tight">
        XYNERGIX <span className="text-cyan">CI</span>
      </span>
    </span>
  );
}

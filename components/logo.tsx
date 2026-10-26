// Inline copy of public/brand/logo.svg so the tile can follow the color scheme.
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={className}>
      <rect width="64" height="64" rx="15" className="fill-[#171717] dark:fill-[#262626]" />
      <g fill="none" strokeLinecap="round" strokeWidth={5.5}>
        <path d="M28 27.8 49.5 17" stroke="#fb7185" />
        <path d="M28.5 32h21" stroke="#38bdf8" />
        <path d="M28 36.2 49.5 47" stroke="#34d399" />
      </g>
      <circle cx="19.5" cy="32" r="5.5" fill="none" stroke="#fafaf9" strokeWidth={4.5} />
    </svg>
  );
}

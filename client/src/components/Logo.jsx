// Swish wordmark: sage rounded square with a swoosh, plus the name.
export default function Logo({ light = false, size = 32 }) {
  return (
    <span className="inline-flex items-center gap-2">
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
        <rect width="64" height="64" rx="16" fill="#5E8B7E" />
        <path d="M16 40c8 8 24 8 30-4 4-8-4-14-14-12-8 2-8 10 2 10 10 0 14-6 14-6" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      </svg>
      <span className={`text-[20px] font-bold ${light ? 'text-white' : 'text-ink-900'}`}>Swish</span>
    </span>
  );
}

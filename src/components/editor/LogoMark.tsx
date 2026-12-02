export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="approximate-accent" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#fbbf24" />
          <stop offset="1" stopColor="#ea580c" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill="#18181b" stroke="#3f3f46" strokeWidth="1" />
      <path
        d="M9 23 L16 8 L23 23"
        stroke="url(#approximate-accent)"
        strokeWidth="2.5"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12.5 18.5 H19.5"
        stroke="url(#approximate-accent)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path d="M24 6.5 l0.9 1.9 1.9 0.9 -1.9 0.9 -0.9 1.9 -0.9 -1.9 -1.9 -0.9 1.9 -0.9 z" fill="#fbbf24" />
    </svg>
  )
}

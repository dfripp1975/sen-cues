/**
 * EventToolbox mark: an open toolbox whose handle doubles as calendar
 * binder rings, with an event checkmark inside. Works on light and dark.
 */
export function LogoMark({ size = 32, dark = false, className = '' }: { size?: number; dark?: boolean; className?: string }) {
  const body = dark ? '#2DD4BF' : '#101E30';
  const check = dark ? '#101E30' : '#2DD4BF';
  const ring = dark ? '#5EEAD4' : '#0D9488';
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-hidden="true" className={className}>
      <path d="M17 12V9.5A3.5 3.5 0 0 1 20.5 6h7A3.5 3.5 0 0 1 31 9.5V12" fill="none" stroke={ring} strokeWidth="3.2" strokeLinecap="round" />
      <rect x="5" y="12" width="38" height="31" rx="8" fill={body} />
      <rect x="5" y="12" width="38" height="8" rx="4" fill={ring} opacity="0.9" />
      <circle cx="15" cy="16" r="1.8" fill={body} />
      <circle cx="33" cy="16" r="1.8" fill={body} />
      <path d="M15.5 31.5l5.5 5.5 11.5-12" fill="none" stroke={check} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ dark = false, compact = false, className = '' }: { dark?: boolean; compact?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoMark size={compact ? 28 : 32} dark={dark} />
      <span className={`text-lg font-extrabold tracking-tight ${dark ? 'text-white' : 'text-midnight'}`}>
        Event<span className={dark ? 'text-turquoise' : 'text-turquoise-dark'}>Toolbox</span>
      </span>
    </span>
  );
}

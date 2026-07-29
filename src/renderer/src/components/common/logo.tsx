// The Q-Thera motif: one continuous line that reads as a Q and a session
// waveform. Used in the sidebar, loaders and empty states.
export function QTheraLogo({ size = 34, light = false }: { size?: number; light?: boolean }) {
  const stroke = light ? '#FFFFFF' : '#5B3FD6'
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden role="img">
      <circle cx="20" cy="20" r="14" stroke={stroke} strokeWidth="3" opacity="0.9" />
      <path
        d="M8 20 q4 -8 7 0 t7 0 t7 6"
        stroke={stroke}
        strokeWidth="2.5"
        strokeLinecap="round"
        fill="none"
      />
      <path d="M26 26 L34 34" stroke={stroke} strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

export function QTheraWordmark({ light = false }: { light?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <QTheraLogo light={light} />
      <span className={`text-lg font-bold ${light ? 'text-white' : 'text-ink-heading'}`}>
        Q-Thera
      </span>
    </div>
  )
}

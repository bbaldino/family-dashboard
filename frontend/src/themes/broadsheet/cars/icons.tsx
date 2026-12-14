import type { ReactNode } from 'react'

/** The car controls lucide has no drawing for — windscreen and rear-window
 *  defrost, the steering wheel, a car seat, a car door — in lucide's own 24-box, stroke
 *  and caps so they sit beside its icons. */
function Icon({ size, children }: { size: number; children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

export function FrontDefrostIcon({ size = 24 }: { size?: number }) {
  return (
    <Icon size={size}>
      <path d="M3 19c4-6 14-6 18 0" />
      <path d="M8 4c-1 2 1 3 0 5M12 3c-1 2 1 3 0 5M16 4c-1 2 1 3 0 5" />
    </Icon>
  )
}

export function RearDefrostIcon({ size = 24 }: { size?: number }) {
  return (
    <Icon size={size}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M7 10h10M7 14h10" />
    </Icon>
  )
}

export function WheelIcon({ size = 24 }: { size?: number }) {
  return (
    <Icon size={size}>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="2" />
      <path d="M3 12h7M14 12h7M12 14v7" />
    </Icon>
  )
}

export function SeatIcon({ size = 24 }: { size?: number }) {
  return (
    <Icon size={size}>
      <path d="M7 3v10h10l2 8M7 13l-2 8M9 3h2v8" />
    </Icon>
  )
}

/** A car's front door from the side: the window, and the handle. */
export function CarDoorIcon({ size = 24 }: { size?: number }) {
  return (
    <Icon size={size}>
      <path d="M4 21V11l5-7h11v17z" />
      <path d="M7 11l3.5-4.5H17V11z" />
      <path d="M14 14.5h3" />
    </Icon>
  )
}

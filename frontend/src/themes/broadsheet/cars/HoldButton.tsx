import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'

/** How long a hold takes to count. Long enough that a brush or a tap does
 *  nothing; short enough not to feel like a wait. */
export const HOLD_MS = 1500

/**
 * A button that acts only when held. Pressing fills it left to right over
 * `HOLD_MS`; letting go early drains it and nothing is sent. For the things
 * a kitchen wall shouldn't do on a stray touch — starting a car, unlocking
 * one.
 *
 * The label is drawn twice — once on the button, once inside the fill, in
 * the fill's own colours — so it reads across the edge as the fill passes
 * under it.
 */
export function HoldButton({
  onHold,
  label,
  ariaLabel,
  disabled = false,
  height,
  color,
  onColor,
  style,
}: {
  onHold: () => void
  label: ReactNode
  ariaLabel: string
  disabled?: boolean
  height: number
  /** The outline, label and fill colour. */
  color: string
  /** The label's colour where the fill has reached it. */
  onColor: string
  style?: CSSProperties
}) {
  const [holding, setHolding] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const release = () => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
    setHolding(false)
  }

  const press = () => {
    if (disabled || timer.current) return
    setHolding(true)
    timer.current = setTimeout(() => {
      timer.current = null
      setHolding(false)
      onHold()
    }, HOLD_MS)
  }

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )

  const labelRow: CSSProperties = {
    position: 'absolute',
    inset: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  }

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      disabled={disabled}
      onPointerDown={press}
      onPointerUp={release}
      onPointerLeave={release}
      onPointerCancel={release}
      // A long press on Android opens the context menu and selects text.
      onContextMenu={(e) => e.preventDefault()}
      style={{
        all: 'unset',
        position: 'relative',
        boxSizing: 'border-box',
        height,
        border: `2px solid ${color}`,
        color,
        overflow: 'hidden',
        cursor: disabled ? 'default' : 'pointer',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        touchAction: 'none',
        opacity: disabled ? 0.45 : 1,
        ...style,
      }}
    >
      <span style={labelRow}>{label}</span>
      <span
        data-testid="hold-fill"
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background: color,
          color: onColor,
          clipPath: holding ? 'inset(0 0 0 0)' : 'inset(0 100% 0 0)',
          transition: holding ? `clip-path ${HOLD_MS}ms linear` : 'clip-path 180ms ease-out',
        }}
      >
        <span style={labelRow}>{label}</span>
      </span>
    </button>
  )
}

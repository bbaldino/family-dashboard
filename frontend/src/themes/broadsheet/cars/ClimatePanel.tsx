import type { CSSProperties, ReactNode } from 'react'
import { Flame, Snowflake } from 'lucide-react'
import {
  nextSeatLevel,
  type ClimateMode,
  type ClimateSettings,
  type RunTime,
  type SeatLevel,
} from '@/integrations/cars'
import { FrontDefrostIcon, RearDefrostIcon, SeatIcon, WheelIcon } from './icons'

const monoLabel: CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 10.5,
  letterSpacing: '0.22em',
  textTransform: 'uppercase',
  color: 'var(--ink-muted)',
}

const CONTROL_HEIGHT = 52

const bare: CSSProperties = { all: 'unset', boxSizing: 'border-box', cursor: 'pointer' }

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={monoLabel}>{label}</div>
      {children}
    </div>
  )
}

function ModeSwitch({ mode, onChange }: { mode: ClimateMode; onChange: (m: ClimateMode) => void }) {
  const option = (value: ClimateMode, label: string, icon: ReactNode) => {
    const on = mode === value
    return (
      <button
        type="button"
        aria-pressed={on}
        onClick={() => onChange(value)}
        style={{
          ...bare,
          height: '100%',
          padding: '0 26px',
          display: 'flex',
          alignItems: 'center',
          gap: 9,
          fontFamily: 'var(--font-mono)',
          fontSize: 13,
          letterSpacing: '0.16em',
          textTransform: 'uppercase',
          background: on ? 'var(--ink)' : 'transparent',
          color: on ? 'var(--paper)' : 'var(--ink)',
        }}
      >
        {icon}
        {label}
      </button>
    )
  }
  return (
    <div style={{ display: 'flex', height: CONTROL_HEIGHT, border: '1.5px solid var(--ink)' }}>
      {option('warm', 'Warm', <Flame size={17} />)}
      {option('cool', 'Cool', <Snowflake size={17} />)}
    </div>
  )
}

function Stepper({
  value,
  unit,
  label,
  onStep,
  min,
  max,
}: {
  value: number
  unit: ReactNode
  label: string
  onStep: (next: number) => void
  min: number
  max: number
}) {
  const step = (by: number) => (
    <button
      type="button"
      aria-label={`${by < 0 ? 'Lower' : 'Raise'} ${label}`}
      disabled={by < 0 ? value <= min : value >= max}
      onClick={() => onStep(Math.min(max, Math.max(min, value + by)))}
      style={{
        ...bare,
        width: 46,
        height: '100%',
        display: 'grid',
        placeItems: 'center',
        fontSize: 24,
        opacity: (by < 0 ? value <= min : value >= max) ? 0.3 : 1,
      }}
    >
      {by < 0 ? '−' : '+'}
    </button>
  )
  return (
    <div
      style={{
        display: 'flex',
        height: CONTROL_HEIGHT,
        border: '1.5px solid var(--ink)',
        background: 'var(--paper)',
      }}
    >
      {step(-1)}
      <div
        aria-label={label}
        style={{
          width: 84,
          display: 'grid',
          placeItems: 'center',
          borderLeft: '1px solid var(--rule-faint)',
          borderRight: '1px solid var(--rule-faint)',
          fontFamily: 'var(--font-display)',
          fontSize: 28,
          fontWeight: 500,
        }}
      >
        <span>
          {value}
          {unit}
        </span>
      </div>
      {step(1)}
    </div>
  )
}

/** The Accord's run time: Honda's, not ours to set. Same footprint as the
 *  Santa Fe's stepper so the two panels line up. */
function FixedRunTime({ minutes }: { minutes: number }) {
  return (
    <div
      aria-label="Run time"
      style={{
        width: 178,
        height: CONTROL_HEIGHT,
        boxSizing: 'border-box',
        border: '1.5px solid var(--rule-faint)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        color: 'var(--ink-muted)',
      }}
    >
      <span style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 500 }}>
        {minutes}m
      </span>
      <span style={{ ...monoLabel, fontSize: 9.5, letterSpacing: '0.12em' }}>set by car</span>
    </div>
  )
}

function Tile({
  icon,
  label,
  state,
  on,
  onPress,
}: {
  icon: ReactNode
  label: string
  state: ReactNode
  on: boolean
  onPress: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label}
      onClick={onPress}
      style={{
        ...bare,
        height: 96,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 7,
        border: `1px solid ${on ? 'var(--ink)' : 'var(--rule-faint)'}`,
        background: on ? 'var(--ink)' : 'var(--paper)',
        color: on ? 'var(--paper)' : 'var(--ink-muted)',
      }}
    >
      {icon}
      <span
        style={{
          fontFamily: 'var(--font-mono)',
          fontSize: 11.5,
          letterSpacing: '0.14em',
          textTransform: 'uppercase',
        }}
      >
        {label}
      </span>
      <span
        style={{
          fontFamily: 'var(--font-mono)',
          fontSize: 10,
          letterSpacing: '0.12em',
          textTransform: 'uppercase',
          display: 'flex',
          alignItems: 'center',
          gap: 4,
          height: 10,
          color: on ? '#e9a48f' : undefined,
        }}
      >
        {state}
      </span>
    </button>
  )
}

/** "Heat ●●○" — the level as filled dots, so it reads at a glance. */
function SeatState({ mode, level }: { mode: ClimateMode; level: SeatLevel }) {
  if (level === 0) return <>Off</>
  return (
    <>
      {mode === 'warm' ? 'Heat' : 'Cool'}&nbsp;
      {[1, 2, 3].map((n) => (
        <span
          key={n}
          style={{
            width: 7,
            height: 7,
            borderRadius: 7,
            border: '1px solid currentColor',
            background: n <= level ? 'currentColor' : 'transparent',
          }}
        />
      ))}
    </>
  )
}

const onOff = (on: boolean) => (on ? 'On' : 'Off')

function Group({
  label,
  columns,
  children,
}: {
  label: string
  columns: number
  children: ReactNode
}) {
  return (
    <div>
      <div style={{ ...monoLabel, marginBottom: 8 }}>{label}</div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${columns}, 1fr)`, gap: 8 }}>
        {children}
      </div>
    </div>
  )
}

/**
 * What the next remote start asks for. Two tiers: the settings (mode,
 * cabin target, run time) on one row of equal-height controls, then the
 * toggles as one row of identical tiles — the glass, then comfort. Both cars
 * get the same five tiles; the only difference between them is run time,
 * which the Accord shows but can't change.
 */
export function ClimatePanel({
  mode,
  onModeChange,
  settings,
  onChange,
  tempRange,
  runTime,
}: {
  mode: ClimateMode
  onModeChange: (mode: ClimateMode) => void
  settings: ClimateSettings
  onChange: (change: Partial<ClimateSettings>) => void
  tempRange: { min: number; max: number }
  runTime: RunTime
}) {
  return (
    <div
      style={{
        background: 'rgba(25,21,18,0.06)',
        padding: '16px 18px',
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 14 }}>
        <Field label="Mode">
          <ModeSwitch mode={mode} onChange={onModeChange} />
        </Field>
        <div style={{ marginLeft: 'auto' }}>
          <Field label="Cabin to">
            <Stepper
              label="Cabin temperature"
              value={settings.tempF}
              unit="°"
              min={tempRange.min}
              max={tempRange.max}
              onStep={(tempF) => onChange({ tempF })}
            />
          </Field>
        </div>
        <Field label="Run for">
          {runTime.adjustable ? (
            <Stepper
              label="Run time"
              value={settings.runMinutes}
              unit={<span style={{ fontSize: 15 }}>m</span>}
              min={runTime.min}
              max={runTime.max}
              onStep={(runMinutes) => onChange({ runMinutes })}
            />
          ) : (
            <FixedRunTime minutes={runTime.minutes} />
          )}
        </Field>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 3fr', gap: 18 }}>
        <Group label="Glass" columns={2}>
          <Tile
            icon={<FrontDefrostIcon size={26} />}
            label="Front"
            state={onOff(settings.frontDefrost)}
            on={settings.frontDefrost}
            onPress={() => onChange({ frontDefrost: !settings.frontDefrost })}
          />
          <Tile
            icon={<RearDefrostIcon size={26} />}
            label="Rear"
            state={onOff(settings.rearDefrost)}
            on={settings.rearDefrost}
            onPress={() => onChange({ rearDefrost: !settings.rearDefrost })}
          />
        </Group>
        <Group label="Comfort" columns={3}>
          <Tile
            icon={<WheelIcon size={26} />}
            label="Wheel"
            state={onOff(settings.wheel)}
            on={settings.wheel}
            onPress={() => onChange({ wheel: !settings.wheel })}
          />
          <Tile
            icon={<SeatIcon size={26} />}
            label="Driver"
            state={<SeatState mode={mode} level={settings.driverSeat} />}
            on={settings.driverSeat > 0}
            onPress={() => onChange({ driverSeat: nextSeatLevel(settings.driverSeat) })}
          />
          <Tile
            icon={<SeatIcon size={26} />}
            label="Passenger"
            state={<SeatState mode={mode} level={settings.passengerSeat} />}
            on={settings.passengerSeat > 0}
            onPress={() => onChange({ passengerSeat: nextSeatLevel(settings.passengerSeat) })}
          />
        </Group>
      </div>
    </div>
  )
}

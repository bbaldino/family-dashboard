import type { CSSProperties, ReactNode } from 'react'
import { Power, RotateCw } from 'lucide-react'
import type { CarControl, Reading } from '@/integrations/cars'
import { ClimatePanel } from './ClimatePanel'
import { HoldButton } from './HoldButton'
import { CarDoorIcon } from './icons'
import { clockTime, isStale, minutesLeft, updatedText } from './car-text'
import { useClimateSettings } from './useClimateSettings'

const mono: CSSProperties = {
  fontFamily: 'var(--font-mono)',
  textTransform: 'uppercase',
}

const BAR_HEIGHT = 96

function CarHead({ car, now }: { car: CarControl; now: Date }) {
  const { view, pending } = car
  const stale = view.updatedAt !== null && isStale(view.updatedAt, now)
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
      <div>
        <div style={{ ...mono, fontSize: 11, letterSpacing: '0.22em', color: 'var(--rust)' }}>
          {view.maker}
        </div>
        <h2
          className="m-0"
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 42,
            fontWeight: 500,
            lineHeight: 1,
            marginTop: 4,
          }}
        >
          {view.name}
        </h2>
        <div
          style={{
            ...mono,
            fontSize: 11.5,
            letterSpacing: '0.12em',
            color: 'var(--ink-muted)',
            marginTop: 8,
            display: 'flex',
            alignItems: 'center',
          }}
        >
          {view.year}
          {view.odometerMiles !== null &&
            ` · ${Math.round(view.odometerMiles).toLocaleString('en-US')} mi`}
          {' · '}
          <span style={{ color: stale ? 'var(--rust)' : undefined, marginLeft: '0.5em' }}>
            {view.updatedAt ? `updated ${updatedText(view.updatedAt, now)}` : 'not heard from yet'}
          </span>
          <button
            type="button"
            onClick={car.refresh}
            disabled={pending !== null}
            style={{
              all: 'unset',
              cursor: 'pointer',
              marginLeft: 12,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              color: 'var(--ink)',
              borderBottom: '1px solid var(--ink)',
              opacity: pending !== null && pending !== 'refresh' ? 0.4 : 1,
            }}
          >
            <RotateCw size={11} />
            {pending === 'refresh' ? 'refreshing…' : 'refresh'}
          </button>
        </div>
      </div>
      <LockControl car={car} />
    </div>
  )
}

/** The car's door locks — named as doors, with a door, so it can't be read
 *  as locking the screen. Lock is a tap; unlock is a hold, like the start —
 *  an unlocked car is the one thing here worse than a running one. */
function LockControl({ car }: { car: CarControl }) {
  const { view, pending } = car
  const box: CSSProperties = {
    ...mono,
    width: 230,
    fontSize: 13,
    letterSpacing: '0.16em',
  }
  const caption = (text: string) => (
    <div
      style={{
        ...mono,
        fontSize: 9,
        letterSpacing: '0.16em',
        color: 'var(--ink-muted)',
        textAlign: 'center',
        marginTop: 5,
      }}
    >
      {text}
    </div>
  )

  if (pending === 'lock' || pending === 'unlock') {
    return (
      <div>
        <div
          style={{
            ...box,
            height: 56,
            boxSizing: 'border-box',
            border: '1.5px solid var(--rule-faint)',
            display: 'grid',
            placeItems: 'center',
            color: 'var(--ink-muted)',
          }}
        >
          {pending === 'lock' ? 'Locking doors…' : 'Unlocking doors…'}
        </div>
        {caption('Waiting on the car')}
      </div>
    )
  }

  if (view.locked === true) {
    return (
      <div>
        <HoldButton
          ariaLabel={`Hold to unlock the ${view.shortName}’s doors`}
          onHold={car.unlock}
          disabled={pending !== null}
          height={56}
          color="var(--ink)"
          onColor="var(--paper)"
          style={box}
          label={
            <>
              <CarDoorIcon size={22} />
              Doors locked
            </>
          }
        />
        {caption('Hold to unlock the doors')}
      </div>
    )
  }

  return (
    <div>
      <button
        type="button"
        aria-label={`Lock the ${view.shortName}’s doors`}
        onClick={car.lock}
        disabled={pending !== null}
        style={{
          all: 'unset',
          ...box,
          boxSizing: 'border-box',
          height: 56,
          cursor: 'pointer',
          border: `2px solid ${view.locked === false ? 'var(--rust)' : 'var(--ink)'}`,
          color: view.locked === false ? 'var(--rust)' : 'var(--ink)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
        }}
      >
        <CarDoorIcon size={22} />
        {view.locked === false ? 'Doors unlocked' : 'Lock doors'}
      </button>
      {caption('Tap to lock the doors')}
    </div>
  )
}

function Fuel({ percent, range }: { percent: number | null; range: number | null }) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'auto 1fr',
        gap: 28,
        alignItems: 'end',
        borderTop: '1px solid var(--ink)',
        paddingTop: 14,
      }}
    >
      <div
        style={{
          fontFamily: 'var(--font-display)',
          fontSize: 92,
          lineHeight: 0.85,
          fontWeight: 500,
        }}
      >
        {percent === null ? '—' : Math.round(percent)}
        <span style={{ fontSize: 40 }}>%</span>
      </div>
      <div>
        <div style={{ fontFamily: 'var(--font-display)', fontStyle: 'italic', fontSize: 24 }}>
          {range === null ? 'Range unknown' : `${Math.round(range)} miles of range`}
        </div>
        <div
          role="meter"
          aria-label="Fuel"
          aria-valuenow={percent ?? undefined}
          aria-valuemin={0}
          aria-valuemax={100}
          style={{
            position: 'relative',
            height: 16,
            border: '1.5px solid var(--ink)',
            margin: '12px 0 6px',
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: '0 auto 0 0',
              width: `${Math.min(100, Math.max(0, percent ?? 0))}%`,
              background: percent !== null && percent <= 15 ? 'var(--rust)' : 'var(--ink)',
            }}
          />
          {[25, 50, 75].map((tick) => (
            <div
              key={tick}
              style={{
                position: 'absolute',
                top: -1,
                bottom: -1,
                left: `${tick}%`,
                width: 1,
                background: 'var(--paper)',
              }}
            />
          ))}
        </div>
        <div
          style={{
            ...mono,
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 10.5,
            color: 'var(--ink-muted)',
          }}
        >
          <span>E</span>
          <span>¼</span>
          <span>½</span>
          <span>¾</span>
          <span>F</span>
        </div>
      </div>
    </div>
  )
}

function Readings({ readings }: { readings: Reading[] }) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${readings.length}, 1fr)`,
        borderTop: '1px solid var(--rule-faint)',
        borderBottom: '1px solid var(--rule-faint)',
      }}
    >
      {readings.map((r, i) => (
        <div
          key={r.label}
          style={{
            padding: i === 0 ? '10px 0' : '10px 0 10px 14px',
            borderLeft: i === 0 ? undefined : '1px solid var(--rule-faint)',
          }}
        >
          <div
            style={{ ...mono, fontSize: 11, letterSpacing: '0.22em', color: 'var(--ink-muted)' }}
          >
            {r.label}
          </div>
          <div
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 21,
              marginTop: 4,
              color:
                r.value === null
                  ? 'var(--ink-muted)'
                  : r.tone === 'ok'
                    ? 'var(--forest)'
                    : r.tone === 'warn'
                      ? 'var(--rust)'
                      : 'var(--ink)',
            }}
          >
            {r.value ?? '—'}
            {r.value !== null && r.unit && (
              <small
                style={{
                  ...mono,
                  fontSize: 11,
                  letterSpacing: '0.06em',
                  color: 'var(--ink-muted)',
                  marginLeft: 4,
                }}
              >
                {r.unit}
              </small>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}

function Band({
  kicker,
  text,
  muted = false,
  action,
}: {
  kicker: ReactNode
  text: ReactNode
  muted?: boolean
  action?: ReactNode
}) {
  return (
    <div
      role="status"
      style={{
        height: BAR_HEIGHT,
        display: 'grid',
        gridTemplateColumns: action ? '1fr auto' : '1fr',
        background: muted ? 'var(--ink-muted)' : 'var(--ink)',
        color: 'var(--paper)',
      }}
    >
      <div
        style={{
          padding: '0 22px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 4,
        }}
      >
        <div style={{ ...mono, fontSize: 11, letterSpacing: '0.16em', color: '#d9cfbf' }}>
          {kicker}
        </div>
        <div style={{ fontFamily: 'var(--font-display)', fontStyle: 'italic', fontSize: 26 }}>
          {text}
        </div>
      </div>
      {action}
    </div>
  )
}

/**
 * The bottom of the column: hold to start; then, while the command is out,
 * what it's waiting for; then, while the car runs, how long it has left and
 * a Stop. Stop is a plain tap — stopping is never the dangerous direction.
 */
function StartBar({
  car,
  now,
  onStart,
  target,
  mode,
  runMinutes,
}: {
  car: CarControl
  now: Date
  onStart: () => void
  target: number
  mode: 'warm' | 'cool'
  runMinutes: number
}) {
  const { view, pending, lastStart } = car

  if (pending === 'start') {
    return (
      <Band
        muted
        kicker="Sent to the car"
        text={
          <>
            Starting the {view.shortName}…{' '}
            <span style={{ fontSize: 16 }}>this can take up to a minute</span>
          </>
        }
      />
    )
  }

  if (pending === 'stop') {
    return <Band kicker="Sent to the car" text={`Stopping the ${view.shortName}…`} />
  }

  const stopButton = (
    <button
      type="button"
      onClick={car.stop}
      disabled={pending !== null}
      style={{
        all: 'unset',
        cursor: 'pointer',
        width: 170,
        borderLeft: '1px solid #4a423b',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        ...mono,
        fontSize: 15,
        letterSpacing: '0.2em',
      }}
    >
      <Power size={18} />
      Stop
    </button>
  )

  if (view.running) {
    const startedAt = view.runningSince ?? (lastStart ? new Date(lastStart.at) : null)
    const minutes =
      lastStart?.minutes ?? (view.runTime.adjustable ? runMinutes : view.runTime.minutes)
    const left = startedAt ? minutesLeft(startedAt, minutes, now) : null
    // Nothing polls the car, so "running" stays until someone refreshes —
    // past its run time, say what's likely rather than count on.
    if (startedAt && left === null) {
      return (
        <Band
          muted
          kicker={`Last seen running · started ${clockTime(startedAt)}`}
          text={
            <>
              It should have shut off by now{' '}
              <span style={{ fontSize: 16 }}>· refresh to check</span>
            </>
          }
          action={stopButton}
        />
      )
    }
    return (
      <Band
        kicker={
          <>
            <span
              className="doorbell-ring-pulse"
              style={{ display: 'inline-block', marginRight: 8, verticalAlign: 'middle' }}
            />
            Running{startedAt && ` · started ${clockTime(startedAt)}`}
          </>
        }
        text={`${mode === 'warm' ? 'Warming' : 'Cooling'} to ${target}°${
          left !== null ? ` · about ${left} min left` : ''
        }`}
        action={stopButton}
      />
    )
  }

  // The start went through but the car hasn't reported itself running yet —
  // say so, rather than drop back to the start button as if nothing happened.
  if (lastStart && minutesLeft(new Date(lastStart.at), lastStart.minutes, now) !== null) {
    return (
      <Band
        kicker={`Started · ${clockTime(new Date(lastStart.at))}`}
        text={
          <>
            The {view.shortName} took the start{' '}
            <span style={{ fontSize: 16 }}>· waiting for the car to say it’s running</span>
          </>
        }
        action={stopButton}
      />
    )
  }

  return (
    <HoldButton
      ariaLabel={`Hold to start the ${view.shortName}`}
      onHold={onStart}
      disabled={pending !== null}
      height={BAR_HEIGHT}
      color="var(--rust)"
      onColor="var(--paper)"
      style={{ display: 'block', width: '100%' }}
      label={
        <>
          <Power size={26} />
          <span style={{ ...mono, fontSize: 17, letterSpacing: '0.2em' }}>
            Hold to start {view.shortName}
          </span>
          <span
            style={{
              ...mono,
              position: 'absolute',
              right: 20,
              fontSize: 11,
              letterSpacing: '0.12em',
            }}
          >
            engine + climate
          </span>
        </>
      }
    />
  )
}

/** One car, top to bottom: who and how fresh, fuel, the status line, the
 *  climate for the next start, and the start itself. */
export function CarColumn({
  car,
  now,
  divided,
}: {
  car: CarControl
  now: Date
  divided?: boolean
}) {
  const { mode, setMode, settings, update } = useClimateSettings(car.view.id)
  const runMinutes = car.view.runTime.adjustable ? settings.runMinutes : car.view.runTime.minutes

  return (
    <section
      aria-label={car.view.name}
      style={{
        padding: '22px 56px 20px',
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        minHeight: 0,
        borderLeft: divided ? '1px solid var(--ink)' : undefined,
      }}
    >
      <CarHead car={car} now={now} />
      <Fuel percent={car.view.fuelPercent} range={car.view.rangeMiles} />
      <Readings readings={car.view.readings} />
      <ClimatePanel
        mode={mode}
        onModeChange={setMode}
        settings={settings}
        onChange={update}
        tempRange={car.view.tempRange}
        runTime={car.view.runTime}
      />
      <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
        {car.error && (
          <div
            role="alert"
            style={{
              fontFamily: 'var(--font-display)',
              fontStyle: 'italic',
              fontSize: 16,
              color: 'var(--rust)',
            }}
          >
            {car.error}
          </div>
        )}
        <StartBar
          car={car}
          now={now}
          onStart={() => car.start(mode, settings, runMinutes)}
          target={settings.tempF}
          mode={mode}
          runMinutes={runMinutes}
        />
      </div>
    </section>
  )
}

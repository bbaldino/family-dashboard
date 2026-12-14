import { RotateCw } from 'lucide-react'
import { useCar, useCarEntities } from '@/integrations/cars'
import { CarColumn } from '@/themes/broadsheet/cars/CarColumn'
import { useNow } from '@/themes/broadsheet/home/useNow'
import { MastheadFrame } from '@/themes/broadsheet/ui/MastheadFrame'
import { mastheadKickerStyle, mastheadNumeralStyle } from '@/themes/broadsheet/ui/masthead-styles'

/**
 * The Garage: both cars side by side — fuel at a glance, then a press-and-
 * hold remote start for each.
 *
 * Nothing here polls the cars. What's shown is what each car last told Home
 * Assistant, with how long ago; waking a car for fresh numbers costs its 12V
 * battery, so that happens when someone taps refresh, and once after a
 * command while the car is awake anyway.
 */
export function Cars() {
  const now = useNow()
  const entities = useCarEntities()
  const santaFe = useCar('santaFe', entities)
  const accord = useCar('accord', entities)
  const busy = santaFe.pending !== null || accord.pending !== null

  return (
    <div
      data-testid="broadsheet-cars"
      className="broadsheet-root w-[1600px] h-full flex flex-col"
      style={{ paddingBottom: 64 }}
    >
      <MastheadFrame
        padding="16px 56px 12px"
        left={null}
        center={
          <h1 className="m-0" style={mastheadNumeralStyle}>
            The Garage
          </h1>
        }
        right={
          <>
            <div style={{ ...mastheadKickerStyle, textAlign: 'right' }}>Checked when you ask</div>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                santaFe.refresh()
                accord.refresh()
              }}
              style={{
                all: 'unset',
                cursor: 'pointer',
                marginTop: 4,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
                border: '1px solid var(--ink)',
                padding: '8px 14px',
                fontFamily: 'var(--font-mono)',
                fontSize: 12,
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                opacity: busy ? 0.45 : 1,
              }}
            >
              <RotateCw size={14} />
              Refresh both
            </button>
          </>
        }
      />
      <div className="flex-1 min-h-0 grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <CarColumn car={santaFe} now={now} />
        <CarColumn car={accord} now={now} divided />
      </div>
    </div>
  )
}

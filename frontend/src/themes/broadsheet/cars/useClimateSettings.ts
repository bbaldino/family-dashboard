import { useState } from 'react'
import {
  defaultSettings,
  seasonMode,
  type CarId,
  type ClimateMode,
  type ClimateSettings,
} from '@/integrations/cars'

type SettingsByMode = Record<ClimateMode, ClimateSettings>

const storageKey = (car: CarId) => `cars.climate.${car}`

/** The last settings used per mode, from this tablet. Lost storage just means
 *  the defaults again. */
function load(car: CarId): SettingsByMode {
  const defaults = { warm: defaultSettings('warm'), cool: defaultSettings('cool') }
  try {
    const raw = localStorage.getItem(storageKey(car))
    if (!raw) return defaults
    const saved = JSON.parse(raw) as Partial<SettingsByMode>
    return {
      warm: { ...defaults.warm, ...saved.warm },
      cool: { ...defaults.cool, ...saved.cool },
    }
  } catch {
    return defaults
  }
}

function save(car: CarId, settings: SettingsByMode) {
  try {
    localStorage.setItem(storageKey(car), JSON.stringify(settings))
  } catch {
    /* storage unavailable — the settings still hold for this visit */
  }
}

/**
 * One car's climate choices. The page opens in the season's mode, and each
 * mode keeps its own settings — switching to Cool brings back the cooling
 * setup rather than a cold cabin with the seat heaters on.
 */
export function useClimateSettings(car: CarId) {
  const [mode, setMode] = useState<ClimateMode>(() => seasonMode(new Date()))
  const [byMode, setByMode] = useState<SettingsByMode>(() => load(car))

  const update = (change: Partial<ClimateSettings>) => {
    setByMode((current) => {
      const next = { ...current, [mode]: { ...current[mode], ...change } }
      save(car, next)
      return next
    })
  }

  return { mode, setMode, settings: byMode[mode], update }
}

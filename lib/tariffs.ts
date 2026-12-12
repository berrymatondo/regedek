// Grille tarifaire enregistrée (navigateur) : modifiable par les profils autorisés, appliquée à toute la plateforme.
import { applyTariffGrid, defaultTariffGrid, type TariffSetting } from '@/lib/report-data'
import { refreshModules } from '@/lib/module-data'

export const TARIFF_KEY = 'regedek-tariffs'
/** Profils autorisés à modifier la grille tarifaire. */
export const TARIFF_EDITORS = ['commercial', 'direction']
export const canEditTariffs = (profileId: string) => TARIFF_EDITORS.includes(profileId)

export const FEE_MIN = 0.5
export const FEE_MAX = 100
export const RECOVERY_MIN = 1
export const RECOVERY_MAX = 100

export type TariffState = { grid: TariffSetting[]; updatedAt: string | null; updatedBy: string | null }
export const defaultTariffState: TariffState = { grid: defaultTariffGrid, updatedAt: null, updatedBy: null }

const valid = (g: TariffSetting) => Number.isFinite(g.fee) && g.fee >= FEE_MIN && g.fee <= FEE_MAX && Number.isFinite(g.recovery) && g.recovery >= RECOVERY_MIN && g.recovery <= RECOVERY_MAX

export function loadTariffs(): TariffState {
  try {
    const stored = JSON.parse(window.localStorage.getItem(TARIFF_KEY) ?? 'null') as TariffState | null
    if (!stored || !Array.isArray(stored.grid)) return defaultTariffState
    const grid = defaultTariffGrid.map((d) => {
      const s = stored.grid.find((g) => g.offer === d.offer)
      return s && valid(s) ? { offer: d.offer, fee: s.fee, recovery: s.recovery } : d
    })
    return { grid, updatedAt: stored.updatedAt ?? null, updatedBy: stored.updatedBy ?? null }
  } catch {
    return defaultTariffState
  }
}

export function saveTariffs(state: TariffState) {
  if (state.updatedAt) window.localStorage.setItem(TARIFF_KEY, JSON.stringify(state))
  else window.localStorage.removeItem(TARIFF_KEY)
}

/** Applique la grille à la source de données puis reconstruit les pages modules. */
export function applyTariffState(state: TariffState) {
  applyTariffGrid(state.grid)
  refreshModules()
}

export const isDefaultGrid = (grid: TariffSetting[]) => grid.every((g) => {
  const d = defaultTariffGrid.find((x) => x.offer === g.offer)!
  return d.fee === g.fee && d.recovery === g.recovery
})

export const validateTariff = (g: TariffSetting) => valid(g)

// Conversion USD → CDF. Toutes les données de référence sont exprimées en USD ;
// l'affichage en CDF applique le taux de change défini dans la page Paramètres.

/** Cours officiel publié par la Banque Centrale du Congo (marché officiel des changes). */
export const BCC_REFERENCE = {
  rate: 2259.44,
  date: '2026-12-14',
  label: 'Banque Centrale du Congo — marché officiel des changes',
  url: 'https://www.bcc.cd/marche-des-changes/cours-de-change',
}

export type Currency = 'USD' | 'CDF'
export type FxSettings = { rate: number; source: 'bcc' | 'manual'; updatedAt: string; currency: Currency }
export type FxHistoryEntry = { rate: number; source: 'bcc' | 'manual'; at: string }

export const FX_KEY = 'regedek-fx'
const FX_HISTORY_KEY = 'regedek-fx-history'

export const defaultFx: FxSettings = { rate: BCC_REFERENCE.rate, source: 'bcc', updatedAt: `${BCC_REFERENCE.date}T00:00:00.000Z`, currency: 'USD' }

/** Bornes de saisie : protège contre une faute de frappe (ex. 22,59 au lieu de 2 259). */
export const RATE_MIN = 100
export const RATE_MAX = 100000

export function loadFx(): FxSettings {
  try {
    const stored = JSON.parse(window.localStorage.getItem(FX_KEY) ?? 'null') as Partial<FxSettings> | null
    if (!stored || typeof stored.rate !== 'number' || stored.rate < RATE_MIN || stored.rate > RATE_MAX) return defaultFx
    return { ...defaultFx, ...stored, currency: stored.currency === 'CDF' ? 'CDF' : 'USD' }
  } catch { return defaultFx }
}

export function saveFx(fx: FxSettings, previous?: FxSettings) {
  try {
    window.localStorage.setItem(FX_KEY, JSON.stringify(fx))
    if (previous && previous.rate !== fx.rate) {
      const history = loadFxHistory()
      window.localStorage.setItem(FX_HISTORY_KEY, JSON.stringify([{ rate: fx.rate, source: fx.source, at: fx.updatedAt }, ...history].slice(0, 10)))
    }
  } catch { /* stockage indisponible : le réglage reste valable pour la session */ }
}

export function loadFxHistory(): FxHistoryEntry[] {
  try { return JSON.parse(window.localStorage.getItem(FX_HISTORY_KEY) ?? '[]') as FxHistoryEntry[] } catch { return [] }
}

export const fxFactor = (currency: string, rate: number) => (currency === 'CDF' ? rate : 1)

const plain = (value: string) => value.replace(/[  ]/g, ' ')
export const formatRate = (rate: number) => plain(rate.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 4 }))
const formatInt = (value: number) => plain(Math.round(value).toLocaleString('fr-FR'))

/** Montant compact : 3,21 Md / 45,2 M (utilisé quand la valeur d'origine était déjà compacte). */
function compact(value: number) {
  const abs = Math.abs(value)
  if (abs >= 1e9) return `${plain((value / 1e9).toLocaleString('fr-FR', { maximumFractionDigits: 2 }))} Md`
  if (abs >= 1e6) return `${plain((value / 1e6).toLocaleString('fr-FR', { maximumFractionDigits: 2 }))} M`
  return formatInt(value)
}

/**
 * Convertit les montants « … USD » d'un libellé dans la devise d'affichage.
 * Ex. « +2 300 USD » → « +5 196 712 CDF », « 1,65 M USD » → « 3,73 Md CDF ».
 * `compactAbove` : seuil (en CDF) à partir duquel le montant est abrégé (cartes d'indicateurs).
 */
export function convertMoneyText(text: string, currency: string, rate: number, compactAbove = Infinity) {
  if (currency !== 'CDF') return text
  return text.replace(/([+−-]?)(\d[\d   ]*(?:,\d+)?)\s*(M\s)?USD/g, (_, sign: string, num: string, mega: string | undefined) => {
    const value = Number(num.replace(/[   ]/g, '').replace(',', '.')) * (mega ? 1e6 : 1) * rate
    return `${sign}${mega || Math.abs(value) >= compactAbove ? compact(value) : formatInt(value)} CDF`
  })
}

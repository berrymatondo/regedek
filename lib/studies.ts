// Études de rentabilité enregistrées dans le navigateur (création, ouverture, modification, suppression).
import { defaultStudy, studySite, type StudyInput } from '@/lib/study'

export type StudyMeta = { id: string; name: string; commune: string; area: string; operator: string; start: string }
export type SavedStudy = { meta: StudyMeta; input: StudyInput; savedAt: string }

export const STUDIES_KEY = 'regedek-studies'
export const defaultMeta: StudyMeta = { id: studySite.id, name: `Rentabilité — ${studySite.id}`, commune: studySite.commune, area: studySite.area, operator: studySite.operator, start: studySite.start }
export const defaultSavedStudy: SavedStudy = { meta: defaultMeta, input: defaultStudy, savedAt: '' }

export function loadStudies(): SavedStudy[] {
  try {
    const list = JSON.parse(window.localStorage.getItem(STUDIES_KEY) ?? '[]') as SavedStudy[]
    return Array.isArray(list) ? list.filter((s) => s?.meta?.id && s?.input) : []
  } catch { return [] }
}

/** Enregistre (ou remplace, à identifiant égal) une étude ; la plus récente en tête. */
export function saveStudy(study: SavedStudy): SavedStudy[] {
  const list = [study, ...loadStudies().filter((s) => s.meta.id !== study.meta.id)].slice(0, 30)
  window.localStorage.setItem(STUDIES_KEY, JSON.stringify(list))
  return list
}

export function deleteStudy(id: string): SavedStudy[] {
  const list = loadStudies().filter((s) => s.meta.id !== id)
  window.localStorage.setItem(STUDIES_KEY, JSON.stringify(list))
  return list
}

const prefix = (commune: string) => commune.replace(/^La\s+/i, '').normalize('NFD').replace(/[̀-ͯ]/g, '').slice(0, 3).toUpperCase() || 'PT'
/** Propose un identifiant libre du type « LEM-013 » pour une commune. */
export function suggestId(commune: string, taken: string[]) {
  const p = prefix(commune)
  for (let n = 13; n < 1000; n++) { const id = `${p}-${String(n).padStart(3, '0')}`; if (!taken.includes(id)) return id }
  return `${p}-${Date.now() % 1000}`
}

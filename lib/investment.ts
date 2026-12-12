// Plan d'investissement du programme de déploiement (valeurs fictives, en USD).
// Le programme finance les nouveaux points de collecte : chaque point suit le modèle de la simulation (Simulations & études).
// L'analyse est incrémentale : seuls les flux créés par l'investissement sont comptés (le réseau existant n'est pas inclus).
import { computeStudy, defaultStudy } from '@/lib/study'
import { capexBudget, capexItems, territories } from '@/lib/report-data'

export const START_YEAR = 2027
export const HORIZON = 10
/** Calendrier de déploiement : part du CAPEX et des points mis en service chaque année. */
const DEPLOYMENT = [0.6, 0.4]

export type InvestAssumptions = {
  points: number
  capex: number
  households: number
  adoption: number
  fee: number
  recovery: number
  valuation: number
  opex: number
  openingRevenue: number
  revenueGrowth: number
  costInflation: number
  renewalRate: number
  taxRate: number
  depreciationYears: number
  discountRate: number
  grantShare: number
  loanShare: number
  loanRate: number
  loanYears: number
  graceYears: number
  delay: number
  fxLoss: number
  fxYears: number
}

export const defaultInvest: InvestAssumptions = {
  points: territories.reduce((t, c) => t + c.newPoints, 0),
  capex: capexBudget,
  households: defaultStudy.households,
  adoption: defaultStudy.adoption,
  fee: defaultStudy.fee,
  recovery: defaultStudy.recovery,
  valuation: defaultStudy.otherRevenue,
  opex: defaultStudy.opex,
  openingRevenue: 75,
  revenueGrowth: 3,
  costInflation: 4,
  renewalRate: 5,
  taxRate: 30,
  depreciationYears: 8,
  discountRate: 14,
  grantShare: 20,
  loanShare: 40,
  loanRate: 9,
  loanYears: 7,
  graceYears: 2,
  delay: 0,
  fxLoss: 0,
  fxYears: 0,
}

export type FieldDef = { key: keyof InvestAssumptions; label: string; unit: string; min: number; max: number; step: number; money?: boolean; hint?: string }
export const investFields: { group: string; fields: FieldDef[] }[] = [
  { group: 'Programme', fields: [
    { key: 'points', label: 'Nouveaux points', unit: 'points', min: 1, max: 400, step: 1, hint: 'Points à créer (Territoires & zones)' },
    { key: 'capex', label: 'Investissement total', unit: 'USD', min: 10000, max: 50000000, step: 10000, money: true, hint: 'Budget de la page Investissements' },
    { key: 'delay', label: 'Retard de déploiement', unit: 'an(s)', min: 0, max: 3, step: 1 },
  ] },
  { group: 'Exploitation d’un point', fields: [
    { key: 'households', label: 'Ménages accessibles', unit: 'ménages', min: 100, max: 20000, step: 50 },
    { key: 'adoption', label: 'Taux d’adhésion', unit: '%', min: 1, max: 100, step: 1 },
    { key: 'fee', label: 'Forfait mensuel', unit: 'USD', min: 0.5, max: 100, step: 0.5, money: true },
    { key: 'recovery', label: 'Taux de recouvrement', unit: '%', min: 1, max: 100, step: 1 },
    { key: 'valuation', label: 'Valorisation nette / mois', unit: 'USD', min: 0, max: 100000, step: 50, money: true },
    { key: 'opex', label: 'Charges / mois', unit: 'USD', min: 0, max: 100000, step: 50, money: true },
    { key: 'openingRevenue', label: 'Recettes l’année d’ouverture', unit: '%', min: 10, max: 100, step: 5, hint: 'Montée en charge (6 mois d’exploitation)' },
  ] },
  { group: 'Croissance & fiscalité', fields: [
    { key: 'revenueGrowth', label: 'Indexation des forfaits', unit: '% / an', min: -10, max: 30, step: 0.5 },
    { key: 'costInflation', label: 'Inflation des charges', unit: '% / an', min: -10, max: 30, step: 0.5 },
    { key: 'renewalRate', label: 'Renouvellement des équipements', unit: '% CAPEX / an', min: 0, max: 30, step: 0.5, hint: 'À partir de la 4e année' },
    { key: 'taxRate', label: 'Impôt sur les bénéfices', unit: '%', min: 0, max: 60, step: 1 },
    { key: 'depreciationYears', label: 'Durée d’amortissement', unit: 'ans', min: 1, max: 20, step: 1 },
    { key: 'discountRate', label: 'Taux d’actualisation', unit: '%', min: 1, max: 40, step: 0.5, hint: 'Rendement exigé, prime de risque RDC incluse' },
  ] },
  { group: 'Financement', fields: [
    { key: 'grantShare', label: 'Subvention', unit: '% CAPEX', min: 0, max: 100, step: 5 },
    { key: 'loanShare', label: 'Prêt', unit: '% CAPEX', min: 0, max: 100, step: 5 },
    { key: 'loanRate', label: 'Taux du prêt', unit: '%', min: 0, max: 30, step: 0.5 },
    { key: 'loanYears', label: 'Durée du prêt', unit: 'ans', min: 1, max: 10, step: 1 },
    { key: 'graceYears', label: 'Différé de remboursement', unit: 'ans', min: 0, max: 5, step: 1 },
  ] },
]

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))
export function sanitizeInvest(a: Partial<InvestAssumptions>): InvestAssumptions {
  const out = { ...defaultInvest }
  for (const { fields } of investFields) for (const f of fields) {
    const v = Number(a[f.key])
    if (Number.isFinite(v)) out[f.key] = clamp(v, f.min, f.max)
  }
  if (out.grantShare + out.loanShare > 100) out.loanShare = 100 - out.grantShare
  out.graceYears = Math.min(out.graceYears, out.loanYears - 1)
  return out
}

export type YearRow = {
  year: number
  pointsOpen: number
  revenue: number
  charges: number
  ebitda: number
  depreciation: number
  tax: number
  capex: number
  renewal: number
  fcf: number
  cumulative: number
  discounted: number
  grant: number
  loanDraw: number
  equity: number
  interest: number
  principal: number
  debtService: number
  cfads: number
  dscr: number | null
  equityFlow: number
}

export type InvestResult = {
  rows: YearRow[]
  npv: number
  irr: number | null
  equityIrr: number | null
  payback: number | null
  discountedPayback: number | null
  peakFunding: number
  minDscr: number | null
  avgDscr: number | null
  totalCapex: number
  grant: number
  loan: number
  equity: number
  pointMonthly: { revenue: number; opex: number; result: number; subscribers: number }
}

export function npvOf(flows: number[], rate: number) {
  return flows.reduce((s, f, i) => s + f / (1 + rate) ** (i + 1), 0)
}
export function irrOf(flows: number[]): number | null {
  const f = (r: number) => flows.reduce((s, v, i) => s + v / (1 + r) ** (i + 1), 0)
  let lo = -0.95, hi = 5
  if (f(lo) * f(hi) > 0) return null
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2
    if (f(lo) * f(mid) <= 0) hi = mid; else lo = mid
  }
  return ((lo + hi) / 2) * 100
}
const paybackOf = (flows: number[]) => {
  let cum = 0
  for (let i = 0; i < flows.length; i++) {
    const prev = cum
    cum += flows[i]
    if (cum >= 0 && prev < 0) return i + (-prev / flows[i])
  }
  return null
}

export function computeInvestment(a: InvestAssumptions): InvestResult {
  const point = computeStudy({ ...defaultStudy, households: a.households, adoption: a.adoption, fee: a.fee, recovery: a.recovery, otherRevenue: a.valuation, opex: a.opex })
  const opened = DEPLOYMENT.map((s, i) => (i === DEPLOYMENT.length - 1 ? a.points - Math.round(a.points * DEPLOYMENT[0]) : Math.round(a.points * s)))
  const totalLoan = a.capex * a.loanShare / 100
  const repayStart = a.delay + 1 + a.graceYears // première année de remboursement (1-indexée)
  const repayYears = Math.max(1, a.loanYears - a.graceYears)
  const depSchedule: number[] = Array(HORIZON + 1).fill(0)
  let cumCapex = 0, cum = 0, outstanding = 0, lossU = 0, lossL = 0, cumOpen = 0
  const rows: YearRow[] = []
  for (let y = 1; y <= HORIZON; y++) {
    const d = y - 1 - a.delay // indice dans le calendrier de déploiement
    const share = d >= 0 && d < DEPLOYMENT.length ? DEPLOYMENT[d] : 0
    const newPts = d >= 0 && d < opened.length ? opened[d] : 0
    const capex = a.capex * share
    // Points ouverts les années précédentes : année pleine ; points ouverts cette année : 6 mois à montée en charge.
    const fullPts = cumOpen
    cumOpen += newPts
    const g = (1 + a.revenueGrowth / 100) ** (y - 1), inf = (1 + a.costInflation / 100) ** (y - 1)
    const fx = y <= a.fxYears ? 1 - a.fxLoss / 100 : 1
    const yearRevenue = (point.collected * fx + a.valuation) * 12 * g
    const revenue = fullPts * yearRevenue + newPts * yearRevenue * 0.5 * (a.openingRevenue / 100)
    const charges = (fullPts + newPts * 0.5) * a.opex * 12 * inf
    const ebitda = revenue - charges
    const renewal = y >= 4 + a.delay ? cumCapex * a.renewalRate / 100 : 0
    cumCapex += capex
    for (const amount of [capex, renewal]) for (let k = y; k < Math.min(HORIZON + 1, y + a.depreciationYears); k++) depSchedule[k] += amount / a.depreciationYears
    const depreciation = depSchedule[y]
    // Impôt avec report des pertes : vue projet (sans intérêts) et vue financée (après intérêts).
    const taxable = (base: number, loss: number) => { const t = base - loss; return t > 0 ? { tax: t * a.taxRate / 100, loss: 0 } : { tax: 0, loss: -t } }
    const u = taxable(ebitda - depreciation, lossU); lossU = u.loss
    const loanDraw = capex * a.loanShare / 100
    const interest = (outstanding + loanDraw / 2) * a.loanRate / 100
    outstanding += loanDraw
    const principal = y >= repayStart && outstanding > 0.5 ? Math.min(outstanding, totalLoan / repayYears) : 0
    outstanding -= principal
    const l = taxable(ebitda - depreciation - interest, lossL); lossL = l.loss
    const fcf = ebitda - u.tax - capex - renewal
    cum += fcf
    const grant = capex * a.grantShare / 100
    const equity = capex - grant - loanDraw
    const cfads = ebitda - l.tax - renewal
    const debtService = interest + principal
    rows.push({
      year: START_YEAR + y - 1, pointsOpen: cumOpen, revenue, charges, ebitda, depreciation, tax: u.tax, capex, renewal, fcf, cumulative: cum,
      discounted: fcf / (1 + a.discountRate / 100) ** y, grant, loanDraw, equity, interest, principal, debtService, cfads,
      dscr: principal > 0 ? cfads / debtService : null, equityFlow: -equity + cfads - debtService,
    })
  }
  const flows = rows.map((r) => r.fcf)
  const dscrs = rows.map((r) => r.dscr).filter((v): v is number => v !== null)
  return {
    rows,
    npv: npvOf(flows, a.discountRate / 100),
    irr: irrOf(flows),
    equityIrr: irrOf(rows.map((r) => r.equityFlow)),
    payback: paybackOf(flows),
    discountedPayback: paybackOf(rows.map((r) => r.discounted)),
    peakFunding: -Math.min(0, ...rows.map((r) => r.cumulative)),
    minDscr: dscrs.length ? Math.min(...dscrs) : null,
    avgDscr: dscrs.length ? dscrs.reduce((s, v) => s + v, 0) / dscrs.length : null,
    totalCapex: a.capex,
    grant: a.capex * a.grantShare / 100,
    loan: totalLoan,
    equity: a.capex * (100 - a.grantShare - a.loanShare) / 100,
    pointMonthly: { revenue: point.totalIncome, opex: a.opex, result: point.balance, subscribers: point.projected },
  }
}

/** Utilisation des fonds : postes de la page Investissements, mis à l'échelle du CAPEX saisi. */
export const fundUses = (a: InvestAssumptions) => {
  const k = a.capex / capexBudget
  return capexItems.map((c) => ({ label: c.item, value: c.cost * c.quantity * k }))
}

// ---------- sensibilité ----------
export type Sensitivity = { label: string; lowLabel: string; highLabel: string; low: number; high: number }
type Shock = { label: string; lowLabel: string; highLabel: string; low: (a: InvestAssumptions) => Partial<InvestAssumptions>; high: (a: InvestAssumptions) => Partial<InvestAssumptions> }
const shocks: Shock[] = [
  { label: 'Forfait mensuel', lowLabel: '−20 %', highLabel: '+20 %', low: (a) => ({ fee: a.fee * 0.8 }), high: (a) => ({ fee: a.fee * 1.2 }) },
  { label: 'Taux de recouvrement', lowLabel: '−10 pts', highLabel: '+10 pts', low: (a) => ({ recovery: Math.max(1, a.recovery - 10) }), high: (a) => ({ recovery: Math.min(100, a.recovery + 10) }) },
  { label: 'Taux d’adhésion', lowLabel: '−10 pts', highLabel: '+10 pts', low: (a) => ({ adoption: Math.max(1, a.adoption - 10) }), high: (a) => ({ adoption: Math.min(100, a.adoption + 10) }) },
  { label: 'Charges d’exploitation', lowLabel: '+15 %', highLabel: '−15 %', low: (a) => ({ opex: a.opex * 1.15 }), high: (a) => ({ opex: a.opex * 0.85 }) },
  { label: 'Investissement (CAPEX)', lowLabel: '+25 %', highLabel: '−10 %', low: (a) => ({ capex: a.capex * 1.25 }), high: (a) => ({ capex: a.capex * 0.9 }) },
  { label: 'Valorisation nette', lowLabel: '−50 %', highLabel: '+25 %', low: (a) => ({ valuation: a.valuation * 0.5 }), high: (a) => ({ valuation: a.valuation * 1.25 }) },
  { label: 'Taux d’actualisation', lowLabel: '+3 pts', highLabel: '−3 pts', low: (a) => ({ discountRate: a.discountRate + 3 }), high: (a) => ({ discountRate: Math.max(1, a.discountRate - 3) }) },
  { label: 'Inflation des charges', lowLabel: '+3 pts', highLabel: '−2 pts', low: (a) => ({ costInflation: a.costInflation + 3 }), high: (a) => ({ costInflation: a.costInflation - 2 }) },
  { label: 'Indexation des forfaits', lowLabel: '−3 pts', highLabel: '+2 pts', low: (a) => ({ revenueGrowth: a.revenueGrowth - 3 }), high: (a) => ({ revenueGrowth: a.revenueGrowth + 2 }) },
]
export function sensitivity(a: InvestAssumptions): Sensitivity[] {
  return shocks.map((s) => ({
    label: s.label, lowLabel: s.lowLabel, highLabel: s.highLabel,
    low: computeInvestment({ ...a, ...s.low(a) }).npv,
    high: computeInvestment({ ...a, ...s.high(a) }).npv,
  })).sort((x, y) => Math.abs(y.high - y.low) - Math.abs(x.high - x.low))
}

// ---------- tests de résistance ----------
export type StressResult = { name: string; detail: string; npv: number; irr: number | null; minDscr: number | null; peakFunding: number; verdict: 'Résiste' | 'Sous tension' | 'Rupture' }
const stresses: { name: string; detail: string; apply: (a: InvestAssumptions) => Partial<InvestAssumptions> }[] = [
  { name: 'Chute du recouvrement', detail: 'Recouvrement −20 points (impayés)', apply: (a) => ({ recovery: Math.max(1, a.recovery - 20) }) },
  { name: 'Hausse du carburant', detail: 'Carburant +30 % ≈ charges +10 % (un tiers des charges)', apply: (a) => ({ opex: a.opex * 1.1 }) },
  { name: 'Perte des débouchés', detail: 'Plus aucune recette de PET et de bio-makala', apply: () => ({ valuation: 0 }) },
  { name: 'Dévaluation du franc congolais', detail: 'CDF −25 % non répercuté sur les forfaits pendant 2 ans (abonnements −20 % en USD)', apply: () => ({ fxLoss: 20, fxYears: 2 }) },
  { name: 'Retard de déploiement', detail: 'Mise en service décalée d’un an', apply: (a) => ({ delay: Math.min(3, a.delay + 1) }) },
  { name: 'Dépassement du budget', detail: 'CAPEX +25 %', apply: (a) => ({ capex: a.capex * 1.25 }) },
  { name: 'Gel des tarifs', detail: 'Aucune indexation des forfaits sur 10 ans', apply: () => ({ revenueGrowth: 0 }) },
  { name: 'Scénario combiné', detail: 'Recouvrement −10 pts, charges +10 %, CAPEX +15 %', apply: (a) => ({ recovery: Math.max(1, a.recovery - 10), opex: a.opex * 1.1, capex: a.capex * 1.15 }) },
]
export const DSCR_COVENANT = 1.2
const verdictOf = (npv: number, dscr: number | null): StressResult['verdict'] => (dscr !== null && dscr < 1 ? 'Rupture' : npv >= 0 && (dscr === null || dscr >= DSCR_COVENANT) ? 'Résiste' : 'Sous tension')
export function stressTests(a: InvestAssumptions): StressResult[] {
  return stresses.map((s) => {
    const r = computeInvestment({ ...a, ...s.apply(a) })
    return { name: s.name, detail: s.detail, npv: r.npv, irr: r.irr, minDscr: r.minDscr, peakFunding: r.peakFunding, verdict: verdictOf(r.npv, r.minDscr) }
  })
}
export const baseVerdict = (r: InvestResult) => verdictOf(r.npv, r.minDscr)

// ---------- seuils de rupture ----------
export type Breakpoint = { label: string; unit: string; current: number; threshold: number | null; direction: 'min' | 'max'; money?: boolean; digits: number }
const solve = (f: (x: number) => number, lo: number, hi: number) => {
  let flo = f(lo)
  if (flo * f(hi) > 0) return null
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2, fm = f(mid)
    if (flo * fm <= 0) hi = mid; else { lo = mid; flo = fm }
  }
  return (lo + hi) / 2
}
export function breakpoints(a: InvestAssumptions): Breakpoint[] {
  const npv = (patch: Partial<InvestAssumptions>) => computeInvestment({ ...a, ...patch }).npv
  const dscr = (patch: Partial<InvestAssumptions>) => (computeInvestment({ ...a, ...patch }).minDscr ?? 99) - 1
  return [
    { label: 'Taux de recouvrement minimal', unit: '%', current: a.recovery, threshold: solve((x) => npv({ recovery: x }), 1, 100), direction: 'min', digits: 1 },
    { label: 'Forfait mensuel minimal', unit: 'USD', current: a.fee, threshold: solve((x) => npv({ fee: x }), 0.1, 100), direction: 'min', money: true, digits: 2 },
    { label: 'Taux d’adhésion minimal', unit: '%', current: a.adoption, threshold: solve((x) => npv({ adoption: x }), 1, 100), direction: 'min', digits: 1 },
    { label: 'Charges maximales par point / mois', unit: 'USD', current: a.opex, threshold: solve((x) => npv({ opex: x }), 0, a.opex * 5), direction: 'max', money: true, digits: 0 },
    { label: 'Investissement maximal', unit: 'USD', current: a.capex, threshold: solve((x) => npv({ capex: x }), a.capex * 0.1, a.capex * 5), direction: 'max', money: true, digits: 0 },
    { label: 'Recouvrement minimal pour rembourser le prêt (DSCR = 1)', unit: '%', current: a.recovery, threshold: a.loanShare > 0 ? solve((x) => dscr({ recovery: x }), 1, 100) : null, direction: 'min', digits: 1 },
  ]
}

export const INVEST_KEY = 'regedek-invest'
export function loadInvest(): InvestAssumptions {
  try { return sanitizeInvest(JSON.parse(window.localStorage.getItem(INVEST_KEY) ?? '{}')) } catch { return defaultInvest }
}
export function saveInvest(a: InvestAssumptions) {
  window.localStorage.setItem(INVEST_KEY, JSON.stringify(a))
}

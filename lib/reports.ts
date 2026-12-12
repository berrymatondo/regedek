// Catalogue des rapports et exports CSV enrichis.
import { modules, type ModuleKey } from '@/lib/module-data'
import { computeStudy, convertStudy, convertStudyInput, defaultStudy, studySite, type StudyInput } from '@/lib/study'
import { BCC_REFERENCE, convertMoneyText, formatRate, fxFactor } from '@/lib/currency'
import { breakpoints, computeInvestment, defaultInvest, HORIZON, investFields, sensitivity, START_YEAR, stressTests, type InvestAssumptions } from '@/lib/investment'
import { formatNumber, months, monthlyCosts, monthlyRevenue, networkKpis, palette, performance, topPoints, wasteSplit } from '@/lib/report-data'

/** `rate` : nombre de CDF pour 1 USD, appliqué quand `currency` vaut CDF (les données sources sont en USD). */
export type ReportContext = { currency: string; rate: number; profileName: string; profileRole: string; study?: StudyInput; invest?: InvestAssumptions }

export type ReportId = 'synthese' | 'performance' | 'territoires' | 'modele' | 'valorisation' | 'recettes' | 'etude' | 'investisseur'

export type ReportDefinition = {
  id: ReportId
  title: string
  period: string
  description: string
  color: string
  preview: 'line' | 'bars' | 'hbars' | 'donut' | 'grouped' | 'stacked'
  contents: string[]
  sources: string[]
}

export const reportCatalog: ReportDefinition[] = [
  { id: 'synthese', title: 'Synthèse exécutive', period: 'Jan. — Juin 2026', description: 'Les indicateurs clés du réseau, l’évolution financière, la répartition des déchets et les meilleures performances.', color: palette.green, preview: 'line', contents: ['6 indicateurs', 'Courbe 12 mois', 'Anneau des filières', 'Top points'], sources: ['Tableau de bord'] },
  { id: 'performance', title: 'Performance des points', period: 'Juin 2026', description: 'Capacités, résultats mensuels et statut de chaque point de collecte suivi.', color: palette.teal, preview: 'bars', contents: ['Résultat par point', 'Répartition des statuts', 'Tableau détaillé'], sources: ['Points de collecte', 'Tableau de bord'] },
  { id: 'territoires', title: 'Couverture territoriale', period: 'S1 2026', description: 'Couverture et potentiel des communes pour prioriser le déploiement.', color: palette.moss, preview: 'hbars', contents: ['Couverture par commune', 'Potentiel mensuel', 'Priorités'], sources: ['Territoires & zones'] },
  { id: 'modele', title: 'Modèle économique', period: 'Hypothèses 2026', description: 'Scénarios de croissance, offres tarifaires et plan d’investissement réunis.', color: palette.amber, preview: 'grouped', contents: ['Comparaison des scénarios', 'Recettes par offre', 'CAPEX par poste'], sources: ['Scénarios', 'Tarification', 'Investissements'] },
  { id: 'valorisation', title: 'Valorisation matière', period: 'Juin 2026', description: 'Volumes et recettes nettes par filière de traitement et débouchés associés.', color: palette.sage, preview: 'donut', contents: ['Part du flux', 'Recettes par filière', 'Débouchés'], sources: ['Valorisation'] },
  { id: 'recettes', title: 'Répartition des recettes', period: 'Mensuel', description: 'Affectation des recettes entre collecte, traitement, administration et réserves.', color: palette.dark, preview: 'stacked', contents: ['Barre d’affectation', 'Montants', 'Statuts'], sources: ['Répartition des recettes'] },
  { id: 'etude', title: 'Étude de rentabilité', period: `Point ${studySite.id}`, description: 'L’étude de simulation en cours : hypothèses, résultats, projection et comparaison des scénarios.', color: palette.green, preview: 'grouped', contents: ['Hypothèses', 'Résultats', 'Projection 12 mois', '3 scénarios'], sources: ['Simulations & études'] },
  { id: 'investisseur', title: 'Dossier investisseur', period: `${START_YEAR} — ${START_YEAR + HORIZON - 1}`, description: 'Plan d’investissement sur 10 ans, montage financier, capacité de remboursement, sensibilité, tests de résistance et seuils de rupture.', color: palette.dark, preview: 'bars', contents: ['VAN, TRI, DSCR', 'Plan financier 10 ans', 'Tornado de sensibilité', '8 tests de résistance', 'Seuils de rupture'], sources: ['Plan d’investissement', 'Risques & sensibilité'] },
]

export const findReport = (id: ReportId) => reportCatalog.find((r) => r.id === id)!

/** Convertit les montants « … USD » d'un libellé dans la devise du rapport. */
export const withCurrency = (value: string, ctx: Pick<ReportContext, 'currency' | 'rate'>, compactAbove?: number) => convertMoneyText(value, ctx.currency, ctx.rate, compactAbove)

/** Mention du taux appliqué, reprise dans l'en-tête des PDF et des CSV. */
export const rateNote = (ctx: Pick<ReportContext, 'currency' | 'rate'>) => ctx.currency === 'CDF'
  ? `Montants convertis au taux de ${formatRate(ctx.rate)} CDF pour 1 USD${ctx.rate === BCC_REFERENCE.rate ? ' (cours officiel BCC)' : ' (taux saisi manuellement)'}`
  : 'Montants exprimés en USD'

const generatedAt = () => new Date().toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' }).replace(/[  ]/g, ' ')

export const slug = (value: string) => value.toLocaleLowerCase('fr').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

type CsvSection = { title: string; columns: string[]; rows: (string | number)[][] }

const cell = (value: string | number) => {
  const text = typeof value === 'number' ? String(value).replace('.', ',') : value
  return /[;"\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export function buildCsv(title: string, ctx: ReportContext, sections: CsvSection[]) {
  const lines = [
    ['REGEDEK SmartWaste'], [title], [`Généré le ${generatedAt()}`], [`Profil : ${ctx.profileName} (${ctx.profileRole})`], [`Devise : ${ctx.currency}`], [rateNote(ctx)],
    ['Données fictives de démonstration — à valider avec les équipes REGEDEK'], [],
  ]
  sections.forEach((section) => { lines.push([section.title], section.columns, ...section.rows.map((r) => r.map((v) => (typeof v === 'string' ? withCurrency(v, ctx) : v)) as string[]), []) })
  return lines.map((row) => row.map((v) => cell(v as string | number)).join(';')).join('\r\n')
}

export function downloadText(content: string, filename: string, type = 'text/csv;charset=utf-8') {
  const href = URL.createObjectURL(new Blob([`﻿${content}`], { type }))
  const link = document.createElement('a'); link.href = href; link.download = filename; link.click()
  window.setTimeout(() => URL.revokeObjectURL(href), 1000)
}

const moduleSection = (key: ModuleKey, title?: string): CsvSection => ({ title: title ?? modules[key].title, columns: modules[key].columns, rows: modules[key].rows })

export function reportCsvSections(id: ReportId, ctx: ReportContext): CsvSection[] {
  const c = ctx.currency
  const k = fxFactor(c, ctx.rate)
  const amount = (v: number) => Math.round(v * k)
  const points = topPoints.map(([code, commune, rev, cost, res]) => [code, commune, amount(rev), amount(cost), amount(res)])
  switch (id) {
    case 'synthese': return [
      { title: 'Indicateurs clés', columns: ['Indicateur', 'Valeur', 'Note'], rows: networkKpis.map((kpi) => [kpi.label, 'money' in kpi ? `${formatNumber(amount(kpi.money))} ${c}` : kpi.value, kpi.note]) },
      { title: 'Évolution financière (12 mois)', columns: ['Mois', `Recettes (${c})`, `Charges (${c})`], rows: months.map((m, i) => [m, amount(monthlyRevenue[i]), amount(monthlyCosts[i])]) },
      { title: 'Répartition des déchets', columns: ['Filière', 'Part (%)'], rows: wasteSplit.map((w) => [w.label, w.value]) },
      { title: 'Performance des points', columns: ['Catégorie', 'Nombre de points'], rows: performance.map((p) => [p.label, p.value]) },
      { title: 'Meilleures performances', columns: ['Point', 'Commune', `Recettes (${c})`, `Charges (${c})`, `Résultat (${c})`], rows: points },
    ]
    case 'performance': return [moduleSection('Points de collecte'), { title: 'Meilleures performances', columns: ['Point', 'Commune', `Recettes (${c})`, `Charges (${c})`, `Résultat (${c})`], rows: points }, { title: 'Répartition des statuts', columns: ['Catégorie', 'Nombre de points'], rows: performance.map((p) => [p.label, p.value]) }]
    case 'territoires': return [moduleSection('Territoires & zones')]
    case 'modele': return [moduleSection('Scénarios'), moduleSection('Tarification'), { title: modules.Tarification.secondary!.title, columns: modules.Tarification.secondary!.columns, rows: [...modules.Tarification.secondary!.rows, modules.Tarification.secondary!.totals!] }, moduleSection('Investissements')]
    case 'valorisation': return [moduleSection('Valorisation')]
    case 'recettes': return [moduleSection('Répartition des recettes')]
    case 'investisseur': {
      const a = ctx.invest ?? defaultInvest
      const r = computeInvestment(a)
      const p = (v: number | null, d = 1) => (v === null ? 'n.d.' : Math.round(v * 10 ** d) / 10 ** d)
      return [
        { title: 'Indicateurs', columns: ['Indicateur', 'Valeur'], rows: [[`VAN au taux de ${a.discountRate} % (${c})`, amount(r.npv)], ['TRI du projet (%)', p(r.irr)], ['TRI des fonds propres (%)', p(r.equityIrr)], ['Délai de récupération (ans)', p(r.payback)], ['Délai de récupération actualisé (ans)', p(r.discountedPayback)], [`Besoin de financement maximal (${c})`, amount(r.peakFunding)], ['DSCR minimal', p(r.minDscr, 2)], ['DSCR moyen', p(r.avgDscr, 2)]] },
        { title: 'Montage financier', columns: ['Source', `Montant (${c})`, 'Part (%)'], rows: [['Subvention', amount(r.grant), a.grantShare], ['Prêt', amount(r.loan), a.loanShare], ['Fonds propres', amount(r.equity), 100 - a.grantShare - a.loanShare]] },
        { title: `Plan financier ${START_YEAR} — ${START_YEAR + HORIZON - 1}`, columns: ['Année', 'Points en service', `Recettes (${c})`, `Charges (${c})`, `EBE (${c})`, `Amortissements (${c})`, `Impôt (${c})`, `CAPEX (${c})`, `Renouvellement (${c})`, `Flux disponible (${c})`, `Cumul (${c})`, `Intérêts (${c})`, `Remboursement (${c})`, 'DSCR'], rows: r.rows.map((y) => [y.year, y.pointsOpen, amount(y.revenue), amount(y.charges), amount(y.ebitda), amount(y.depreciation), amount(y.tax), amount(y.capex), amount(y.renewal), amount(y.fcf), amount(y.cumulative), amount(y.interest), amount(y.principal), y.dscr === null ? '' : p(y.dscr, 2)]) },
        { title: 'Sensibilité de la VAN', columns: ['Hypothèse', 'Variation défavorable', `VAN (${c})`, 'Variation favorable', `VAN (${c})`], rows: sensitivity(a).map((x) => [x.label, x.lowLabel, amount(x.low), x.highLabel, amount(x.high)]) },
        { title: 'Tests de résistance', columns: ['Choc', 'Hypothèse', `VAN (${c})`, 'TRI (%)', 'DSCR minimal', `Besoin de financement (${c})`, 'Verdict'], rows: stressTests(a).map((x) => [x.name, x.detail, amount(x.npv), p(x.irr), p(x.minDscr, 2), amount(x.peakFunding), x.verdict]) },
        { title: 'Seuils de rupture', columns: ['Hypothèse', 'Valeur actuelle', 'Seuil', 'Unité'], rows: breakpoints(a).map((b) => [b.label, b.money ? amount(b.current) : b.current, b.threshold === null ? 'Hors plage' : b.money ? (b.digits ? Math.round(b.threshold * k * 100) / 100 : amount(b.threshold)) : p(b.threshold), b.money ? c : b.unit]) },
        { title: 'Hypothèses', columns: ['Groupe', 'Hypothèse', 'Valeur', 'Unité'], rows: investFields.flatMap((g) => g.fields.map((f) => [g.group, f.label, f.money ? Math.round(a[f.key] * k * 100) / 100 : a[f.key], f.money ? c : f.unit])) },
      ]
    }
    case 'etude': {
      const usd = ctx.study ?? defaultStudy
      const s = convertStudy(computeStudy(usd), k)
      const input = convertStudyInput(usd, k)
      const r2 = (v: number) => Math.round(v * 100) / 100
      return [
        { title: 'Hypothèses', columns: ['Paramètre', 'Valeur'], rows: [['Scénario', input.scenario], ['Ménages accessibles', input.households], ['Taux d’adhésion (%)', input.adoption], [`Forfait mensuel (${c})`, r2(input.fee)], ['Taux de recouvrement (%)', input.recovery], [`Valorisation nette (${c})`, input.otherRevenue], [`OPEX mensuel (${c})`, input.opex], [`CAPEX (${c})`, input.capex]] },
        { title: 'Résultats', columns: ['Indicateur', 'Valeur'], rows: [['Abonnés prévisionnels', s.projected], [`Recettes mensuelles (${c})`, Math.round(s.totalIncome)], [`Résultat mensuel (${c})`, Math.round(s.balance)], ['Taux de couverture (%)', Math.round(s.coverage * 10) / 10], ['Seuil de rentabilité (abonnés)', s.breakEven], [`Tarif d’équilibre (${c})`, Math.round(s.equilibriumFee * 100) / 100], ['Retour sur investissement (ans)', s.payback ? Math.round(s.payback * 10) / 10 : 'Non atteint']] },
        { title: 'Comparaison des scénarios', columns: ['Scénario', 'Adhésion (%)', 'Recouvrement (%)', 'Abonnés', `Recettes (${c})`, `Charges (${c})`, `Résultat (${c})`], rows: s.scenarioSummaries.map((x) => [x.name, x.adoption, x.recovery, x.subscribers, Math.round(x.revenue), Math.round(x.opex), Math.round(x.balance)]) },
      ]
    }
  }
}

export function exportReportCsv(id: ReportId, ctx: ReportContext) {
  const report = findReport(id)
  downloadText(buildCsv(report.title, ctx, reportCsvSections(id, ctx)), `regedek-${slug(report.title)}.csv`)
}

export function exportModuleCsv(key: ModuleKey, rows: string[][], ctx: ReportContext) {
  const data = modules[key]
  const sections: CsvSection[] = [{ title: `${data.title} — ${rows.length} lignes`, columns: data.columns, rows }]
  if (data.secondary) sections.push({ title: data.secondary.title, columns: data.secondary.columns, rows: [...data.secondary.rows, ...(data.secondary.totals ? [data.secondary.totals] : [])] })
  downloadText(buildCsv(data.title, ctx, sections), `regedek-${slug(data.title)}.csv`)
}

// ---------- historique des rapports générés pendant la session ----------
export type ReportHistoryEntry = { title: string; format: 'PDF' | 'CSV'; at: string; profile: string; currency: string }
const HISTORY_KEY = 'regedek-report-history'

export function readReportHistory(): ReportHistoryEntry[] {
  try { return JSON.parse(window.sessionStorage.getItem(HISTORY_KEY) ?? '[]') as ReportHistoryEntry[] } catch { return [] }
}

export function recordReport(title: string, format: 'PDF' | 'CSV', ctx: ReportContext) {
  const entry: ReportHistoryEntry = { title, format, at: new Date().toISOString(), profile: ctx.profileName, currency: ctx.currency }
  try { window.sessionStorage.setItem(HISTORY_KEY, JSON.stringify([entry, ...readReportHistory()].slice(0, 30))) } catch { /* stockage indisponible */ }
  window.dispatchEvent(new Event('regedek-report-history'))
}

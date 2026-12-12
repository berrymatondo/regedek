// Jeux de données de démonstration du tableau de bord, réutilisés par les rapports (valeurs fictives).

export const palette = {
  dark: '#103d32',
  green: '#087f53',
  lime: '#d9fa68',
  moss: '#97bd50',
  sage: '#729a87',
  soft: '#a6c884',
  mist: '#dbe7df',
  teal: '#2a9d8f',
  amber: '#e0a43a',
  red: '#a54343',
  ink: '#1d3931',
  muted: '#73827d',
  line: '#e4ece8',
  tint: '#edf7f1',
  limeTint: '#f2f8e8',
  ochre: '#b9853a',
}

export const formatNumber = (value: number, digits = 0) => value.toLocaleString('fr-FR', { maximumFractionDigits: digits, minimumFractionDigits: 0 }).replace(/[  ]/g, ' ')

export const categorical = [palette.green, palette.moss, palette.teal, palette.amber, palette.sage, palette.dark]

// ---------- Source unique des données du réseau (valeurs fictives, en USD) ----------
// Toutes les pages, rapports et exports dérivent leurs chiffres de ces données : un changement ici se propage partout.

const roundTo = (value: number, step: number) => Math.round(value / step) * step
const sum = (values: number[]) => values.reduce((total, v) => total + v, 0)

/**
 * Grille tarifaire unique : les mêmes offres s'appliquent dans toutes les communes desservies.
 * Forfait en USD par ménage et par mois ; recettes = forfait × ménages × recouvrement, arrondies à la centaine.
 * Le forfait et le recouvrement sont modifiables (page Tarification) ; le nombre de ménages abonnés par offre est observé.
 */
export type TariffSetting = { offer: string; fee: number; recovery: number }
export type Tariff = TariffSetting & { households: number; revenue: number }
export const tariffOffers = [
  { offer: 'Essentiel', households: 11100, audience: 'Ménages modestes' },
  { offer: 'Standard', households: 13800, audience: 'Ménages' },
  { offer: 'Professionnel', households: 3660, audience: 'Commerces et bureaux' },
]
export const defaultTariffGrid: TariffSetting[] = [
  { offer: 'Essentiel', fee: 3, recovery: 86 },
  { offer: 'Standard', fee: 5, recovery: 80 },
  { offer: 'Professionnel', fee: 12, recovery: 92 },
]
const buildTariffs = (grid: TariffSetting[]): Tariff[] => tariffOffers.map((o) => {
  const setting = grid.find((g) => g.offer === o.offer) ?? defaultTariffGrid.find((g) => g.offer === o.offer)!
  return { offer: o.offer, fee: setting.fee, recovery: setting.recovery, households: o.households, revenue: roundTo(setting.fee * o.households * setting.recovery / 100, 100) }
})
// Valeurs dérivées de la grille : déclarées avec let et recalculées par applyTariffGrid (les imports voient la mise à jour).
export let tariffs = buildTariffs(defaultTariffGrid)
export const subscribedHouseholds = sum(tariffOffers.map((t) => t.households))
export let subscriptionRevenue = sum(tariffs.map((t) => t.revenue))
/** Recouvrement moyen pondéré par le nombre de ménages de chaque offre. */
export let averageRecovery = sum(tariffs.map((t) => t.households * t.recovery)) / subscribedHouseholds

/** Filières : part du flux collecté et recette nette mensuelle. */
export const collectedTonnes = 3480
export const streams = [
  { label: 'Organiques (compost)', table: 'Organiques · compost', share: 40, revenue: 7200, outlet: 'Agriculture urbaine' },
  { label: 'Plastiques (PET)', table: 'Plastiques PET', share: 15, revenue: 6400, outlet: 'Recyclage local' },
  { label: 'Bio-makala', table: 'Bio-makala', share: 10, revenue: 5000, outlet: 'Combustible alternatif' },
  { label: 'Résiduels', table: 'Résiduels', share: 35, revenue: 0, outlet: 'Élimination contrôlée' },
]
export const valorisationRevenue = sum(streams.map((s) => s.revenue))
export const valorisableShare = sum(streams.filter((s) => s.revenue > 0).map((s) => s.share))

/** Charges mensuelles du réseau par poste. */
export const chargeItems = [
  { label: 'Collecte & logistique', amount: 77000 },
  { label: 'Traitement & valorisation', amount: 25700 },
  { label: 'Administration', amount: 15700 },
]

/** Résultat mensuel du réseau (mois de juin 2026, dernier mois de la période). */
export const monthlyCharges = sum(chargeItems.map((c) => c.amount))
export let monthlyIncome = 0
export let monthlySurplus = 0
export let operatingMargin = 0
/** L'excédent finance d'abord la réserve de renouvellement (10 % des recettes) ; le solde reste disponible. */
export let renewalReserve = 0
export let availableSurplus = 0

/** État du réseau : 34 points renseignés = 22 opérationnels + 12 en développement. */
export const network = { total: 34, target: 400, operational: 22, development: 12, readyToStart: 2 }

/** Communes desservies : points actifs, ménages abonnés et points à créer (excédent potentiel = points × résultat d'un point type). */
export const territories = [
  { name: 'Gombe', households: 42300, activePoints: 8, subscribers: 10380, newPoints: 10, priority: 'Élevée' },
  { name: 'Lemba', households: 86500, activePoints: 5, subscribers: 6500, newPoints: 6, priority: 'Élevée' },
  { name: 'Limete', households: 105200, activePoints: 5, subscribers: 6480, newPoints: 6, priority: 'Élevée' },
  { name: 'Ngaliema', households: 128000, activePoints: 2, subscribers: 2600, newPoints: 4, priority: 'À étudier' },
  { name: 'Bandalungwa', households: 58600, activePoints: 2, subscribers: 2600, newPoints: 3, priority: 'À étudier' },
]

/** Abonnements par commune : la grille est la même partout, les recettes suivent le nombre d'abonnés de chaque commune. */
export type CommuneSubscription = { name: string; households: number; subscribers: number; coverage: number; share: number; revenue: number }
export let communeSubscriptions: CommuneSubscription[] = []

/** Investissements de la prochaine phase. */
export const capexItems = [
  { item: 'Bacs de collecte', unit: 'Unité', cost: 180, quantity: 1200, priority: 'Haute' },
  { item: 'Tricycle utilitaire', unit: 'Véhicule', cost: 4800, quantity: 120, priority: 'Haute' },
  { item: 'Centre de tri', unit: 'Site', cost: 95000, quantity: 6, priority: 'Moyenne' },
  { item: 'Sensibilisation', unit: 'Commune', cost: 12000, quantity: 24, priority: 'Moyenne' },
]
export const capexBudget = sum(capexItems.map((c) => c.cost * c.quantity))

type NetworkKpi = { label: string; note: string; tone: string } & ({ value: string } | { money: number; signed?: boolean })

export let networkKpis: NetworkKpi[] = []
const buildKpis = (): NetworkKpi[] => [
  { label: 'Points de collecte', value: `${network.total} / ${network.target}`, note: `${network.operational} opérationnels · ${network.development} en développement`, tone: palette.green },
  { label: 'Ménages abonnés', value: formatNumber(subscribedHouseholds), note: '+12,4 % vs période préc.', tone: palette.moss },
  { label: 'Recettes mensuelles', money: monthlyIncome, note: '+18,7 % vs période préc.', tone: palette.teal },
  { label: 'Charges mensuelles', money: monthlyCharges, note: '+9,6 % vs période préc.', tone: palette.sage },
  { label: 'Excédent d’exploitation', money: monthlySurplus, signed: true, note: `Marge opérationnelle ${formatNumber(operatingMargin, 1)} %`, tone: palette.green },
  { label: 'Déchets collectés', value: `${formatNumber(collectedTonnes)} t`, note: '+15,2 % vs période préc.', tone: palette.amber },
]

/** Projection 2026 du réseau : réalisé de janvier à juin (juin = indicateurs ci-dessus), prévision ensuite. */
export const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc']
// Série de référence (grille par défaut, juin = 142 800) ; une autre grille la met à l'échelle au prorata des recettes de juin.
const baseRevenue = [112000, 117500, 123000, 129000, 135600, 142800, 148500, 154000, 159000, 163500, 167500, 171000]
export let monthlyRevenue: number[] = []
export const monthlyCosts = [104000, 106500, 109000, 112000, 115000, monthlyCharges, 121000, 123500, 125500, 127500, 129000, 130500]

/** Applique une grille tarifaire et recalcule toutes les valeurs qui en dépendent. */
export function applyTariffGrid(grid: TariffSetting[]) {
  tariffs = buildTariffs(grid)
  subscriptionRevenue = sum(tariffs.map((t) => t.revenue))
  averageRecovery = sum(tariffs.map((t) => t.households * t.recovery)) / subscribedHouseholds
  monthlyIncome = subscriptionRevenue + valorisationRevenue
  monthlySurplus = monthlyIncome - monthlyCharges
  operatingMargin = (monthlySurplus / monthlyIncome) * 100
  renewalReserve = Math.max(0, Math.min(roundTo(monthlyIncome * 0.1, 10), monthlySurplus))
  availableSurplus = monthlySurplus - renewalReserve
  const perSubscriber = subscriptionRevenue / subscribedHouseholds
  communeSubscriptions = territories.map((t) => ({ name: t.name, households: t.households, subscribers: t.subscribers, coverage: t.subscribers / t.households * 100, share: t.subscribers / subscribedHouseholds * 100, revenue: roundTo(t.subscribers * perSubscriber, 100) }))
  // L'arrondi est absorbé par la première commune pour que le total corresponde exactement aux abonnements.
  communeSubscriptions[0].revenue += subscriptionRevenue - sum(communeSubscriptions.map((c) => c.revenue))
  const ratio = monthlyIncome / baseRevenue[5]
  monthlyRevenue = baseRevenue.map((v, i) => (i === 5 ? monthlyIncome : roundTo(v * ratio, 100)))
  networkKpis = buildKpis()
}

// Couleurs des filières validées (contraste, daltonisme) : identiques sur tous les graphiques.
const streamColors = [palette.green, palette.moss, palette.teal, palette.ochre]
export const wasteSplit = streams.map((s, i) => ({ label: s.label, value: s.share, color: streamColors[i] }))

export const performance = [
  // Répartition des 22 points opérationnels (les points en développement n'ont pas encore de résultat).
  { label: 'Excédentaires', value: 14, color: palette.green },
  { label: 'À surveiller', value: 5, color: palette.amber },
  { label: 'Déficitaires', value: 3, color: palette.red },
]

/** Meilleurs points (recettes, charges, résultat) : au-dessus de la moyenne du réseau. */
export const topPoints: [string, string, number, number, number][] = [
  ['GOM-001', 'Gombe', 9800, 7500, 2300],
  ['GOM-004', 'Gombe', 9100, 7200, 1900],
  ['GOM-002', 'Gombe', 8600, 6900, 1700],
  ['GOM-006', 'Gombe', 8200, 6800, 1400],
]

applyTariffGrid(defaultTariffGrid)

/** Extrait le premier nombre d'un libellé (« 120 t », « +2 300 USD », « −900 USD », « 34 % »). */
export function parseNumber(value: string): number {
  const match = value.replace(/−/g, '-').replace(/[\s  ]/g, '').replace(',', '.').match(/[-+]?\d+(\.\d+)?/)
  return match ? Number(match[0]) : Number.NaN
}

export const formatMoney = (value: number, currency: string, signed = false) => `${signed && value > 0 ? '+' : value < 0 ? '-' : ''}${formatNumber(Math.abs(Math.round(value)))} ${currency}`

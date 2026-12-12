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
}

export const categorical = [palette.green, palette.moss, palette.teal, palette.amber, palette.sage, palette.dark]

export const networkKpis = [
  { label: 'Points de collecte', value: '34 / 400', note: '8,5 % du réseau cible', tone: palette.green },
  { label: 'Ménages abonnés', value: '28 560', note: '+12,4 % vs période préc.', tone: palette.moss },
  { label: 'Recettes mensuelles', money: 142800, note: '+18,7 % vs période préc.', tone: palette.teal },
  { label: 'Charges mensuelles', money: 118400, note: '+9,6 % vs période préc.', tone: palette.sage },
  { label: 'Excédent d’exploitation', money: 24400, signed: true, note: 'Marge opérationnelle 17,1 %', tone: palette.green },
  { label: 'Déchets collectés', value: '3 480 t', note: '+15,2 % vs période préc.', tone: palette.amber },
] as const

export const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc']
export const monthlyRevenue = [1200, 1600, 2200, 2800, 3300, 3800, 4200, 4500, 4700, 4900, 5100, 5300]
export const monthlyCosts = [3000, 3000, 3050, 3050, 3100, 3100, 3200, 3200, 3250, 3300, 3300, 3400]

export const wasteSplit = [
  { label: 'Organiques', value: 40, color: palette.green },
  { label: 'Plastiques (PET)', value: 15, color: palette.moss },
  { label: 'Autres recyclables', value: 10, color: palette.teal },
  { label: 'Résiduels', value: 35, color: palette.mist },
]

export const performance = [
  { label: 'Excédentaires', value: 20, color: palette.green },
  { label: 'À surveiller', value: 9, color: palette.amber },
  { label: 'Déficitaires', value: 5, color: palette.red },
]

export const topPoints: [string, string, number, number, number][] = [
  ['GOM-001', 'Gombe', 7500, 5200, 2300],
  ['GOM-004', 'Gombe', 6800, 4900, 1900],
  ['GOM-002', 'Gombe', 6200, 4500, 1700],
  ['GOM-006', 'Gombe', 5400, 4000, 1400],
]

/** Extrait le premier nombre d'un libellé (« 120 t », « +2 300 USD », « −900 USD », « 34 % »). */
export function parseNumber(value: string): number {
  const match = value.replace(/−/g, '-').replace(/[\s  ]/g, '').replace(',', '.').match(/[-+]?\d+(\.\d+)?/)
  return match ? Number(match[0]) : Number.NaN
}

export const formatNumber = (value: number, digits = 0) => value.toLocaleString('fr-FR', { maximumFractionDigits: digits, minimumFractionDigits: 0 }).replace(/[  ]/g, ' ')
export const formatMoney = (value: number, currency: string, signed = false) => `${signed && value > 0 ? '+' : value < 0 ? '-' : ''}${formatNumber(Math.abs(Math.round(value)))} ${currency}`

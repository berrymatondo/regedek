'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { external, REGEDEK_SITE } from '@/lib/regedek'
import { Button } from '@/components/ui/button'
import ModulePage from '@/components/module-page'
import DocumentationPage from '@/components/documentation-page'
import CollectionMap from '@/components/collection-map'
import { Dropdown, InfoTip } from '@/components/ui-extras'
import { GlobalSearch, NotificationCenter, type SearchTarget } from '@/components/topbar-tools'
import { defaultSavedStudy, deleteStudy, loadStudies, saveStudy, suggestId, type SavedStudy, type StudyMeta } from '@/lib/studies'
import ReportsPage from '@/components/reports-page'
import SettingsPage from '@/components/settings-page'
import { defaultFx, formatRate, fxFactor, loadFx, saveFx, type Currency, type FxSettings } from '@/lib/currency'
import { computeStudy, defaultStudy, deploymentGain, deploymentPoints, scenarioNames, scenarioPresets, studySite, type Scenario, type StudyInput } from '@/lib/study'
import { downloadReport } from '@/lib/report-actions'
import { collectedTonnes, monthlyCharges, monthlyCosts, monthlyIncome, monthlyRevenue, monthlySurplus, network, operatingMargin, performance, subscribedHouseholds, topPoints, wasteSplit } from '@/lib/report-data'
import type { ReportContext, ReportId } from '@/lib/reports'
import { applyTariffState, defaultTariffState, loadTariffs, saveTariffs, type TariffState } from '@/lib/tariffs'
import { defaultProfile, findProfile, PROFILE_KEY, START_PAGE_KEY, type Profile } from '@/lib/profiles'
import {
  ArrowDownRight, ArrowRight, ArrowUpRight, Bell, BookOpen, Calculator, CalendarDays,
  Check, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, ClipboardList, Download,
  FileBarChart, Filter, Leaf, Lightbulb, Map, MapPin, Menu, MoreHorizontal, Plus,
  Recycle, Search, Settings2, SlidersHorizontal, Sparkles, Target, TrendingUp, Wallet,
  X, Building2, Users, Coins, Truck, Layers3, ChartNoAxesCombined, RotateCcw, LifeBuoy,
  PanelLeftClose, PanelLeftOpen, LogOut, UserRound, FileText, ExternalLink, Landmark, ShieldAlert, Trash2, Save, Pencil,
} from 'lucide-react'
import { InvestmentPlanPage, RiskPage } from '@/components/investment-pages'
import { defaultInvest, loadInvest, saveInvest, type InvestAssumptions } from '@/lib/investment'

type NavItem = { label: string; icon: typeof MapPin; section?: string }

const navigation: NavItem[] = [
  { label: 'Tableau de bord', icon: ChartNoAxesCombined, section: 'PILOTAGE' },
  { label: 'Points de collecte', icon: MapPin },
  { label: 'Territoires & zones', icon: Map },
  { label: 'Simulations & études', icon: Calculator, section: 'ANALYSE' },
  { label: 'Scénarios', icon: SlidersHorizontal },
  { label: 'Tarification', icon: Wallet },
  { label: 'Investissements', icon: Layers3 },
  { label: 'Plan d’investissement', icon: Landmark },
  { label: 'Risques & sensibilité', icon: ShieldAlert },
  { label: 'Valorisation', icon: Recycle, section: 'OPÉRATIONS' },
  { label: 'Répartition des recettes', icon: TrendingUp },
  { label: 'Rapports', icon: FileBarChart, section: 'RESSOURCES' },
  { label: 'Référentiels', icon: BookOpen },
  { label: 'Documentation', icon: LifeBuoy },
  { label: 'Paramètres', icon: Settings2 },
]

/** Formate un montant de référence (en USD) dans la devise d'affichage, en appliquant le taux USD/CDF. */
const formatMoney = (usd: number, currency = 'USD', rate = 1) => new Intl.NumberFormat('fr-FR', {
  style: 'currency', currency, currencyDisplay: currency === 'CDF' ? 'code' : 'symbol', maximumFractionDigits: currency === 'CDF' ? 0 : usd !== 0 && Math.abs(usd) < 100 && !Number.isInteger(usd) ? 2 : 0,
}).format(usd * fxFactor(currency, rate))

/** Montant compact pour les cartes d'indicateurs (ex. 322,6 M CDF) quand la valeur convertie est grande. */
const compactMoney = (usd: number, currency: string, rate: number) => {
  const value = usd * fxFactor(currency, rate)
  if (Math.abs(value) < 1e6) return formatMoney(usd, currency, rate)
  const [n, unit] = Math.abs(value) >= 1e9 ? [value / 1e9, 'Md'] : [value / 1e6, 'M']
  return `${n.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} ${unit} ${currency}`
}

/** Graduation compacte des axes (k, M, Md). */
const axisLabel = (value: number) => {
  const abs = Math.abs(value)
  if (abs >= 1e9) return `${(value / 1e9).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Md`
  if (abs >= 1e6) return `${(value / 1e6).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} M`
  return `${(value / 1000).toLocaleString('fr-FR', { maximumFractionDigits: abs < 10000 ? 1 : 0 })}k`
}

/** Champ de saisie d'un montant : la valeur reste stockée en USD, l'affichage suit la devise choisie. */
function MoneyInput({ label, value, onChange, currency, rate, step = 1 }: { label: string; value: number; onChange: (usd: number) => void; currency: string; rate: number; step?: number }) {
  const factor = fxFactor(currency, rate)
  const shown = factor === 1 ? value : Math.round(value * factor)
  return <span className="field-input"><input aria-label={label} type="number" min="0" step={factor === 1 ? step : 'any'} value={shown} onChange={(e) => onChange(Math.max(0, Number(e.target.value)) / factor)} /><small>{currency}</small></span>
}

function Sidebar({ active, onNavigate, mobileOpen, onClose, collapsed, onToggleCollapse, profile }: {
  active: string; onNavigate: (label: string) => void; mobileOpen: boolean; onClose: () => void; collapsed: boolean; onToggleCollapse: () => void; profile: Profile
}) {
  return <>
    {mobileOpen && <button aria-label="Fermer le menu" className="sidebar-scrim" onClick={onClose} />}
    <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''} ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <div className="brand-lockup">
        <Link href="/" className="brand-logo-card" aria-label="REGEDEK — retour à l’accueil"><Image src="/regedek-logo.png" alt="REGEDEK — Régie de Gestion des Déchets de Kinshasa" width={640} height={274} className="brand-logo-full" priority /><Image src="/regedek-mark.png" alt="" width={256} height={256} className="brand-logo-mark" /></Link>
        <button className="icon-button mobile-close" aria-label="Fermer le menu" onClick={onClose}><X size={18} /></button>
      </div>
      <Link href="/#profils" className="org-switch" title="Changer de profil"><div className="org-avatar">RD</div><div><strong>REGEDEK</strong><span>{profile.category}</span></div><ChevronDown size={15} /></Link>
      <div className="sidebar-label">ESPACE DE TRAVAIL</div>
      <nav className="side-nav" aria-label="Navigation principale">
        {navigation.map((item) => <div key={item.label}>
          {item.section && <p className="nav-section">{item.section}</p>}
          <button className={`nav-item ${active === item.label ? 'active' : ''}`} title={collapsed ? item.label : undefined} aria-label={collapsed ? item.label : undefined} onClick={() => { onNavigate(item.label); onClose() }}>
            <item.icon size={18} strokeWidth={1.8} /><span>{item.label}</span>{item.label === 'Simulations & études' && <ChevronDown className="nav-chevron" size={14} />}
          </button>
        </div>)}
      </nav>
      <div className="sidebar-bottom">
        <button className="collapse-toggle" onClick={onToggleCollapse} aria-expanded={!collapsed} aria-label={collapsed ? 'Déplier le menu' : 'Réduire le menu'} title={collapsed ? 'Déplier le menu' : 'Réduire le menu'}>
          {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}<span>Réduire le menu</span>
        </button>
        <div className="offline-chip"><span className="status-dot" /> Mode démonstration <span className="demo-tag">DÉMO</span></div>
        <div className="sidebar-footer"><div className="footer-city"><MapPin size={15} /> Kinshasa, RDC</div><span>SmartWaste · Plateforme d’aide à la décision</span><a href={REGEDEK_SITE} {...external} className="sidebar-site-link">www.regedek.cd <ExternalLink size={11} /></a></div>
      </div>
    </aside>
  </>
}

function UserMenu({ profile }: { profile: Profile }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent ? event.key === 'Escape' : !ref.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close); document.addEventListener('keydown', close)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', close) }
  }, [open])
  return <div className="user-menu" ref={ref}>
    <button className="user-chip" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}><div className="user-avatar">{profile.initials}</div><div><strong>{profile.name}</strong><span>{profile.role}</span></div><ChevronDown size={14} /></button>
    {open && <div className="user-dropdown" role="menu">
      <div className="user-dropdown-head"><div className="user-avatar">{profile.initials}</div><div><strong>{profile.name}</strong><span>{profile.category}</span></div></div>
      <p className="user-dropdown-mission">{profile.mission}</p>
      <Link role="menuitem" href="/#profils" className="user-dropdown-item"><UserRound size={15} /> Changer de profil</Link>
      <a role="menuitem" href={REGEDEK_SITE} {...external} className="user-dropdown-item"><ExternalLink size={15} /> Site officiel de la REGEDEK</a>
      <Link role="menuitem" href="/" className="user-dropdown-item"><LogOut size={15} /> Retour à l’accueil</Link>
    </div>}
  </div>
}

function Topbar({ onMenu, onHelp, onSettings, currency, rate, setCurrency, profile, onSearch, fx, tariffs, invest, onNavigate }: { onMenu: () => void; onHelp: () => void; onSettings: () => void; currency: string; rate: number; setCurrency: (c: Currency) => void; profile: Profile; onSearch: (target: SearchTarget) => void; fx: FxSettings; tariffs: TariffState; invest: InvestAssumptions; onNavigate: (page: string) => void }) {
  return <header className="topbar">
    <button className="icon-button menu-toggle" aria-label="Ouvrir le menu" onClick={onMenu}><Menu size={21} /></button>
    <div className="topbar-title"><span>SmartWaste</span><span className="topbar-divider">/</span><span className="topbar-subtitle">Pilotage économique des déchets</span></div>
    <div className="topbar-actions">
      <label className="currency-select" data-tip="Devise d’affichage de tous les montants"><span className="sr-only">Devise</span><select value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}><option value="USD">USD</option><option value="CDF">CDF</option></select><ChevronDown size={13} /></label>
      <button className="rate-chip" onClick={onSettings} data-tip="Taux de change appliqué — cliquer pour le modifier"><span>1 USD =</span> <strong>{formatRate(rate)} CDF</strong></button>
      <GlobalSearch pages={navigation.map((item) => item.label)} onSelect={onSearch} />
      <NotificationCenter fx={fx} tariffs={tariffs} invest={invest} onNavigate={onNavigate} />
      <button className="icon-button help-button" aria-label="Aide — ouvrir la documentation" data-tip="Documentation" onClick={onHelp}><CircleHelp size={18} /></button>
      <UserMenu profile={profile} />
    </div>
  </header>
}

function MetricCard({ label, value, change, icon: Icon, tone = 'green', footnote, info }: {
  label: string; value: string; change?: string; icon: typeof MapPin; tone?: string; footnote?: string; info?: string
}) {
  return <article className="metric-card">
    <div className={`metric-icon ${tone}`}><Icon size={18} strokeWidth={2} /></div>
    <p className="metric-label"><span>{label}</span>{info && <InfoTip label={label} text={info} align="left" />}</p><strong className="metric-value">{value}</strong>
    {change && <span className="metric-change"><ArrowUpRight size={14} />{change}</span>}
    {footnote && <span className="metric-footnote">{footnote}</span>}
  </article>
}

/** Périodes du graphique financier : indices de mois (jan. = 0). */
export const periods = [
  { id: 's1', label: 'Jan. — Juin 2026', short: 'S1 2026 · réalisé', from: 0, to: 5 },
  { id: 't2', label: 'Avr. — Juin 2026', short: 'T2 2026 · réalisé', from: 3, to: 5 },
  { id: 'year', label: 'Année 2026', short: '12 mois · réalisé + prévision', from: 0, to: 11 },
  { id: 's2', label: 'Juil. — Déc. 2026', short: 'S2 2026 · prévision', from: 6, to: 11 },
] as const
export type PeriodId = (typeof periods)[number]['id']

function FinancialChart({ cumulative, currency, rate, revenueValue, costValue, from = 0, to = 11 }: { cumulative: boolean; currency: string; rate: number; revenueValue?: number; costValue?: number; from?: number; to?: number }) {
  const factor = fxFactor(currency, rate)
  const [hover, setHover] = useState<number | null>(null)
  // Sans valeurs fournies (simulation), le graphique reprend la projection 2026 du réseau.
  const running = (values: number[]) => values.map((_, i) => values.slice(0, i + 1).reduce((a, b) => a + b, 0))
  const allLabels = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc']
  const fullRevenue = revenueValue !== undefined ? Array(12).fill(revenueValue) as number[] : monthlyRevenue
  const fullCosts = costValue !== undefined ? Array(12).fill(costValue) as number[] : monthlyCosts
  const baseRevenue = fullRevenue.slice(from, to + 1), baseCosts = fullCosts.slice(from, to + 1), labels = allLabels.slice(from, to + 1)
  const revenue = cumulative ? running(baseRevenue) : baseRevenue
  const costs = cumulative ? running(baseCosts) : baseCosts
  const n = revenue.length
  const peak = Math.max(...revenue, ...costs, 1)
  const unit = 10 ** Math.floor(Math.log10(peak))
  const max = Math.ceil(peak / unit / 0.5) * 0.5 * unit // graduation ronde au-dessus du maximum
  const x = (i: number) => 44 + (n > 1 ? (i * 640) / (n - 1) : 320)
  const y = (v: number) => 170 - (v / max) * 148 // valeurs en USD : l'échelle ne dépend pas de la devise
  const points = (values: number[]) => values.map((v, i) => `${x(i)},${y(v)}`).join(' ')
  const forecast = (i: number) => revenueValue === undefined && from + i > 5
  const h = hover
  return <div className="chart-wrap" onMouseLeave={() => setHover(null)}>
    <svg className="line-chart" viewBox="0 0 710 218" role="img" aria-label={`Recettes et charges ${cumulative ? 'cumulées' : 'mensuelles'}, ${labels[0]} à ${labels[n - 1]}`}>
      {[0, 1, 2, 3, 4].map((i) => <g key={i}><line x1="42" x2="690" y1={22 + i * 37} y2={22 + i * 37} className="chart-grid" /><text x="35" y={26 + i * 37} textAnchor="end" className="axis-label">{axisLabel((max * (4 - i)) / 4 * factor)}</text></g>)}
      <polygon points={`${x(0)},170 ${points(revenue)} ${x(n - 1)},170`} className="chart-area" />
      <polyline points={points(revenue)} className="chart-line revenue-line" />
      <polyline points={points(costs)} className="chart-line cost-line" />
      {h !== null && <line x1={x(h)} x2={x(h)} y1="18" y2="170" className="chart-cross" />}
      {revenue.map((v, i) => <circle key={`r${i}`} cx={x(i)} cy={y(v)} r={h === i ? 5 : 3.3} className={`chart-dot revenue-dot ${forecast(i) ? 'is-forecast' : ''}`} />)}
      {costs.map((v, i) => <circle key={`c${i}`} cx={x(i)} cy={y(v)} r={h === i ? 4.6 : 3} className="chart-dot cost-dot" />)}
      {labels.map((label, i) => <text key={label} x={x(i)} y="198" textAnchor="middle" className={`axis-label month-label ${forecast(i) ? 'is-forecast' : ''}`}>{label}</text>)}
      {h === null && <text x="682" y={y(revenue[n - 1]) - 8} textAnchor="end" className="end-label green-label">{formatMoney(revenue[n - 1], currency, rate)}</text>}
      {revenue.map((_, i) => <rect key={`h${i}`} x={x(i) - 640 / Math.max(1, n - 1) / 2} y="10" width={640 / Math.max(1, n - 1)} height="195" className="chart-hit" onMouseEnter={() => setHover(i)} onClick={() => setHover(i)} />)}
    </svg>
    {h !== null && <div className={`chart-tooltip ${x(h) > 520 ? 'left' : ''}`} style={{ left: `${x(h) / 710 * 100}%` }} role="status">
      <strong>{labels[h]} 2026{forecast(h) ? ' · prévision' : ''}{cumulative ? ' · cumul' : ''}</strong>
      <span><i className="legend-line rev" /> Recettes <b>{formatMoney(revenue[h], currency, rate)}</b></span>
      <span><i className="legend-line costs" /> Charges <b>{formatMoney(costs[h], currency, rate)}</b></span>
      <span className={revenue[h] - costs[h] < 0 ? 'neg' : 'pos'}>Résultat <b>{revenue[h] - costs[h] >= 0 ? '+' : '−'}{formatMoney(Math.abs(revenue[h] - costs[h]), currency, rate)}</b></span>
    </div>}
  </div>
}

function RevenuePie({ parts }: { parts: { label: string; value: number; color: string }[] }) {
  const items = parts.filter((p) => p.value > 0)
  const total = items.reduce((sum, p) => sum + p.value, 0)
  const r = 46, c = 50
  let angle = -Math.PI / 2
  const point = (a: number) => `${(c + r * Math.cos(a)).toFixed(3)} ${(c + r * Math.sin(a)).toFixed(3)}`
  return <svg className="revenue-pie" viewBox="0 0 100 100" role="img" aria-label={items.map((p) => `${p.label} ${total ? Math.round(p.value / total * 100) : 0} %`).join(', ')}>
    {total === 0 ? <circle cx={c} cy={c} r={r} fill="#e8efeb" /> : items.length === 1 ? <circle cx={c} cy={c} r={r} fill={items[0].color} /> : items.map((p) => {
      const sweep = p.value / total * Math.PI * 2
      const start = angle
      angle += sweep
      const share = p.value / total
      const mid = start + sweep / 2
      return <g key={p.label}><path d={`M ${c} ${c} L ${point(start)} A ${r} ${r} 0 ${sweep > Math.PI ? 1 : 0} 1 ${point(angle)} Z`} fill={p.color} stroke="#fff" strokeWidth="1.5" />{share >= 0.08 && <text x={c + r * 0.6 * Math.cos(mid)} y={c + r * 0.6 * Math.sin(mid)} textAnchor="middle" dominantBaseline="central">{Math.round(share * 100)} %</text>}</g>
    })}
  </svg>
}

function WasteDonut({ unit = 'pct' }: { unit?: 'pct' | 't' }) {
  return <div className="donut-layout">
    <div className="donut"><div className="donut-center"><strong>{collectedTonnes.toLocaleString('fr-FR')}</strong><span>tonnes / mois</span></div></div>
    <div className="donut-legend">
      {wasteSplit.map((w, i) => <div key={w.label}><i className={`legend-dot ${['organic', 'plastic', 'recycle', 'residual'][i]}`} /><span>{w.label}</span><strong title={`${w.value} % · ${Math.round(collectedTonnes * w.value / 100).toLocaleString('fr-FR')} t / mois`}>{unit === 'pct' ? `${w.value} %` : `${Math.round(collectedTonnes * w.value / 100).toLocaleString('fr-FR')} t`}</strong></div>)}
    </div>
  </div>
}

type DashboardProps = { currency: string; rate: number; onNewStudy: () => void; onExportPdf: () => void; onNavigate: (page: string, query?: string) => void; onReport: (id: ReportId, format: 'PDF' | 'CSV') => void }
type SortKey = 'result' | 'revenue' | 'costs'

function Dashboard({ currency, rate, onNewStudy, onExportPdf, onNavigate, onReport }: DashboardProps) {
  const money = (usd: number) => formatMoney(usd, currency, rate)
  const compact = (usd: number) => compactMoney(usd, currency, rate)
  const pct = (n: number) => `${(n / network.operational * 100).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %`
  const [cumulative, setCumulative] = useState(false)
  const [mapExpanded, setMapExpanded] = useState(false)
  const [periodId, setPeriodId] = useState<PeriodId>('year')
  const [wasteUnit, setWasteUnit] = useState<'pct' | 't'>('pct')
  const [sortKey, setSortKey] = useState<SortKey>('result')
  const period = periods.find((p) => p.id === periodId)!
  const sortIndex = { result: 4, revenue: 2, costs: 3 }[sortKey]
  const sortedPoints = [...topPoints].sort((p, q) => (q[sortIndex] as number) - (p[sortIndex] as number))
  const sortLabels: Record<SortKey, string> = { result: 'Résultat mensuel', revenue: 'Recettes', costs: 'Charges' }
  return <>
    <div className="page-heading">
      <div><div className="eyebrow"><span className="eyebrow-dot" /> VUE D’ENSEMBLE <span className="eyebrow-sep">/</span> KINSHASA</div><h1>Tableau de bord</h1><p className="page-description">La performance du réseau, en un seul regard.</p></div>
      <div className="heading-actions">
        <Dropdown label="Choisir la période" trigger={({ open, toggle }) => <button className="period-button" aria-expanded={open} onClick={toggle} data-tip="Période du graphique financier"><CalendarDays size={16} /> {period.label} <ChevronDown size={14} /></button>}>
          {(close) => periods.map((p) => <button key={p.id} role="menuitemradio" aria-checked={p.id === periodId} className={p.id === periodId ? 'selected' : ''} onClick={() => { setPeriodId(p.id); close() }}><span>{p.label}</span><small>{p.short}</small>{p.id === periodId && <Check size={14} />}</button>)}
        </Dropdown>
        <Button className="secondary-button" onClick={onExportPdf} data-tip="Synthèse exécutive en PDF"><FileText data-icon="inline-start" /> Rapport PDF</Button><Button className="primary-button" onClick={onNewStudy} data-tip="Créer une étude de rentabilité"><Plus data-icon="inline-start" /> Nouvelle étude</Button>
      </div>
    </div>
    <div className="demo-banner"><Sparkles size={15} /><span><strong>Mode démonstration</strong> — Les indicateurs affichés sont des données fictives, à valider avec les équipes REGEDEK.</span><button aria-label="Fermer" onClick={(e) => e.currentTarget.parentElement?.remove()}><X size={15} /></button></div>
    <section className="metric-grid" aria-label="Indicateurs clés">
      <MetricCard label="Points de collecte" value={`${network.total} / ${network.target}`} change={`${(network.total / network.target * 100).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} % du réseau`} icon={MapPin} footnote={`${network.operational} opérationnels · ${network.development} en développement`} info="Points opérationnels et en développement, comparés au réseau cible du plan de déploiement." />
      <MetricCard label="Ménages abonnés" value={subscribedHouseholds.toLocaleString('fr-FR')} change="12,4 % vs. période préc." icon={Users} tone="lime" info="Ménages ayant souscrit une offre de collecte, toutes communes desservies confondues." />
      <MetricCard label="Recettes mensuelles" value={compact(monthlyIncome)} change="18,7 % vs. période préc." icon={Coins} tone="soft" info="Abonnements encaissés (forfait × ménages abonnés × recouvrement) + ventes de matières valorisées. Juin 2026." />
      <MetricCard label="Charges mensuelles" value={compact(monthlyCharges)} change="9,6 % vs. période préc." icon={Truck} tone="soft" info="Charges d’exploitation : collecte, transport, personnel, maintenance et frais de structure. Hors investissements." />
      <MetricCard label="Excédent d’exploitation" value={`+${compact(monthlySurplus)}`} change={`Marge opérationnelle · ${operatingMargin.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %`} icon={TrendingUp} tone="lime" info="Recettes − charges d’exploitation du mois. La marge rapporte cet excédent aux recettes." />
      <MetricCard label="Déchets collectés" value={`${collectedTonnes.toLocaleString('fr-FR')} t`} change="15,2 % vs. période préc." icon={Recycle} tone="green" info="Tonnage collecté sur le mois, toutes filières confondues (organique, plastique, recyclable, résiduel)." />
    </section>
    <section className="primary-panels">
      <article className="panel financial-panel">
        <div className="panel-heading"><div><span className="panel-icon"><TrendingUp size={17} /></span><div><h2>Évolution financière du réseau <InfoTip text="Recettes (abonnements + valorisation) et charges d’exploitation de tout le réseau. Janvier à juin : réalisé ; juillet à décembre : prévision (points creux). Survolez un mois pour voir recettes, charges et résultat." /></h2><p>{period.short}</p></div></div><div className="segmented" role="group" aria-label="Mode d’affichage"><button className={!cumulative ? 'selected' : ''} onClick={() => setCumulative(false)} data-tip="Montant de chaque mois">Mensuel</button><button className={cumulative ? 'selected' : ''} onClick={() => setCumulative(true)} data-tip="Total depuis le début de la période">Cumulé</button></div></div>
        <FinancialChart cumulative={cumulative} currency={currency} rate={rate} from={period.from} to={period.to} />
        <div className="chart-legend"><span><i className="legend-line rev" /> Recettes</span><span><i className="legend-line costs" /> Charges</span><span className="chart-period">{period.label} · survolez la courbe</span></div>
      </article>
      <article className="panel waste-panel"><div className="panel-heading"><div><span className="panel-icon"><Recycle size={17} /></span><div><h2>Répartition des déchets <InfoTip text={`Part de chaque filière dans les ${collectedTonnes.toLocaleString('fr-FR')} t collectées par mois. Organiques, PET et bio-makala sont valorisés ; les résiduels partent en élimination contrôlée.`} /></h2><p>Volumes collectés par filière</p></div></div>
        <Dropdown label="Options de la répartition" trigger={({ open, toggle }) => <button className="small-icon" aria-label="Plus d’options" aria-expanded={open} onClick={toggle} data-tip="Options"><MoreHorizontal size={19} /></button>}>
          {(close) => <>
            <button onClick={() => { setWasteUnit(wasteUnit === 'pct' ? 't' : 'pct'); close() }}><span>{wasteUnit === 'pct' ? 'Afficher en tonnes' : 'Afficher en pourcentages'}</span></button>
            <button onClick={() => { onNavigate('Valorisation'); close() }}><span>Ouvrir la page Valorisation</span></button>
            <button onClick={() => { onReport('valorisation', 'PDF'); close() }}><span>Rapport Valorisation (PDF)</span></button>
            <button onClick={() => { onReport('valorisation', 'CSV'); close() }}><span>Exporter les filières (CSV)</span></button>
          </>}
        </Dropdown></div><WasteDonut unit={wasteUnit} /></article>
    </section>
    <section className="secondary-panels">
      <article className="panel map-card"><div className="panel-heading"><div><span className="panel-icon"><MapPin size={17} /></span><div><h2>Couverture territoriale <InfoTip text="Carte OpenStreetMap des points de collecte suivis. Cliquez sur un marqueur pour son détail, ou agrandissez la carte." /></h2><p>Points actifs et zones prioritaires</p></div></div><button className="text-action" onClick={() => onNavigate('Territoires & zones')} data-tip="Couverture par commune">Explorer <ArrowRight size={14} /></button></div><CollectionMap expanded={mapExpanded} onExpandedChange={setMapExpanded} /><div className="map-legend"><span title="Points en service"><i className="status-dot" /> Opérationnel <b>{network.operational}</b></span><span title="Points en construction ou en étude"><i className="status-dot planned-dot" /> En développement <b>{network.development}</b></span><button onClick={() => setMapExpanded(true)}>Ouvrir la carte <ArrowRight size={13} /></button></div></article>
      <article className="panel performance-panel"><div className="panel-heading"><div><span className="panel-icon"><Target size={17} /></span><div><h2>Performance des points <InfoTip text={`Classement des ${network.operational} points opérationnels selon leur résultat mensuel (recettes − charges). Cliquez sur une ligne pour ouvrir la liste des points.`} /></h2><p>Répartition du réseau actif</p></div></div></div><div className="performance-list">
        <button className="performance-row good" onClick={() => onNavigate('Points de collecte', 'Opérationnel')} data-tip="Résultat mensuel positif, marge confortable"><div className="performance-symbol"><Check size={15} /></div><div><strong>Excédentaires</strong><span>Résultat positif</span></div><b>{performance[0].value}</b><em>{pct(performance[0].value)}</em></button>
        <button className="performance-row warning" onClick={() => onNavigate('Points de collecte', 'Opérationnel')} data-tip="Résultat positif mais marge faible : à suivre"><div className="performance-symbol">!</div><div><strong>À surveiller</strong><span>Marge sous le seuil</span></div><b>{performance[1].value}</b><em>{pct(performance[1].value)}</em></button>
        <button className="performance-row risk" onClick={() => onNavigate('Points de collecte', 'Opérationnel')} data-tip="Résultat négatif : plan d’action requis"><div className="performance-symbol"><ArrowDownRight size={15} /></div><div><strong>Déficitaires</strong><span>Plan d’action requis</span></div><b>{performance[2].value}</b><em>{pct(performance[2].value)}</em></button>
      </div><div className="performance-foot"><span>Sur {network.operational} points opérationnels</span><button className="text-action" onClick={() => onNavigate('Points de collecte')}>Voir l’analyse <ArrowRight size={13} /></button></div></article>
      <article className="panel top-points"><div className="panel-heading"><div><span className="panel-icon"><Building2 size={17} /></span><div><h2>Meilleures performances <InfoTip text="Les points au plus fort excédent mensuel. Utilisez le filtre pour trier par résultat, recettes ou charges ; cliquez sur un point pour le retrouver dans la liste." align="right" /></h2><p>Trié par {sortLabels[sortKey].toLocaleLowerCase('fr')}</p></div></div>
        <Dropdown label="Trier les points" trigger={({ open, toggle }) => <button className="small-icon" aria-label="Trier les points" aria-expanded={open} onClick={toggle} data-tip="Trier"><Filter size={16} /></button>}>
          {(close) => (Object.keys(sortLabels) as SortKey[]).map((k) => <button key={k} role="menuitemradio" aria-checked={k === sortKey} className={k === sortKey ? 'selected' : ''} onClick={() => { setSortKey(k); close() }}><span>Trier par {sortLabels[k].toLocaleLowerCase('fr')}</span>{k === sortKey && <Check size={14} />}</button>)}
        </Dropdown></div><div className="table-scroll"><table><thead><tr><th>Point</th><th>Commune</th><th>Recettes</th><th>Charges</th><th>Résultat</th></tr></thead><tbody>
        {sortedPoints.map((row) => <tr key={row[0]} className="clickable-row" tabIndex={0} title={`Marge : ${(row[4] / row[2] * 100).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} % · cliquer pour ouvrir dans Points de collecte`} onClick={() => onNavigate('Points de collecte', row[0])} onKeyDown={(e) => { if (e.key === 'Enter') onNavigate('Points de collecte', row[0]) }}><td><strong>{row[0]}</strong></td><td>{row[1]}</td><td>{money(row[2])}</td><td>{money(row[3])}</td><td className="positive">+{money(row[4])}</td></tr>)}
      </tbody></table></div><button className="table-link" onClick={() => onNavigate('Points de collecte')}>Consulter tous les points <ArrowRight size={14} /></button></article>
    </section>
    <section className="recommendation"><div className="recommend-icon"><Lightbulb size={20} /></div><div className="recommend-title"><span>À RETENIR <InfoTip text={`Calcul : ${deploymentPoints} points × ${money(deploymentGain / deploymentPoints)} d’excédent mensuel d’un point type (simulation, scénario réaliste).`} /></span><strong>Potentiel de déploiement</strong></div><p>Déployer <strong>{deploymentPoints} points supplémentaires à Gombe</strong> pourrait générer un excédent estimé à <strong>+{money(deploymentGain)}</strong> par mois, selon le scénario réaliste.</p><button className="recommend-button" onClick={onNewStudy}><Calculator size={16} /> Lancer une simulation</button></section>
  </>
}

type SimulationProps = { currency: string; rate: number; onBack: () => void; ctx: ReportContext; onNotify: (message: string) => void; initial: SavedStudy; saved: SavedStudy[]; onSave: (study: SavedStudy) => void; onOpen: (study: SavedStudy) => void; onDelete: (id: string) => void; onEditContext: (input: StudyInput) => void; onNew: () => void }

function Simulation({ currency, rate, onBack, ctx, onNotify, initial, saved: savedStudies, onSave, onOpen, onDelete, onEditContext, onNew }: SimulationProps) {
  const meta = initial.meta
  // Les hypothèses sont conservées en USD ; saisie et résultats s'affichent dans la devise choisie.
  const money = (usd: number) => formatMoney(usd, currency, rate)
  const [scenario, setScenario] = useState<Scenario>(initial.input.scenario)
  const [households, setHouseholds] = useState(initial.input.households)
  const [adoption, setAdoption] = useState(initial.input.adoption)
  const [fee, setFee] = useState(initial.input.fee)
  const [recovery, setRecovery] = useState(initial.input.recovery)
  const [otherRevenue, setOtherRevenue] = useState(initial.input.otherRevenue)
  const [opex, setOpex] = useState(initial.input.opex)
  const [capex, setCapex] = useState(initial.input.capex)
  const [savedAt, setSavedAt] = useState(initial.savedAt)
  const [step, setStep] = useState('results')
  const goStep = (id: string) => { setStep(id); document.getElementById(`sim-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }
  const steps = [{ id: 'context', label: 'Contexte', tip: 'Commune, site, opérateur, mise en service' }, { id: 'potential', label: 'Potentiel', tip: 'Ménages, adhésion, forfait, recouvrement' }, { id: 'investment', label: 'Investissement', tip: 'Coûts et CAPEX' }, { id: 'operations', label: 'Exploitation', tip: 'Charges et valorisation' }, { id: 'results', label: 'Résultats', tip: 'Recettes, résultat, projection' }, { id: 'scenarios', label: 'Scénarios', tip: 'Comparaison des trois hypothèses' }]
  const saveCurrent = () => { const at = new Date().toISOString(); onSave({ meta, input: study, savedAt: at }); setSavedAt(at); onNotify(`Étude « ${meta.name} » enregistrée dans ce navigateur.`) }
  const [exporting, setExporting] = useState(false)
  const study: StudyInput = { scenario, households, adoption, fee, recovery, otherRevenue, opex, capex }
  const { projected, collected, totalIncome, balance, coverage, breakEven, payback, equilibriumFee, scenarioSummaries } = computeStudy(study)
  const changeScenario = (value: Scenario) => { const preset = scenarioPresets[value]; setScenario(value); setAdoption(preset.adoption); setRecovery(preset.recovery); setOtherRevenue(preset.valuation); setOpex(preset.opex) }
  const exportStudy = async () => {
    setExporting(true)
    try { await downloadReport('etude', 'PDF', { ...ctx, study }); onNotify('Rapport PDF de l’étude téléchargé.') } catch { onNotify('La génération du PDF a échoué.') } finally { setExporting(false) }
  }
  return <>
    <div className="page-heading simulation-heading"><div><button className="back-link" onClick={onBack}><ChevronLeft size={16} /> Tableau de bord</button><div className="eyebrow"><span className="eyebrow-dot" /> SIMULATIONS & ÉTUDES <span className="eyebrow-sep">/</span> {meta.commune.toLocaleUpperCase('fr')}</div><h1>{meta.name}</h1><p className="page-description">Point de collecte {meta.id} <span className="heading-dot">·</span> {savedAt ? `Enregistrée le ${new Date(savedAt).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}` : 'Brouillon non enregistré'}</p></div><div className="heading-actions">
      <Dropdown label="Mes études" trigger={({ open, toggle }) => <button className="period-button" aria-expanded={open} onClick={toggle} data-tip="Ouvrir ou supprimer une étude enregistrée"><ClipboardList size={15} /> Mes études ({savedStudies.length}) <ChevronDown size={14} /></button>}>
        {(close) => <div className="study-menu">{savedStudies.length === 0 ? <p className="dropdown-empty">Aucune étude enregistrée. Cliquez sur « Enregistrer » pour conserver celle-ci.</p> : savedStudies.map((st) => <div key={st.meta.id} className={`study-menu-item ${st.meta.id === meta.id ? 'selected' : ''}`}><button onClick={() => { onOpen(st); close() }}><span>{st.meta.name}</span><small>{st.meta.id} · {st.meta.commune} · {new Date(st.savedAt).toLocaleDateString('fr-FR')}</small></button><button className="icon-only" aria-label={`Supprimer ${st.meta.name}`} data-tip="Supprimer" onClick={() => { if (window.confirm(`Supprimer l’étude « ${st.meta.name} » ?`)) onDelete(st.meta.id) }}><Trash2 size={14} /></button></div>)}<button className="study-menu-new" onClick={() => { onNew(); close() }}><Plus size={14} /> Nouvelle étude</button></div>}
      </Dropdown>
      <label className="scenario-select" data-tip="Applique les hypothèses prédéfinies du scénario"><span>Scénario</span><select value={scenario} onChange={(e) => changeScenario(e.target.value as Scenario)}><option>Réaliste</option><option>Pessimiste</option><option>Optimiste</option></select><ChevronDown size={14} /></label><Button className="secondary-button" onClick={exportStudy} disabled={exporting} data-tip="Rapport PDF de cette étude"><FileText data-icon="inline-start" />{exporting ? 'Génération…' : 'Rapport PDF'}</Button><Button className="primary-button" onClick={saveCurrent} data-tip="Enregistrer l’étude dans ce navigateur"><Save data-icon="inline-start" />{savedAt ? 'Mettre à jour' : 'Enregistrer'}</Button></div></div>
    <div className="demo-banner"><Sparkles size={15} /><span><strong>Prototype de simulation</strong> — Cliquez sur « Enregistrer » pour conserver l’étude dans ce navigateur (aucune sauvegarde serveur).</span><button aria-label="Fermer" onClick={(e) => e.currentTarget.parentElement?.remove()}><X size={15} /></button></div>
    <div className="study-context" id="sim-context"><div><span className="context-icon"><MapPin size={17} /></span><div><small>COMMUNE</small><strong>{meta.commune}</strong></div></div><div><span className="context-icon"><Map size={17} /></span><div><small>QUARTIER / SITE</small><strong>{meta.area}</strong></div></div><div><span className="context-icon"><Users size={17} /></span><div><small>MÉNAGES ACCESSIBLES</small><strong>{households.toLocaleString('fr-FR')}</strong></div></div><div><span className="context-icon"><Building2 size={17} /></span><div><small>OPÉRATEUR</small><strong>{meta.operator}</strong></div></div><div><span className="context-icon"><CalendarDays size={17} /></span><div><small>MISE EN SERVICE</small><strong>{meta.start}</strong></div></div><button className="context-edit" onClick={() => onEditContext(study)} data-tip="Modifier le nom, la commune, le site, l’opérateur ou la date"><Pencil size={14} /> Modifier</button></div>
    <nav className="study-steps" aria-label="Étapes de l’étude">{steps.map((st, i) => <button key={st.id} className={st.id === step ? 'step-current' : i < steps.findIndex((x) => x.id === step) ? 'step-done' : ''} aria-current={st.id === step ? 'step' : undefined} onClick={() => goStep(st.id)} title={st.tip}>{i < steps.findIndex((x) => x.id === step) ? <Check size={13} /> : <>{i + 1} </>}<b>{st.label}</b></button>)}</nav>
    <div className="simulation-grid">
      <div className="simulation-left">
        <article className="panel input-panel" id="sim-potential"><div className="panel-heading"><div><span className="panel-icon"><Settings2 size={17} /></span><div><h2>Hypothèses du scénario</h2><p>Ajustez les paramètres de calcul</p></div></div><button className="small-icon" aria-label="Réinitialiser les valeurs" onClick={() => { setHouseholds(1500);setAdoption(60);setFee(5);setRecovery(80);setOtherRevenue(800);setOpex(3000);setCapex(45000);setScenario('Réaliste') }}><RotateCcw size={15} /></button></div>
          <label className="field-row"><span>Ménages accessibles</span><span className="field-input"><input aria-label="Ménages accessibles" type="number" min="0" value={households} onChange={(e) => setHouseholds(Math.max(0, Number(e.target.value)))} /><small>foyers</small></span></label>
          <label className="field-row"><span>Taux d’adhésion</span><span className="field-input"><input aria-label="Taux d’adhésion" type="number" min="0" max="100" value={adoption} onChange={(e) => setAdoption(Math.min(100, Math.max(0, Number(e.target.value))))} /><small>%</small></span></label>
          <label className="field-row"><span>Forfait mensuel</span><MoneyInput label="Forfait mensuel" value={fee} onChange={setFee} currency={currency} rate={rate} step={0.5} /></label>
          <label className="field-row"><span>Taux de recouvrement</span><span className="field-input"><input aria-label="Taux de recouvrement" type="number" min="0" max="100" value={recovery} onChange={(e) => setRecovery(Math.min(100, Math.max(0, Number(e.target.value))))} /><small>%</small></span></label>
        </article>
        <span id="sim-investment" className="anchor" /><span id="sim-operations" className="anchor" /><article className="panel input-panel cost-panel"><div className="panel-heading"><div><span className="panel-icon"><Coins size={17} /></span><div><h2>Structure des coûts</h2><p>Valeurs mensuelles et investissement</p></div></div></div>
          <label className="field-row"><span>Valorisation nette PET & bio-makala</span><MoneyInput label="Valorisation nette PET et bio-makala" value={otherRevenue} onChange={setOtherRevenue} currency={currency} rate={rate} /></label>
          <label className="field-row"><span>Charges d’exploitation (OPEX)</span><MoneyInput label="Charges d’exploitation OPEX" value={opex} onChange={setOpex} currency={currency} rate={rate} /></label>
          <label className="field-row"><span>Investissement initial (CAPEX)</span><MoneyInput label="Investissement initial CAPEX" value={capex} onChange={setCapex} currency={currency} rate={rate} /></label>
          <div className="cost-breakdown"><span>Dont charges fixes <strong>{money(Math.round(opex * .7))}</strong></span><span>Dont charges variables <strong>{money(Math.round(opex * .3))}</strong></span></div>
        </article>
        <div className="assumption-note"><Lightbulb size={15} /><p>Les recettes nettes de valorisation sélectionnées sont de <strong>{money(otherRevenue)}/mois</strong>. Exemple fictif, hors coûts directs de valorisation.</p></div>
      </div>
      <div className="simulation-right">
        <article className="panel results-panel" id="sim-results"><div className="panel-heading"><div><span className="panel-icon"><ChartNoAxesCombined size={17} /></span><div><h2>Résultats financiers</h2><p>Scénario {scenario} · calcul déterministe</p></div></div><span className="live-badge"><span /> EN DIRECT</span></div>
          <div className="result-cards"><div className="result-card income"><span>Recettes mensuelles</span><strong>{money(totalIncome)}</strong><small><ArrowUpRight size={14} /> {money(collected)} abonnements</small></div><div className="result-card charges"><span>Charges mensuelles</span><strong>{money(opex)}</strong><small>OPEX estimé</small></div><div className={`result-card balance ${balance < 0 ? 'negative' : ''}`}><span>Résultat d’exploitation</span><strong>{balance >= 0 ? '+' : '−'}{money(Math.abs(balance))}</strong><small>{balance >= 0 ? 'Excédent mensuel' : 'Déficit à couvrir'}</small></div><div className="result-card coverage"><span>Taux de couverture</span><strong>{coverage.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %</strong><small>Recettes / charges</small></div></div>
          <div className="result-charts"><div className="mini-chart-panel"><div className="subpanel-title"><div><TrendingUp size={15} /><strong>Projection financière · 12 mois</strong></div><span><i className="legend-line rev" /> Recettes <i className="legend-line costs" /> Charges</span></div><FinancialChart cumulative={false} currency={currency} rate={rate} revenueValue={totalIncome} costValue={opex} /></div><div className="revenue-split"><div className="subpanel-title"><div><Layers3 size={15} /><strong>Composition des recettes</strong></div></div><RevenuePie parts={[{ label: 'Abonnements', value: collected, color: '#087f53' }, { label: 'PET & bio-makala', value: otherRevenue, color: '#97bd50' }]} /><div className="split-row"><i className="legend-dot organic" /><span>Abonnements <em>{totalIncome ? (collected / totalIncome * 100).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) : 0} %</em></span><strong>{money(collected)}</strong></div><div className="split-row"><i className="legend-dot plastic" /><span>PET & bio-makala <em>{totalIncome ? (otherRevenue / totalIncome * 100).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) : 0} %</em></span><strong>{money(otherRevenue)}</strong></div><div className="split-total"><span>Total mensuel</span><strong>{money(totalIncome)}</strong></div></div></div>
        </article>
        <div className="bottom-results"><article className="panel viability-panel"><div className="panel-heading"><div><span className="panel-icon"><Target size={17} /></span><div><h2>Indicateurs de viabilité</h2><p>Indicateurs opérationnels simplifiés</p></div></div></div><div className="viability-row"><span>Abonnés prévisionnels</span><strong>{projected.toLocaleString('fr-FR')}</strong></div><div className="viability-row"><span>Seuil de rentabilité</span><strong>{breakEven.toLocaleString('fr-FR')} abonnés</strong></div><div className="viability-row"><span>Tarif d’équilibre indicatif</span><strong>{money(equilibriumFee)}</strong></div><div className="viability-row"><span>Retour sur investissement</span><strong>{payback ? `${payback.toLocaleString('fr-FR',{maximumFractionDigits:1})} ans` : 'Non atteint'}</strong></div><div className={`viability-status ${balance > 0 ? '' : 'status-negative'}`}><Check size={15} />{balance > 0 ? 'Équilibre opérationnel atteint' : 'Ajustement du modèle nécessaire'}</div></article>
          <article className="panel scenario-panel" id="sim-scenarios"><div className="panel-heading"><div><span className="panel-icon"><SlidersHorizontal size={17} /></span><div><h2>Comparaison des scénarios</h2><p>Trois hypothèses de travail</p></div></div></div>          <div className="scenario-table-wrap"><table className="scenario-table"><thead><tr><th>Indicateur</th>{scenarioNames.map((name) => <th key={name} className={scenario === name ? 'scenario-selected' : ''}>{name}</th>)}</tr></thead><tbody>
            {[
              { label: 'Taux d’adhésion', values: scenarioSummaries.map((item) => `${item.adoption} %`) },
              { label: 'Taux de recouvrement', values: scenarioSummaries.map((item) => `${item.recovery} %`) },
              { label: 'Abonnés prévisionnels', values: scenarioSummaries.map((item) => item.subscribers.toLocaleString('fr-FR')) },
              { label: 'Valorisation nette', values: scenarioSummaries.map((item) => money(item.valuation)) },
              { label: 'Recettes mensuelles', values: scenarioSummaries.map((item) => money(item.revenue)) },
              { label: 'Charges mensuelles', values: scenarioSummaries.map((item) => money(item.opex)) },
              { label: 'Résultat mensuel', values: scenarioSummaries.map((item) => money(item.balance)) },
            ].map((row) => <tr key={row.label}><td>{row.label}</td>{row.values.map((value, index) => <td key={`${row.label}-${index}`} className={scenario === scenarioNames[index] ? 'scenario-selected' : ''}>{value}</td>)}</tr>)}
          </tbody></table></div><button className="scenario-reset" onClick={() => changeScenario(scenario === 'Réaliste' ? 'Pessimiste' : 'Réaliste')}>Basculer de scénario <ArrowRight size={13} /></button></article></div>
        <article className="recommendation simulation-recommend"><div className="recommend-icon"><Lightbulb size={19} /></div><div className="recommend-title"><span>RECOMMANDATION</span><strong>{balance > 0 ? 'Scénario opérationnellement viable' : 'Réviser les hypothèses de rentabilité'}</strong></div><p>{balance > 0 ? `Le point génère un excédent mensuel estimé à ${money(balance)}. Confirmez le tarif, le recouvrement et les débouchés de valorisation avant validation.` : `Le déficit mensuel estimé est de ${money(Math.abs(balance))}. Révisez le tarif, le nombre d’abonnés ou la structure de coûts.`}</p><span className="recommend-confidence">À valider par l’équipe financière</span></article>
      </div>
    </div>
  </>
}

const KINSHASA_COMMUNES = ['Bandalungwa', 'Barumbu', 'Bumbu', 'Gombe', 'Kalamu', 'Kasa-Vubu', 'Kimbanseke', 'Kinshasa', 'Kintambo', 'Kisenso', 'Lemba', 'Limete', 'Lingwala', 'Makala', 'Maluku', 'Masina', 'Matete', 'Mont-Ngafula', 'Ndjili', 'Ngaba', 'Ngaliema', 'Ngiri-Ngiri', 'Nsele', 'Selembao']
const MONTHS_FR = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre']
const toMonthInput = (label: string) => { const [m, y] = label.split(' '); const i = MONTHS_FR.findIndex((x) => x.toLocaleLowerCase('fr') === (m ?? '').toLocaleLowerCase('fr')); return i >= 0 && y ? `${y}-${String(i + 1).padStart(2, '0')}` : '' }
const fromMonthInput = (value: string) => { const [y, m] = value.split('-'); return y && m ? `${MONTHS_FR[Number(m) - 1]} ${y}` : '' }
export type StudyForm = { meta: StudyMeta; households: number; scenario: Scenario }

function StudyDialog({ mode, initial, takenIds, onClose, onSubmit }: { mode: 'create' | 'edit'; initial: StudyForm; takenIds: string[]; onClose: () => void; onSubmit: (form: StudyForm) => void }) {
  const [form, setForm] = useState(initial)
  const [idTouched, setIdTouched] = useState(mode === 'edit')
  const [error, setError] = useState('')
  const set = (patch: Partial<StudyMeta>) => setForm((f) => ({ ...f, meta: { ...f.meta, ...patch } }))
  const changeCommune = (commune: string) => { set({ commune }); if (!idTouched) set({ commune, id: suggestId(commune, takenIds) }) }
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const m = form.meta
    if (!m.name.trim() || !m.id.trim() || !m.area.trim() || !m.operator.trim() || !m.start) { setError('Tous les champs marqués * sont obligatoires.'); return }
    if (!/^[A-Z]{2,4}-\d{3}$/.test(m.id.trim())) { setError('Identifiant attendu au format ABC-012.'); return }
    if (mode === 'create' && takenIds.includes(m.id.trim())) { setError(`L’identifiant ${m.id} est déjà utilisé par une étude enregistrée.`); return }
    if (!(form.households >= 50 && form.households <= 50000)) { setError('Ménages accessibles : entre 50 et 50 000.'); return }
    onSubmit({ ...form, meta: { ...m, name: m.name.trim(), id: m.id.trim(), area: m.area.trim(), operator: m.operator.trim() } })
  }
  return <div className="dialog-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}><section className="study-dialog study-dialog-wide" role="dialog" aria-modal="true" aria-labelledby="dialog-title"><div className="dialog-top"><span className="dialog-icon"><ClipboardList size={20} /></span><button className="icon-button" onClick={onClose} aria-label="Fermer"><X size={18} /></button></div><p className="eyebrow">{mode === 'create' ? 'NOUVELLE SIMULATION' : 'CONTEXTE DE L’ÉTUDE'}</p><h2 id="dialog-title">{mode === 'create' ? 'Démarrer une étude' : 'Modifier le contexte'}</h2><p className="dialog-copy">{mode === 'create' ? 'Renseignez le point de collecte étudié. Les hypothèses financières partent du scénario choisi et restent modifiables ensuite.' : 'Les hypothèses financières saisies sont conservées.'}</p>
    <form onSubmit={submit} className="dialog-form">
      <label className="dialog-field span-2">Nom de l’étude *<input autoFocus required maxLength={80} value={form.meta.name} onChange={(e) => set({ name: e.target.value })} placeholder="Ex. Rentabilité — Lemba Livulu" /></label>
      <label className="dialog-field">Commune *<select value={form.meta.commune} onChange={(e) => changeCommune(e.target.value)}>{KINSHASA_COMMUNES.map((c) => <option key={c} value={c === 'Gombe' ? 'La Gombe' : c}>{c}</option>)}</select></label>
      <label className="dialog-field">Identifiant du point *<input required value={form.meta.id} onChange={(e) => { setIdTouched(true); set({ id: e.target.value.toUpperCase() }) }} placeholder="GOM-013" title="Format : 3 lettres, tiret, 3 chiffres" /></label>
      <label className="dialog-field">Quartier / site *<input required maxLength={60} value={form.meta.area} onChange={(e) => set({ area: e.target.value })} placeholder="Ex. Marché central" /></label>
      <label className="dialog-field">Opérateur *<input required list="operators" maxLength={60} value={form.meta.operator} onChange={(e) => set({ operator: e.target.value })} placeholder="Ex. ECOCOLLECT SARL" /><datalist id="operators"><option value="ECOCOLLECT SARL" /><option value="REGEDEK (en régie)" /><option value="Coopérative locale" /></datalist></label>
      <label className="dialog-field">Mise en service *<input required type="month" value={toMonthInput(form.meta.start)} onChange={(e) => set({ start: fromMonthInput(e.target.value) })} /></label>
      <label className="dialog-field">Ménages accessibles *<input required type="number" min={50} max={50000} step={50} value={form.households} onChange={(e) => setForm((f) => ({ ...f, households: Number(e.target.value) }))} /></label>
      {mode === 'create' && <label className="dialog-field span-2">Scénario de départ<select value={form.scenario} onChange={(e) => setForm((f) => ({ ...f, scenario: e.target.value as Scenario }))}>{scenarioNames.map((n) => <option key={n}>{n}</option>)}</select></label>}
      {error && <p className="dialog-error span-2" role="alert">{error}</p>}
      <div className="dialog-note span-2"><Sparkles size={15} />Données enregistrées dans ce navigateur uniquement</div>
      <div className="dialog-actions span-2"><button type="button" className="secondary-button" onClick={onClose}>Annuler</button><Button type="submit" className="primary-button">{mode === 'create' ? <><Plus data-icon="inline-start" />Créer l’étude</> : <><Check data-icon="inline-start" />Enregistrer le contexte</>}</Button></div>
    </form></section></div>
}

export default function RegedekDashboard() {
  const [active, setActive] = useState('Tableau de bord')
  const [profile, setProfile] = useState<Profile>(defaultProfile)
  useEffect(() => {
    const stored = findProfile(window.localStorage.getItem(PROFILE_KEY)) ?? defaultProfile
    setProfile(stored)
    setActive(window.localStorage.getItem(START_PAGE_KEY) || stored.startPage)
    window.localStorage.removeItem(START_PAGE_KEY)
  }, [])
  const [fx, setFx] = useState<FxSettings>(defaultFx)
  useEffect(() => { setFx(loadFx()) }, [])
  const currency = fx.currency
  const updateFx = (next: FxSettings) => { saveFx(next, fx); setFx(next) }
  // Grille tarifaire enregistrée : appliquée à la source de données avant le rendu des pages.
  const [tariffState, setTariffState] = useState<TariffState>(defaultTariffState)
  useEffect(() => { const stored = loadTariffs(); applyTariffState(stored); setTariffState(stored) }, [])
  const updateTariffs = (next: TariffState) => { saveTariffs(next); applyTariffState(next); setTariffState(next) }
  // Hypothèses du plan d’investissement : partagées par les pages investisseurs et le dossier PDF.
  const [invest, setInvest] = useState<InvestAssumptions>(defaultInvest)
  useEffect(() => { setInvest(loadInvest()) }, [])
  const updateInvest = (next: InvestAssumptions) => { saveInvest(next); setInvest(next) }
  const setCurrency = (value: Currency) => updateFx({ ...fx, currency: value })
  const [mobileOpen, setMobileOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  useEffect(() => { setCollapsed(window.localStorage.getItem('regedek-sidebar-collapsed') === '1') }, [])
  const toggleCollapsed = () => setCollapsed((value) => {
    window.localStorage.setItem('regedek-sidebar-collapsed', value ? '0' : '1')
    return !value
  })
  // Études de rentabilité : étude ouverte, liste enregistrée et formulaire de création / contexte.
  const [current, setCurrent] = useState<SavedStudy>(defaultSavedStudy)
  const [studies, setStudies] = useState<SavedStudy[]>([])
  const [simKey, setSimKey] = useState(0)
  useEffect(() => { const list = loadStudies(); setStudies(list); if (list[0]) setCurrent(list[0]) }, [])
  const [studyDialog, setStudyDialog] = useState<null | { mode: 'create' | 'edit'; input?: StudyInput }>(null)
  const openStudy = (study: SavedStudy) => { setCurrent(study); setSimKey((k) => k + 1); setActive('Simulations & études') }
  const [pendingQuery, setPendingQuery] = useState('')
  const [toast, setToast] = useState('')
  useEffect(() => {
    if (!toast) return
    const timeout = window.setTimeout(() => setToast(''), 3500)
    return () => window.clearTimeout(timeout)
  }, [toast])
  const isSimulation = active === 'Simulations & études'
  const modulePages = navigation.map((item) => item.label).filter((label) => label !== 'Tableau de bord' && label !== 'Simulations & études' && label !== 'Documentation' && label !== 'Paramètres' && label !== 'Plan d’investissement' && label !== 'Risques & sensibilité')
  const navigate = (label: string, query = '') => { setActive(label); setPendingQuery(query); setToast('') }
  const takenIds = studies.map((st) => st.meta.id)
  const submitStudy = (form: StudyForm) => {
    if (studyDialog?.mode === 'edit') {
      const base = studyDialog.input ?? current.input
      const next: SavedStudy = { meta: form.meta, input: { ...base, households: form.households }, savedAt: current.savedAt }
      if (current.savedAt) { if (form.meta.id !== current.meta.id) deleteStudy(current.meta.id); setStudies(saveStudy({ ...next, savedAt: new Date().toISOString() })) }
      openStudy(next); setToast('Contexte de l’étude mis à jour.')
    } else {
      const preset = scenarioPresets[form.scenario]
      openStudy({ meta: form.meta, input: { ...defaultStudy, scenario: form.scenario, households: form.households, adoption: preset.adoption, recovery: preset.recovery, otherRevenue: preset.valuation, opex: preset.opex }, savedAt: '' })
      setToast(`Étude « ${form.meta.name} » créée — pensez à l’enregistrer.`)
    }
    setStudyDialog(null)
  }
  const newStudyForm = (): StudyForm => { const commune = 'Lemba'; return { meta: { id: suggestId(commune, takenIds), name: '', commune, area: '', operator: 'ECOCOLLECT SARL', start: 'Mars 2027' }, households: 1500, scenario: 'Réaliste' } }
  const reportCtx: ReportContext = { currency, rate: fx.rate, profileName: profile.name, profileRole: profile.role, invest }
  const exportInvestor = async (format: 'PDF' | 'CSV') => {
    try { await downloadReport('investisseur', format, reportCtx); setToast(format === 'PDF' ? 'Dossier investisseur PDF téléchargé.' : 'Plan d’investissement exporté en CSV.') } catch { setToast('L’export a échoué. Réessayez.') }
  }
  const exportReport = async (id: ReportId, format: 'PDF' | 'CSV') => {
    try { await downloadReport(id, format, reportCtx); setToast(`Rapport ${format} téléchargé.`) } catch { setToast('L’export a échoué. Réessayez.') }
  }
  const exportSynthesis = async (format: 'PDF' | 'CSV') => {
    try { await downloadReport('synthese', format, reportCtx); setToast(format === 'PDF' ? 'Synthèse exécutive PDF téléchargée.' : 'Indicateurs exportés en CSV.') } catch { setToast('L’export a échoué. Réessayez.') }
  }
  return <div className={`app-shell ${collapsed ? 'is-collapsed' : ''}`}><Sidebar active={active} onNavigate={navigate} mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} collapsed={collapsed} onToggleCollapse={toggleCollapsed} profile={profile} /><div className="app-main"><Topbar onMenu={() => setMobileOpen(true)} onHelp={() => navigate('Documentation')} onSettings={() => navigate('Paramètres')} currency={currency} rate={fx.rate} setCurrency={setCurrency} profile={profile} onSearch={(t) => navigate(t.page, t.query)} fx={fx} tariffs={tariffState} invest={invest} onNavigate={navigate} /><main className="workspace-content">{isSimulation ? <Simulation key={`${current.meta.id}-${simKey}`} currency={currency} rate={fx.rate} onBack={() => setActive('Tableau de bord')} ctx={reportCtx} onNotify={setToast} initial={current} saved={studies} onSave={(st) => { setStudies(saveStudy(st)); setCurrent(st) }} onOpen={openStudy} onDelete={(id) => { setStudies(deleteStudy(id)); if (id === current.meta.id) setCurrent((c) => ({ ...c, savedAt: '' })); setToast('Étude supprimée.') }} onEditContext={(input) => setStudyDialog({ mode: 'edit', input })} onNew={() => setStudyDialog({ mode: 'create' })} /> : active === 'Tableau de bord' ? <>
      <Dashboard currency={currency} rate={fx.rate} onNewStudy={() => setStudyDialog({ mode: 'create' })} onExportPdf={() => exportSynthesis('PDF')} onNavigate={navigate} onReport={exportReport} />
      <div className="page-bottom"><span>© 2026 REGEDEK · SmartWaste</span><span>Démonstration — données fictives</span><button onClick={() => exportSynthesis('PDF')}><FileText size={13} /> Synthèse PDF</button><button onClick={() => exportSynthesis('CSV')}><Download size={13} /> Indicateurs CSV</button></div>
    </> : active === 'Documentation' ? <DocumentationPage onNavigate={navigate} /> : active === 'Rapports' ? <ReportsPage ctx={reportCtx} /> : active === 'Plan d’investissement' ? <InvestmentPlanPage ctx={reportCtx} assumptions={invest} onChange={updateInvest} onExport={exportInvestor} onNavigate={navigate} /> : active === 'Risques & sensibilité' ? <RiskPage ctx={reportCtx} assumptions={invest} onChange={updateInvest} onExport={exportInvestor} onNavigate={navigate} /> : active === 'Paramètres' ? <SettingsPage fx={fx} onChange={updateFx} onNotify={setToast} /> : modulePages.includes(active) ? <ModulePage key={`${active}|${pendingQuery}`} initialQuery={pendingQuery} page={active} ctx={reportCtx} profile={profile} tariffs={tariffState} onTariffsChange={updateTariffs} /> : <Dashboard currency={currency} rate={fx.rate} onNewStudy={() => setStudyDialog({ mode: 'create' })} onExportPdf={() => exportSynthesis('PDF')} onNavigate={navigate} onReport={exportReport} />}{toast && <div className="toast-message" role="status"><Check size={16} />{toast}<button aria-label="Fermer le message" onClick={() => setToast('')}><X size={14} /></button></div>}</main></div>{studyDialog && <StudyDialog mode={studyDialog.mode} initial={studyDialog.mode === 'edit' ? { meta: current.meta, households: studyDialog.input?.households ?? current.input.households, scenario: current.input.scenario } : newStudyForm()} takenIds={studyDialog.mode === 'edit' ? takenIds.filter((id) => id !== current.meta.id) : takenIds} onClose={() => setStudyDialog(null)} onSubmit={submitStudy} />}</div>
}

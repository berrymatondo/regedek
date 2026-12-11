'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import ModulePage from '@/components/module-page'
import DocumentationPage from '@/components/documentation-page'
import CollectionMap from '@/components/collection-map'
import { defaultProfile, findProfile, PROFILE_KEY, START_PAGE_KEY, type Profile } from '@/lib/profiles'
import {
  ArrowDownRight, ArrowRight, ArrowUpRight, Bell, BookOpen, Calculator, CalendarDays,
  Check, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, ClipboardList, Download,
  FileBarChart, Filter, Leaf, Lightbulb, Map, MapPin, Menu, MoreHorizontal, Plus,
  Recycle, Search, Settings2, SlidersHorizontal, Sparkles, Target, TrendingUp, Wallet,
  X, Building2, Users, Coins, Truck, Layers3, ChartNoAxesCombined, RotateCcw, LifeBuoy,
  PanelLeftClose, PanelLeftOpen, LogOut, UserRound,
} from 'lucide-react'

type Scenario = 'Réaliste' | 'Pessimiste' | 'Optimiste'
type NavItem = { label: string; icon: typeof MapPin; section?: string }

const navigation: NavItem[] = [
  { label: 'Tableau de bord', icon: ChartNoAxesCombined, section: 'PILOTAGE' },
  { label: 'Points de collecte', icon: MapPin },
  { label: 'Territoires & zones', icon: Map },
  { label: 'Simulations & études', icon: Calculator, section: 'ANALYSE' },
  { label: 'Scénarios', icon: SlidersHorizontal },
  { label: 'Tarification', icon: Wallet },
  { label: 'Investissements', icon: Layers3 },
  { label: 'Valorisation', icon: Recycle, section: 'OPÉRATIONS' },
  { label: 'Répartition des recettes', icon: TrendingUp },
  { label: 'Rapports', icon: FileBarChart, section: 'RESSOURCES' },
  { label: 'Référentiels', icon: BookOpen },
  { label: 'Documentation', icon: LifeBuoy },
]

const formatMoney = (value: number, currency = 'USD') => new Intl.NumberFormat('fr-FR', {
  style: 'currency', currency, maximumFractionDigits: 0,
}).format(value)

function Sidebar({ active, onNavigate, mobileOpen, onClose, collapsed, onToggleCollapse, profile }: {
  active: string; onNavigate: (label: string) => void; mobileOpen: boolean; onClose: () => void; collapsed: boolean; onToggleCollapse: () => void; profile: Profile
}) {
  return <>
    {mobileOpen && <button aria-label="Fermer le menu" className="sidebar-scrim" onClick={onClose} />}
    <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''} ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <div className="brand-lockup">
        <div className="brand-mark"><Recycle size={28} strokeWidth={2.4} /></div>
        <div><strong>REGEDEK</strong><span>SmartWaste <i>•</i> Kinshasa</span></div>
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
        <div className="sidebar-footer"><div className="footer-city"><MapPin size={15} /> Kinshasa, RDC</div><span>Plateforme d’aide à la décision</span></div>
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
      <Link role="menuitem" href="/" className="user-dropdown-item"><LogOut size={15} /> Retour à l’accueil</Link>
    </div>}
  </div>
}

function Topbar({ onMenu, onHelp, currency, setCurrency, profile }: { onMenu: () => void; onHelp: () => void; currency: string; setCurrency: (c: string) => void; profile: Profile }) {
  return <header className="topbar">
    <button className="icon-button menu-toggle" aria-label="Ouvrir le menu" onClick={onMenu}><Menu size={21} /></button>
    <div className="topbar-title"><span>SmartWaste</span><span className="topbar-divider">/</span><span className="topbar-subtitle">Pilotage économique des déchets</span></div>
    <div className="topbar-actions">
      <label className="currency-select"><span className="sr-only">Devise</span><select value={currency} onChange={(e) => setCurrency(e.target.value)}><option value="USD">USD</option><option value="CDF">CDF</option></select><ChevronDown size={13} /></label>
      <button className="icon-button search-button" aria-label="Rechercher"><Search size={18} /></button>
      <button className="icon-button notification-button" aria-label="Notifications"><Bell size={18} /><i /></button>
      <button className="icon-button help-button" aria-label="Aide — ouvrir la documentation" title="Documentation" onClick={onHelp}><CircleHelp size={18} /></button>
      <UserMenu profile={profile} />
    </div>
  </header>
}

function MetricCard({ label, value, change, icon: Icon, tone = 'green', footnote }: {
  label: string; value: string; change?: string; icon: typeof MapPin; tone?: string; footnote?: string
}) {
  return <article className="metric-card">
    <div className={`metric-icon ${tone}`}><Icon size={18} strokeWidth={2} /></div>
    <p className="metric-label">{label}</p><strong className="metric-value">{value}</strong>
    {change && <span className="metric-change"><ArrowUpRight size={14} />{change}</span>}
    {footnote && <span className="metric-footnote">{footnote}</span>}
  </article>
}

function FinancialChart({ cumulative, currency, revenueValue, costValue }: { cumulative: boolean; currency: string; revenueValue?: number; costValue?: number }) {
  const revenue = cumulative ? [1200, 2800, 5000, 7800, 11100, 14900, 19100, 23600, 28300, 33200, 38300, 43600] : revenueValue !== undefined ? Array(12).fill(revenueValue) as number[] : [1200, 1600, 2200, 2800, 3300, 3800, 4200, 4500, 4700, 4900, 5100, 5300]
  const costs = cumulative ? [3000, 6000, 9050, 12100, 15200, 18300, 21500, 24700, 27950, 31200, 34500, 37900] : costValue !== undefined ? Array(12).fill(costValue) as number[] : [3000, 3000, 3050, 3050, 3100, 3100, 3200, 3200, 3250, 3300, 3300, 3400]
  const max = cumulative ? 45000 : Math.max(6000, Math.ceil(Math.max(revenueValue ?? 0, costValue ?? 0) / 1000) * 1000)
  const x = (i: number) => 44 + (i * 640) / 11
  const y = (n: number) => 170 - (n / max) * 148
  const points = (values: number[]) => values.map((v, i) => `${x(i)},${y(v)}`).join(' ')
  const labels = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc']
  return <div className="chart-wrap">
    <svg className="line-chart" viewBox="0 0 710 218" role="img" aria-label={`Projection ${cumulative ? 'cumulée' : 'mensuelle'} des recettes et charges sur douze mois`}>
      {[0, 1, 2, 3, 4].map((i) => <g key={i}><line x1="42" x2="690" y1={22 + i * 37} y2={22 + i * 37} className="chart-grid" /><text x="35" y={26 + i * 37} textAnchor="end" className="axis-label">{cumulative ? `${Math.round((max * (4 - i)) / 4 / 1000)}k` : `${Math.round((max * (4 - i)) / 4 / 1000)}k`}</text></g>)}
      <polygon points={`44,170 ${points(revenue)} 684,170`} className="chart-area" />
      <polyline points={points(revenue)} className="chart-line revenue-line" />
      <polyline points={points(costs)} className="chart-line cost-line" />
      {revenue.map((v, i) => <circle key={`r${i}`} cx={x(i)} cy={y(v)} r="3.3" className="chart-dot revenue-dot" />)}
      {costs.map((v, i) => <circle key={`c${i}`} cx={x(i)} cy={y(v)} r="3" className="chart-dot cost-dot" />)}
      {labels.map((label, i) => <text key={label} x={x(i)} y="198" textAnchor="middle" className="axis-label month-label">{label}</text>)}
      <text x="682" y={y(revenue[11]) - 8} textAnchor="end" className="end-label green-label">{formatMoney(revenue[11], currency)}</text>
    </svg>
  </div>
}

function WasteDonut() {
  return <div className="donut-layout">
    <div className="donut"><div className="donut-center"><strong>3 480</strong><span>tonnes / mois</span></div></div>
    <div className="donut-legend">
      <div><i className="legend-dot organic" /><span>Organiques</span><strong>40 %</strong></div>
      <div><i className="legend-dot plastic" /><span>Plastiques (PET)</span><strong>15 %</strong></div>
      <div><i className="legend-dot recycle" /><span>Autres recyclables</span><strong>10 %</strong></div>
      <div><i className="legend-dot residual" /><span>Résiduels</span><strong>35 %</strong></div>
    </div>
  </div>
}

function Dashboard({ currency, onNewStudy, onOpenStudy }: { currency: string; onNewStudy: () => void; onOpenStudy: () => void }) {
  const [cumulative, setCumulative] = useState(false)
  const [mapExpanded, setMapExpanded] = useState(false)
  return <>
    <div className="page-heading">
      <div><div className="eyebrow"><span className="eyebrow-dot" /> VUE D’ENSEMBLE <span className="eyebrow-sep">/</span> KINSHASA</div><h1>Tableau de bord</h1><p className="page-description">La performance du réseau, en un seul regard.</p></div>
      <div className="heading-actions"><button className="period-button"><CalendarDays size={16} /> Jan. — Juin 2026 <ChevronDown size={14} /></button><Button className="primary-button" onClick={onNewStudy}><Plus data-icon="inline-start" /> Nouvelle étude</Button></div>
    </div>
    <div className="demo-banner"><Sparkles size={15} /><span><strong>Mode démonstration</strong> — Les indicateurs affichés sont des données fictives, à valider avec les équipes REGEDEK.</span><button aria-label="Fermer" onClick={(e) => e.currentTarget.parentElement?.remove()}><X size={15} /></button></div>
    <section className="metric-grid" aria-label="Indicateurs clés">
      <MetricCard label="Points de collecte" value="34 / 400" change="8,5 % du réseau" icon={MapPin} footnote="2 livrés · 32 en développement" />
      <MetricCard label="Ménages abonnés" value="28 560" change="12,4 % vs. période préc." icon={Users} tone="lime" />
      <MetricCard label="Recettes mensuelles" value={formatMoney(142800, currency)} change="18,7 % vs. période préc." icon={Coins} tone="soft" />
      <MetricCard label="Charges mensuelles" value={formatMoney(118400, currency)} change="9,6 % vs. période préc." icon={Truck} tone="soft" />
      <MetricCard label="Excédent d’exploitation" value={`+${formatMoney(24400, currency)}`} change="Marge opérationnelle · 17,1 %" icon={TrendingUp} tone="lime" />
      <MetricCard label="Déchets collectés" value="3 480 t" change="15,2 % vs. période préc." icon={Recycle} tone="green" />
    </section>
    <section className="primary-panels">
      <article className="panel financial-panel">
        <div className="panel-heading"><div><span className="panel-icon"><TrendingUp size={17} /></span><div><h2>Évolution financière du réseau</h2><p>Recettes et charges prévisionnelles</p></div></div><div className="segmented"><button className={!cumulative ? 'selected' : ''} onClick={() => setCumulative(false)}>Mensuel</button><button className={cumulative ? 'selected' : ''} onClick={() => setCumulative(true)}>Cumulé</button></div></div>
        <FinancialChart cumulative={cumulative} currency={currency} />
        <div className="chart-legend"><span><i className="legend-line rev" /> Recettes</span><span><i className="legend-line costs" /> Charges</span><span className="chart-period">Projection · 12 mois</span></div>
      </article>
      <article className="panel waste-panel"><div className="panel-heading"><div><span className="panel-icon"><Recycle size={17} /></span><div><h2>Répartition des déchets</h2><p>Volumes collectés par filière</p></div></div><button className="small-icon" aria-label="Plus d’options"><MoreHorizontal size={19} /></button></div><WasteDonut /></article>
    </section>
    <section className="secondary-panels">
      <article className="panel map-card"><div className="panel-heading"><div><span className="panel-icon"><MapPin size={17} /></span><div><h2>Couverture territoriale</h2><p>Points actifs et zones prioritaires</p></div></div><button className="text-action" onClick={() => onOpenStudy()}>Explorer <ArrowRight size={14} /></button></div><CollectionMap expanded={mapExpanded} onExpandedChange={setMapExpanded} /><div className="map-legend"><span><i className="status-dot" /> Opérationnel <b>20</b></span><span><i className="status-dot planned-dot" /> En développement <b>12</b></span><button onClick={() => setMapExpanded(true)}>Ouvrir la carte <ArrowRight size={13} /></button></div></article>
      <article className="panel performance-panel"><div className="panel-heading"><div><span className="panel-icon"><Target size={17} /></span><div><h2>Performance des points</h2><p>Répartition du réseau actif</p></div></div></div><div className="performance-list"><div className="performance-row good"><div className="performance-symbol"><Check size={15} /></div><div><strong>Excédentaires</strong><span>Résultat positif</span></div><b>20</b><em>58,8 %</em></div><div className="performance-row warning"><div className="performance-symbol">!</div><div><strong>À surveiller</strong><span>Marge sous le seuil</span></div><b>9</b><em>26,5 %</em></div><div className="performance-row risk"><div className="performance-symbol"><ArrowDownRight size={15} /></div><div><strong>Déficitaires</strong><span>Plan d’action requis</span></div><b>5</b><em>14,7 %</em></div></div><div className="performance-foot"><span>Sur 34 points renseignés</span><button className="text-action" onClick={onOpenStudy}>Voir l’analyse <ArrowRight size={13} /></button></div></article>
      <article className="panel top-points"><div className="panel-heading"><div><span className="panel-icon"><Building2 size={17} /></span><div><h2>Meilleures performances</h2><p>Points de collecte par excédent mensuel</p></div></div><button className="small-icon" aria-label="Filtrer les points"><Filter size={16} /></button></div><div className="table-scroll"><table><thead><tr><th>Point</th><th>Commune</th><th>Recettes</th><th>Charges</th><th>Résultat</th></tr></thead><tbody>
        {[['GOM-001','Gombe','7 500','5 200','+2 300'],['GOM-004','Gombe','6 800','4 900','+1 900'],['GOM-002','Gombe','6 200','4 500','+1 700'],['GOM-006','Gombe','5 400','4 000','+1 400']].map((row) => <tr key={row[0]}><td><strong>{row[0]}</strong></td><td>{row[1]}</td><td>{row[2]}</td><td>{row[3]}</td><td className="positive">+{currency === 'USD' ? '$' : 'FC'}{row[4].replace('+', '')}</td></tr>)}
      </tbody></table></div><button className="table-link" onClick={onOpenStudy}>Consulter tous les points <ArrowRight size={14} /></button></article>
    </section>
    <section className="recommendation"><div className="recommend-icon"><Lightbulb size={20} /></div><div className="recommend-title"><span>À RETENIR</span><strong>Potentiel de déploiement</strong></div><p>Déployer <strong>10 points supplémentaires à Gombe</strong> pourrait générer un excédent estimé à <strong>+12 000 {currency}</strong> par mois, selon le scénario réaliste.</p><button className="recommend-button" onClick={onNewStudy}><Calculator size={16} /> Lancer une simulation</button></section>
  </>
}

function Simulation({ currency, onBack }: { currency: string; onBack: () => void }) {
  const [scenario, setScenario] = useState<Scenario>('Réaliste')
  const [households, setHouseholds] = useState(1500)
  const [adoption, setAdoption] = useState(60)
  const [fee, setFee] = useState(5)
  const [recovery, setRecovery] = useState(80)
  const [otherRevenue, setOtherRevenue] = useState(800)
  const [opex, setOpex] = useState(3000)
  const [capex, setCapex] = useState(45000)
  const [saved, setSaved] = useState(false)
  const householdsByScenario: Record<Scenario, number> = { Pessimiste: 40, Réaliste: 60, Optimiste: 80 }
  const recoveryByScenario: Record<Scenario, number> = { Pessimiste: 60, Réaliste: 80, Optimiste: 95 }
  const valuationByScenario: Record<Scenario, number> = { Pessimiste: 300, Réaliste: 800, Optimiste: 1200 }
  const opexByScenario: Record<Scenario, number> = { Pessimiste: 3500, Réaliste: 3000, Optimiste: 3200 }
  const scenarioNames: Scenario[] = ['Pessimiste', 'Réaliste', 'Optimiste']
  const projected = Math.round(households * adoption / 100)
  const collected = Math.round(projected * fee * recovery / 100)
  const totalIncome = collected + otherRevenue
  const balance = totalIncome - opex
  const coverage = opex > 0 ? (totalIncome / opex) * 100 : 0
  const breakEven = Math.max(0, Math.ceil((opex - otherRevenue) / (fee * recovery / 100 || 1)))
  const payback = balance > 0 ? capex / (balance * 12) : null
  const scenarioSummaries = scenarioNames.map((name) => {
    const isActive = name === scenario
    const scenarioAdoption = isActive ? adoption : householdsByScenario[name]
    const scenarioRecovery = isActive ? recovery : recoveryByScenario[name]
    const scenarioValuation = isActive ? otherRevenue : valuationByScenario[name]
    const scenarioOpex = isActive ? opex : opexByScenario[name]
    const subscribers = Math.round(households * scenarioAdoption / 100)
    const revenue = Math.round(subscribers * fee * scenarioRecovery / 100) + scenarioValuation
    return { name, adoption: scenarioAdoption, recovery: scenarioRecovery, valuation: scenarioValuation, subscribers, revenue, opex: scenarioOpex, balance: revenue - scenarioOpex }
  })
  const changeScenario = (value: Scenario) => { setScenario(value); setAdoption(householdsByScenario[value]); setRecovery(recoveryByScenario[value]); setOtherRevenue(valuationByScenario[value]); setOpex(opexByScenario[value]) }
  return <>
    <div className="page-heading simulation-heading"><div><button className="back-link" onClick={onBack}><ChevronLeft size={16} /> Tableau de bord</button><div className="eyebrow"><span className="eyebrow-dot" /> SIMULATIONS & ÉTUDES <span className="eyebrow-sep">/</span> GOMBE</div><h1>Nouvelle étude de rentabilité</h1><p className="page-description">Point de collecte GOM-001 <span className="heading-dot">·</span> Brouillon local</p></div><div className="heading-actions"><label className="scenario-select"><span>Scénario</span><select value={scenario} onChange={(e) => changeScenario(e.target.value as Scenario)}><option>Réaliste</option><option>Pessimiste</option><option>Optimiste</option></select><ChevronDown size={14} /></label><Button className="primary-button" onClick={() => setSaved(true)}><Check data-icon="inline-start" />{saved ? 'Étude enregistrée' : 'Enregistrer'}</Button></div></div>
    <div className="demo-banner"><Sparkles size={15} /><span><strong>Prototype de simulation</strong> — Les paramètres et résultats restent dans cette session, sans sauvegarde sur serveur.</span><button aria-label="Fermer" onClick={(e) => e.currentTarget.parentElement?.remove()}><X size={15} /></button></div>
    <div className="study-context"><div><span className="context-icon"><MapPin size={17} /></span><div><small>COMMUNE</small><strong>La Gombe</strong></div></div><div><span className="context-icon"><Map size={17} /></span><div><small>QUARTIER</small><strong>Centre-ville</strong></div></div><div><span className="context-icon"><Users size={17} /></span><div><small>MÉNAGES ACCESSIBLES</small><strong>{households.toLocaleString('fr-FR')}</strong></div></div><div><span className="context-icon"><Building2 size={17} /></span><div><small>OPÉRATEUR</small><strong>ECOCOLLECT SARL</strong></div></div><div><span className="context-icon"><CalendarDays size={17} /></span><div><small>MISE EN SERVICE</small><strong>Août 2026</strong></div></div></div>
    <div className="study-steps"><span className="step-done"><Check size={13} /> Contexte</span><span className="step-done"><Check size={13} /> Potentiel</span><span className="step-done"><Check size={13} /> Investissement</span><span className="step-done"><Check size={13} /> Exploitation</span><span className="step-current">5 <b>Résultats</b></span><span>6 <b>Scénarios</b></span></div>
    <div className="simulation-grid">
      <div className="simulation-left">
        <article className="panel input-panel"><div className="panel-heading"><div><span className="panel-icon"><Settings2 size={17} /></span><div><h2>Hypothèses du scénario</h2><p>Ajustez les paramètres de calcul</p></div></div><button className="small-icon" aria-label="Réinitialiser les valeurs" onClick={() => { setHouseholds(1500);setAdoption(60);setFee(5);setRecovery(80);setOtherRevenue(800);setOpex(3000);setCapex(45000);setScenario('Réaliste') }}><RotateCcw size={15} /></button></div>
          <label className="field-row"><span>Ménages accessibles</span><span className="field-input"><input aria-label="Ménages accessibles" type="number" min="0" value={households} onChange={(e) => setHouseholds(Math.max(0, Number(e.target.value)))} /><small>foyers</small></span></label>
          <label className="field-row"><span>Taux d’adhésion</span><span className="field-input"><input aria-label="Taux d’adhésion" type="number" min="0" max="100" value={adoption} onChange={(e) => setAdoption(Math.min(100, Math.max(0, Number(e.target.value))))} /><small>%</small></span></label>
          <label className="field-row"><span>Forfait mensuel</span><span className="field-input"><input aria-label="Forfait mensuel" type="number" min="0" step="0.5" value={fee} onChange={(e) => setFee(Math.max(0, Number(e.target.value)))} /><small>{currency}</small></span></label>
          <label className="field-row"><span>Taux de recouvrement</span><span className="field-input"><input aria-label="Taux de recouvrement" type="number" min="0" max="100" value={recovery} onChange={(e) => setRecovery(Math.min(100, Math.max(0, Number(e.target.value))))} /><small>%</small></span></label>
        </article>
        <article className="panel input-panel cost-panel"><div className="panel-heading"><div><span className="panel-icon"><Coins size={17} /></span><div><h2>Structure des coûts</h2><p>Valeurs mensuelles et investissement</p></div></div></div>
          <label className="field-row"><span>Valorisation nette PET & bio-makala</span><span className="field-input"><input aria-label="Valorisation nette PET et bio-makala" type="number" min="0" value={otherRevenue} onChange={(e) => setOtherRevenue(Math.max(0, Number(e.target.value)))} /><small>{currency}</small></span></label>
          <label className="field-row"><span>Charges d’exploitation (OPEX)</span><span className="field-input"><input aria-label="Charges d’exploitation OPEX" type="number" min="0" value={opex} onChange={(e) => setOpex(Math.max(0, Number(e.target.value)))} /><small>{currency}</small></span></label>
          <label className="field-row"><span>Investissement initial (CAPEX)</span><span className="field-input"><input aria-label="Investissement initial CAPEX" type="number" min="0" value={capex} onChange={(e) => setCapex(Math.max(0, Number(e.target.value)))} /><small>{currency}</small></span></label>
          <div className="cost-breakdown"><span>Dont charges fixes <strong>{formatMoney(Math.round(opex * .7), currency)}</strong></span><span>Dont charges variables <strong>{formatMoney(Math.round(opex * .3), currency)}</strong></span></div>
        </article>
        <div className="assumption-note"><Lightbulb size={15} /><p>Les recettes nettes de valorisation sélectionnées sont de <strong>{formatMoney(otherRevenue, currency)}/mois</strong>. Exemple fictif, hors coûts directs de valorisation.</p></div>
      </div>
      <div className="simulation-right">
        <article className="panel results-panel"><div className="panel-heading"><div><span className="panel-icon"><ChartNoAxesCombined size={17} /></span><div><h2>Résultats financiers</h2><p>Scénario {scenario} · calcul déterministe</p></div></div><span className="live-badge"><span /> EN DIRECT</span></div>
          <div className="result-cards"><div className="result-card income"><span>Recettes mensuelles</span><strong>{formatMoney(totalIncome, currency)}</strong><small><ArrowUpRight size={14} /> {formatMoney(collected, currency)} abonnements</small></div><div className="result-card charges"><span>Charges mensuelles</span><strong>{formatMoney(opex, currency)}</strong><small>OPEX estimé</small></div><div className={`result-card balance ${balance < 0 ? 'negative' : ''}`}><span>Résultat d’exploitation</span><strong>{balance >= 0 ? '+' : '−'}{formatMoney(Math.abs(balance), currency)}</strong><small>{balance >= 0 ? 'Excédent mensuel' : 'Déficit à couvrir'}</small></div><div className="result-card coverage"><span>Taux de couverture</span><strong>{coverage.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %</strong><small>Recettes / charges</small></div></div>
          <div className="result-charts"><div className="mini-chart-panel"><div className="subpanel-title"><div><TrendingUp size={15} /><strong>Projection financière · 12 mois</strong></div><span><i className="legend-line rev" /> Recettes <i className="legend-line costs" /> Charges</span></div><FinancialChart cumulative={false} currency={currency} revenueValue={totalIncome} costValue={opex} /></div><div className="revenue-split"><div className="subpanel-title"><div><Layers3 size={15} /><strong>Composition des recettes</strong></div></div><div className="revenue-bar"><span style={{width:`${totalIncome ? collected / totalIncome * 100 : 0}%`}} /><i /></div><div className="split-row"><i className="legend-dot organic" /><span>Abonnements</span><strong>{formatMoney(collected, currency)}</strong></div><div className="split-row"><i className="legend-dot plastic" /><span>PET & bio-makala</span><strong>{formatMoney(otherRevenue, currency)}</strong></div><div className="split-total"><span>Total mensuel</span><strong>{formatMoney(totalIncome, currency)}</strong></div></div></div>
        </article>
        <div className="bottom-results"><article className="panel viability-panel"><div className="panel-heading"><div><span className="panel-icon"><Target size={17} /></span><div><h2>Indicateurs de viabilité</h2><p>Indicateurs opérationnels simplifiés</p></div></div></div><div className="viability-row"><span>Abonnés prévisionnels</span><strong>{projected.toLocaleString('fr-FR')}</strong></div><div className="viability-row"><span>Seuil de rentabilité</span><strong>{breakEven.toLocaleString('fr-FR')} abonnés</strong></div><div className="viability-row"><span>Tarif d’équilibre indicatif</span><strong>{formatMoney(projected ? Math.max(0,(opex-otherRevenue)/(projected*recovery/100)) : 0, currency)}</strong></div><div className="viability-row"><span>Retour sur investissement</span><strong>{payback ? `${payback.toLocaleString('fr-FR',{maximumFractionDigits:1})} ans` : 'Non atteint'}</strong></div><div className={`viability-status ${balance > 0 ? '' : 'status-negative'}`}><Check size={15} />{balance > 0 ? 'Équilibre opérationnel atteint' : 'Ajustement du modèle nécessaire'}</div></article>
          <article className="panel scenario-panel"><div className="panel-heading"><div><span className="panel-icon"><SlidersHorizontal size={17} /></span><div><h2>Comparaison des scénarios</h2><p>Trois hypothèses de travail</p></div></div></div>          <div className="scenario-table-wrap"><table className="scenario-table"><thead><tr><th>Indicateur</th>{scenarioNames.map((name) => <th key={name} className={scenario === name ? 'scenario-selected' : ''}>{name}</th>)}</tr></thead><tbody>
            {[
              { label: 'Taux d’adhésion', values: scenarioSummaries.map((item) => `${item.adoption} %`) },
              { label: 'Taux de recouvrement', values: scenarioSummaries.map((item) => `${item.recovery} %`) },
              { label: 'Abonnés prévisionnels', values: scenarioSummaries.map((item) => item.subscribers.toLocaleString('fr-FR')) },
              { label: 'Valorisation nette', values: scenarioSummaries.map((item) => formatMoney(item.valuation, currency)) },
              { label: 'Recettes mensuelles', values: scenarioSummaries.map((item) => formatMoney(item.revenue, currency)) },
              { label: 'Charges mensuelles', values: scenarioSummaries.map((item) => formatMoney(item.opex, currency)) },
              { label: 'Résultat mensuel', values: scenarioSummaries.map((item) => formatMoney(item.balance, currency)) },
            ].map((row) => <tr key={row.label}><td>{row.label}</td>{row.values.map((value, index) => <td key={`${row.label}-${index}`} className={scenario === scenarioNames[index] ? 'scenario-selected' : ''}>{value}</td>)}</tr>)}
          </tbody></table></div><button className="scenario-reset" onClick={() => changeScenario(scenario === 'Réaliste' ? 'Pessimiste' : 'Réaliste')}>Basculer de scénario <ArrowRight size={13} /></button></article></div>
        <article className="recommendation simulation-recommend"><div className="recommend-icon"><Lightbulb size={19} /></div><div className="recommend-title"><span>RECOMMANDATION</span><strong>{balance > 0 ? 'Scénario opérationnellement viable' : 'Réviser les hypothèses de rentabilité'}</strong></div><p>{balance > 0 ? `Le point génère un excédent mensuel estimé à ${formatMoney(balance, currency)}. Confirmez le tarif, le recouvrement et les débouchés de valorisation avant validation.` : `Le déficit mensuel estimé est de ${formatMoney(Math.abs(balance),currency)}. Révisez le tarif, le nombre d’abonnés ou la structure de coûts.`}</p><span className="recommend-confidence">À valider par l’équipe financière</span></article>
      </div>
    </div>
  </>
}

function NewStudyDialog({ open, onClose, onCreate }: { open: boolean; onClose: () => void; onCreate: () => void }) {
  if (!open) return null
  return <div className="dialog-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}><section className="study-dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title"><div className="dialog-top"><span className="dialog-icon"><ClipboardList size={20} /></span><button className="icon-button" onClick={onClose} aria-label="Fermer"><X size={18} /></button></div><p className="eyebrow">NOUVELLE SIMULATION</p><h2 id="dialog-title">Démarrer une étude</h2><p className="dialog-copy">Créez un brouillon de simulation à partir des hypothèses de démonstration.</p><label className="dialog-field">Nom de l’étude<input defaultValue="Rentabilité — GOM-001" /></label><label className="dialog-field">Territoire<select defaultValue="Gombe"><option>Gombe</option><option>Lemba</option><option>Kinshasa — autre commune</option></select></label><div className="dialog-note"><Sparkles size={15} />Données fictives · aucun enregistrement distant</div><div className="dialog-actions"><button className="secondary-button" onClick={onClose}>Annuler</button><Button className="primary-button" onClick={onCreate}><Plus data-icon="inline-start" />Créer l’étude</Button></div></section></div>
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
  const [currency, setCurrency] = useState('USD')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  useEffect(() => { setCollapsed(window.localStorage.getItem('regedek-sidebar-collapsed') === '1') }, [])
  const toggleCollapsed = () => setCollapsed((value) => {
    window.localStorage.setItem('regedek-sidebar-collapsed', value ? '0' : '1')
    return !value
  })
  const [dialogOpen, setDialogOpen] = useState(false)
  const [toast, setToast] = useState('')
  useEffect(() => {
    if (!toast) return
    const timeout = window.setTimeout(() => setToast(''), 3500)
    return () => window.clearTimeout(timeout)
  }, [toast])
  const isSimulation = active === 'Simulations & études'
  const modulePages = navigation.map((item) => item.label).filter((label) => label !== 'Tableau de bord' && label !== 'Simulations & études' && label !== 'Documentation')
  const navigate = (label: string) => { setActive(label); setToast('') }
  const createStudy = () => { setDialogOpen(false); setActive('Simulations & études'); setToast('Brouillon de simulation créé pour GOM-001.') }
  const exportCsv = () => {
    const csv = 'Indicateur;Valeur;Unité\nPoints de collecte;34;points / 400\nMénages abonnés;28560;foyers\nRecettes mensuelles;142800;USD (données fictives)\nCharges mensuelles;118400;USD (données fictives)\nExcédent;24400;USD (données fictives)'
    const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([`\uFEFF${csv}`], {type:'text/csv;charset=utf-8'})); link.download='regedek-indicateurs-demo.csv'; link.click(); URL.revokeObjectURL(link.href)
  }
  return <div className={`app-shell ${collapsed ? 'is-collapsed' : ''}`}><Sidebar active={active} onNavigate={navigate} mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} collapsed={collapsed} onToggleCollapse={toggleCollapsed} profile={profile} /><div className="app-main"><Topbar onMenu={() => setMobileOpen(true)} onHelp={() => navigate('Documentation')} currency={currency} setCurrency={setCurrency} profile={profile} /><main className="workspace-content">{isSimulation ? <Simulation currency={currency} onBack={() => setActive('Tableau de bord')} /> : active === 'Tableau de bord' ? <>
      <Dashboard currency={currency} onNewStudy={() => setDialogOpen(true)} onOpenStudy={() => setActive('Simulations & études')} />
      <div className="page-bottom"><span>© 2026 REGEDEK · SmartWaste</span><span>Démonstration — données fictives</span><button onClick={exportCsv}><Download size={13} /> Exporter les indicateurs</button></div>
    </> : active === 'Documentation' ? <DocumentationPage onNavigate={navigate} /> : modulePages.includes(active) ? <ModulePage page={active} currency={currency} /> : <Dashboard currency={currency} onNewStudy={() => setDialogOpen(true)} onOpenStudy={() => setActive('Simulations & études')} />}{toast && <div className="toast-message" role="status"><Check size={16} />{toast}<button aria-label="Fermer le message" onClick={() => setToast('')}><X size={14} /></button></div>}</main></div><NewStudyDialog open={dialogOpen} onClose={() => setDialogOpen(false)} onCreate={createStudy} /></div>
}

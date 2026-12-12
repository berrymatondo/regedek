'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, ArrowRight, Bell, CheckCheck, FileBarChart, Landmark, MapPin, Search, Settings2, Wallet, X } from 'lucide-react'
import { modules } from '@/lib/module-data'
import { performance, territories } from '@/lib/report-data'
import { reportCatalog, readReportHistory } from '@/lib/reports'
import { BCC_REFERENCE, formatRate, type FxSettings } from '@/lib/currency'
import { computeInvestment, stressTests, type InvestAssumptions } from '@/lib/investment'
import type { TariffState } from '@/lib/tariffs'

export type SearchTarget = { page: string; query?: string }

type Result = { group: string; title: string; detail: string; target: SearchTarget }

const pageHints: Record<string, string> = {
  'Tableau de bord': 'Indicateurs clés, évolution financière, carte',
  'Points de collecte': 'Sites, capacités, résultats, statuts',
  'Territoires & zones': 'Communes, couverture, points à créer',
  'Simulations & études': 'Étude de rentabilité d’un point',
  'Scénarios': 'Pessimiste, réaliste, optimiste',
  'Tarification': 'Grille tarifaire, abonnements par commune',
  'Investissements': 'Postes CAPEX et budget',
  'Plan d’investissement': 'VAN, TRI, DSCR, montage financier',
  'Risques & sensibilité': 'Tornado, tests de résistance, seuils',
  'Valorisation': 'Filières, volumes, recettes nettes',
  'Répartition des recettes': 'Charges, réserve, excédent',
  'Rapports': 'PDF et CSV',
  'Référentiels': 'Unités, hypothèses, taux de change',
  'Documentation': 'Guide d’utilisation',
  'Paramètres': 'Taux USD/CDF, devise',
}
const norm = (s: string) => s.toLocaleLowerCase('fr').normalize('NFD').replace(/[̀-ͯ]/g, '')

export function GlobalSearch({ pages, onSelect }: { pages: string[]; onSelect: (target: SearchTarget) => void }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)
      if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !typing)) { e.preventDefault(); setOpen(true) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  useEffect(() => { if (open) { setQuery(''); setIndex(0); setTimeout(() => input.current?.focus(), 10) } }, [open])
  const all = useMemo<Result[]>(() => [
    ...pages.map((p) => ({ group: 'Pages', title: p, detail: pageHints[p] ?? '', target: { page: p } })),
    ...(Object.keys(modules) as (keyof typeof modules)[]).flatMap((key) => modules[key].rows.map((row) => ({ group: modules[key].title, title: row[0], detail: row.slice(1, 4).join(' · '), target: { page: key, query: row[0] } }))),
    ...territories.map((t) => ({ group: 'Communes', title: t.name, detail: `${t.households.toLocaleString('fr-FR')} ménages · ${t.activePoints} points actifs`, target: { page: 'Territoires & zones', query: t.name } })),
    ...reportCatalog.map((r) => ({ group: 'Rapports', title: r.title, detail: r.description, target: { page: 'Rapports' } })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [pages, open])
  const results = useMemo(() => {
    const q = norm(query.trim())
    if (!q) return all.filter((r) => r.group === 'Pages').slice(0, 8)
    return all.filter((r) => norm(`${r.title} ${r.detail} ${r.group}`).includes(q)).slice(0, 12)
  }, [all, query])
  const choose = (r: Result) => { setOpen(false); onSelect(r.target) }
  return <>
    <button className="icon-button search-button" aria-label="Rechercher (Ctrl+K)" data-tip="Rechercher · Ctrl+K" onClick={() => setOpen(true)}><Search size={18} /></button>
    {open && <div className="dialog-backdrop search-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false) }}>
      <section className="search-palette" role="dialog" aria-modal="true" aria-label="Recherche globale">
        <div className="search-input"><Search size={17} /><input ref={input} value={query} placeholder="Rechercher une page, un point, une commune, un rapport…" onChange={(e) => { setQuery(e.target.value); setIndex(0) }} onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setIndex((i) => Math.min(results.length - 1, i + 1)) }
          if (e.key === 'ArrowUp') { e.preventDefault(); setIndex((i) => Math.max(0, i - 1)) }
          if (e.key === 'Enter' && results[index]) choose(results[index])
          if (e.key === 'Escape') setOpen(false)
        }} /><kbd>Échap</kbd></div>
        <ul className="search-results">{results.length === 0 ? <li className="search-empty">Aucun résultat pour « {query} »</li> : results.map((r, i) => <li key={`${r.group}-${r.title}-${i}`}><button className={i === index ? 'active' : ''} onMouseEnter={() => setIndex(i)} onClick={() => choose(r)}><span className="search-group">{r.group}</span><strong>{r.title}</strong><small>{r.detail}</small><ArrowRight size={14} /></button></li>)}</ul>
        <p className="search-foot"><kbd>↑</kbd><kbd>↓</kbd> naviguer · <kbd>Entrée</kbd> ouvrir · <kbd>Ctrl</kbd>+<kbd>K</kbd> ou <kbd>/</kbd> depuis n’importe quelle page</p>
      </section>
    </div>}
  </>
}

type Notice = { id: string; tone: 'risk' | 'warn' | 'info'; title: string; detail: string; page: string; icon: typeof Bell }
const READ_KEY = 'regedek-notifications-read'

export function NotificationCenter({ fx, tariffs, invest, onNavigate }: { fx: FxSettings; tariffs: TariffState; invest: InvestAssumptions; onNavigate: (page: string) => void }) {
  const [open, setOpen] = useState(false)
  const [read, setRead] = useState<string[]>([])
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { try { setRead(JSON.parse(localStorage.getItem(READ_KEY) ?? '[]')) } catch { setRead([]) } }, [])
  useEffect(() => {
    if (!open) return
    const close = (e: Event) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false) }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', close); document.addEventListener('keydown', key)
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', key) }
  }, [open])
  const notices = useMemo<Notice[]>(() => {
    const list: Notice[] = [
      { id: 'deficit', tone: 'risk', title: `${performance[2].value} points déficitaires`, detail: 'Plan d’action requis : vérifier recouvrement et charges.', page: 'Points de collecte', icon: AlertTriangle },
      { id: 'watch', tone: 'warn', title: `${performance[1].value} points à surveiller`, detail: 'Marge sous le seuil d’alerte.', page: 'Points de collecte', icon: MapPin },
      fx.source === 'manual'
        ? { id: `fx-${fx.rate}`, tone: 'warn', title: 'Taux de change saisi manuellement', detail: `1 USD = ${formatRate(fx.rate)} CDF · cours BCC : ${formatRate(BCC_REFERENCE.rate)} CDF`, page: 'Paramètres', icon: Settings2 }
        : { id: `fx-bcc-${BCC_REFERENCE.date}`, tone: 'info', title: 'Cours BCC appliqué', detail: `1 USD = ${formatRate(fx.rate)} CDF (${new Date(BCC_REFERENCE.date).toLocaleDateString('fr-FR')})`, page: 'Paramètres', icon: Settings2 },
    ]
    if (tariffs.updatedAt) list.push({ id: `tariffs-${tariffs.updatedAt}`, tone: 'info', title: 'Grille tarifaire modifiée', detail: `Par ${tariffs.updatedBy} le ${new Date(tariffs.updatedAt).toLocaleDateString('fr-FR')}`, page: 'Tarification', icon: Wallet })
    const resisted = stressTests(invest).filter((s) => s.verdict === 'Résiste').length
    const r = computeInvestment(invest)
    list.push(r.npv < 0
      ? { id: `npv-${Math.round(r.npv)}`, tone: 'risk', title: 'Plan d’investissement non rentable', detail: 'VAN négative avec les hypothèses actuelles.', page: 'Plan d’investissement', icon: Landmark }
      : { id: `stress-${resisted}`, tone: resisted < 4 ? 'warn' : 'info', title: `Plan d’investissement : ${resisted}/8 chocs absorbés`, detail: resisted < 4 ? 'Plan fragile : sécuriser les hypothèses clés.' : 'Plan robuste face aux principaux chocs.', page: 'Risques & sensibilité', icon: Landmark })
    const history = readReportHistory()
    if (history.length) list.push({ id: `reports-${history.length}`, tone: 'info', title: `${history.length} rapport(s) généré(s)`, detail: `Dernier : ${history[0].title}`, page: 'Rapports', icon: FileBarChart })
    return list
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fx, tariffs, invest, open])
  const unread = notices.filter((n) => !read.includes(n.id)).length
  const markAll = () => { const ids = notices.map((n) => n.id); setRead(ids); localStorage.setItem(READ_KEY, JSON.stringify(ids)) }
  const go = (n: Notice) => { const ids = [...new Set([...read, n.id])]; setRead(ids); localStorage.setItem(READ_KEY, JSON.stringify(ids)); setOpen(false); onNavigate(n.page) }
  return <div className="notif-wrap" ref={ref}>
    <button className="icon-button notification-button" aria-label={`Notifications${unread ? ` (${unread} non lues)` : ''}`} aria-expanded={open} data-tip="Notifications" onClick={() => setOpen((v) => !v)}><Bell size={18} />{unread > 0 && <span className="notif-count">{unread}</span>}</button>
    {open && <section className="notif-panel" role="dialog" aria-label="Notifications">
      <header><strong>Notifications</strong><span>{unread} non lue(s)</span><button onClick={markAll} disabled={!unread}><CheckCheck size={14} /> Tout marquer lu</button><button className="notif-close" aria-label="Fermer" onClick={() => setOpen(false)}><X size={15} /></button></header>
      <ul>{notices.map((n) => { const Icon = n.icon; return <li key={n.id}><button className={`${n.tone} ${read.includes(n.id) ? 'read' : ''}`} onClick={() => go(n)}><span className="notif-icon"><Icon size={15} /></span><span><strong>{n.title}</strong><small>{n.detail}</small><em>Ouvrir {n.page} →</em></span>{!read.includes(n.id) && <i className="notif-dot" />}</button></li> })}</ul>
    </section>}
  </div>
}

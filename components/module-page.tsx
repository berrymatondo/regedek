'use client'

import { useMemo, useState, type FormEvent } from 'react'
import {
  ArrowDownRight, ArrowRight, ArrowUpRight, Download, FileText, Filter,
  Plus, Search, Sparkles,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { modules, type ModuleKey } from '@/lib/module-data'
import { downloadModule, type ExportFormat } from '@/lib/report-actions'
import { withCurrency, type ReportContext } from '@/lib/reports'
import { BCC_REFERENCE, formatRate } from '@/lib/currency'

export default function ModulePage({ page, ctx }: { page: string; ctx: ReportContext }) {
  const currency = ctx.currency
  const module = modules[page as ModuleKey]
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [notice, setNotice] = useState('')
  // Les données sources sont en USD ; l'affichage applique la devise et le taux définis dans Paramètres.
  const [rows, setRows] = useState(() => page === 'Référentiels'
    ? [['Taux de change USD/CDF', formatRate(ctx.rate), 'CDF / USD', ctx.rate === BCC_REFERENCE.rate ? 'Banque Centrale du Congo' : 'Saisie manuelle (Paramètres)', 'Actif'], ...module.rows]
    : module.rows)
  const [formOpen, setFormOpen] = useState(false)
  const [newEntryName, setNewEntryName] = useState('')
  const filteredRows = useMemo(() => rows.filter((row) => {
    const matchesQuery = row.join(' ').toLocaleLowerCase('fr').includes(query.toLocaleLowerCase('fr'))
    const matchesCategory = !category || category.startsWith('Tous') || category.startsWith('Toutes') || row.some((cell) => cell.toLocaleLowerCase('fr').includes(category.toLocaleLowerCase('fr')))
    return matchesQuery && matchesCategory
  }), [module, query, category, rows])
  const [exporting, setExporting] = useState<ExportFormat | null>(null)
  const exportRows = async (format: ExportFormat = 'CSV') => {
    setExporting(format)
    try {
      await downloadModule(page as ModuleKey, filteredRows, format, ctx)
      setNotice(format === 'PDF' ? 'Rapport PDF téléchargé (graphique, tableau et indicateurs).' : 'Export CSV téléchargé.')
    } catch {
      setNotice('L’export a échoué. Réessayez.')
    } finally { setExporting(null) }
  }
  const createItem = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const label = newEntryName.trim()
    if (!label) return
    setRows((current) => [[label, ...module.columns.slice(1).map(() => 'À renseigner')], ...current])
    setNewEntryName('')
    setCategory('')
    setQuery('')
    setFormOpen(false)
    setNotice(`${label} a été ajouté à cette démonstration.`)
  }
  const Icon = module.icon
  return <>
    <div className="page-heading module-heading">
      <div><div className="eyebrow"><span className="eyebrow-dot" /> {module.eyebrow} <span className="eyebrow-sep">/</span> KINSHASA</div><h1>{module.title}</h1><p className="page-description">{module.description}</p></div>
      <div className="heading-actions"><Button className="secondary-button" onClick={() => exportRows('CSV')} disabled={!!exporting}><Download data-icon="inline-start" />CSV</Button><Button className="secondary-button" onClick={() => exportRows('PDF')} disabled={!!exporting}><FileText data-icon="inline-start" />{exporting === 'PDF' ? 'Génération…' : 'PDF'}</Button><Button className="primary-button" onClick={() => { setFormOpen(true); setNotice('') }}><Plus data-icon="inline-start" />{module.action}</Button></div>
    </div>
    <div className="demo-banner"><Sparkles size={15} /><span><strong>Mode démonstration</strong> — Les données sont fictives et restent dans cette session. Aucun enregistrement distant.</span></div>
    <section className="metric-grid module-metrics" aria-label={`Indicateurs ${module.title}`}>
      {module.metrics.map((metric) => <article className="metric-card" key={metric.label}><span className="module-metric-icon"><Icon size={17} /></span><p className="metric-label">{metric.label}</p><strong className="metric-value">{metric.value === 'USD' ? currency : withCurrency(metric.value, ctx, 1e7)}</strong><span className={`metric-change ${metric.trend === 'down' ? 'metric-down' : ''}`}>{metric.trend === 'down' ? <ArrowDownRight size={13} /> : metric.trend === 'up' ? <ArrowUpRight size={13} /> : <span className="metric-neutral-dot" />}{metric.note}</span></article>)}
    </section>
    <section className="module-overview">
      <article className="panel module-table-panel">
        <div className="panel-heading module-panel-heading"><div><span className="panel-icon"><Icon size={17} /></span><div><h2>{module.title} — vue détaillée</h2><p>{filteredRows.length} entrées affichées · données indicatives</p></div></div><span className="module-record-count">{filteredRows.length} lignes</span></div>
        <div className="module-toolbar"><label className="module-search"><Search size={15} /><span className="sr-only">Rechercher dans {module.title}</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher dans les entrées…" /></label><label className="module-filter"><Filter size={14} /><span className="sr-only">Filtrer par catégorie</span><select value={category} onChange={(event) => setCategory(event.target.value)}>{module.categories.map((option) => <option key={option} value={option.startsWith('Tous') || option.startsWith('Toutes') ? '' : option}>{option}</option>)}</select></label></div>
        <div className="table-scroll module-table-scroll"><table className="module-table"><thead><tr>{module.columns.map((column) => <th key={column}>{column}</th>)}</tr></thead><tbody>{filteredRows.map((row, index) => <tr key={`${row[0]}-${index}`}>{row.map((raw, cellIndex) => { const cell = withCurrency(raw, ctx); return <td key={`${raw}-${cellIndex}`} className={cell.startsWith('+') ? 'positive' : cell.startsWith('−') ? 'module-negative' : ''}>{cellIndex === 0 ? <strong>{cell}</strong> : cell}</td> })}</tr>)}{filteredRows.length === 0 && <tr><td className="module-empty-cell" colSpan={module.columns.length}>Aucune entrée ne correspond à votre recherche.</td></tr>}</tbody></table></div>
        <div className="module-table-footer"><span>Valeurs fictives · à confirmer avec les équipes REGEDEK</span><button className="table-link" onClick={() => exportRows('PDF')}>Rapport PDF des lignes <ArrowRight size={13} /></button></div>
      </article>
      <aside className="panel module-insight"><span className="module-insight-icon"><Sparkles size={17} /></span><p className="module-insight-label">POINT DE VIGILANCE</p><h2>À retenir</h2><p>{module.insight}</p><div className="module-insight-foot"><span><span className="status-dot" /> Analyse indicative</span><button onClick={() => setNotice('Les valeurs de cette analyse proviennent des données de démonstration.')}>Détails <ArrowRight size={13} /></button></div></aside>
    </section>
    {formOpen && <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setFormOpen(false) }}><section className="study-dialog" role="dialog" aria-modal="true" aria-labelledby="module-dialog-title"><div className="dialog-top"><span className="dialog-icon"><Plus size={20} /></span><button className="icon-button" onClick={() => setFormOpen(false)} aria-label="Fermer"><span aria-hidden="true">×</span></button></div><p className="eyebrow">DÉMONSTRATION LOCALE</p><h2 id="module-dialog-title">{module.action}</h2><p className="dialog-copy">Ajoutez une entrée temporaire à cette vue. Les valeurs restent dans la session et ne sont pas enregistrées sur un serveur.</p><form onSubmit={createItem}><label className="dialog-field">Nom de l’entrée<input autoFocus required maxLength={80} value={newEntryName} onChange={(event) => setNewEntryName(event.target.value)} placeholder="Saisir un nom" /></label><div className="dialog-note"><Sparkles size={15} />Les autres colonnes restent à renseigner.</div><div className="dialog-actions"><Button type="button" className="secondary-button" onClick={() => setFormOpen(false)}>Annuler</Button><Button type="submit" className="primary-button"><Plus data-icon="inline-start" />Ajouter</Button></div></form></section></div>}
    {notice && <div className="toast-message" role="status"><span className="status-dot" />{notice}<button aria-label="Fermer le message" onClick={() => setNotice('')}>×</button></div>}
    <div className="page-bottom"><span>© 2026 REGEDEK · SmartWaste</span><span>Démonstration — {filteredRows.length} entrées visibles</span><button onClick={() => exportRows('CSV')}><Download size={13} /> Exporter en CSV</button></div>
  </>
}

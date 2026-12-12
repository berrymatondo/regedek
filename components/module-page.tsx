'use client'

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import {
  ArrowDownRight, ArrowRight, ArrowUpRight, Download, FileText, Filter,
  MapPinned, Pencil, Plus, RotateCcw, Search, Sparkles, Trash2, X,
} from 'lucide-react'
import TariffEditor from '@/components/tariff-editor'
import type { Profile } from '@/lib/profiles'
import type { TariffState } from '@/lib/tariffs'
import { Button } from '@/components/ui/button'
import { modules, type ModuleKey } from '@/lib/module-data'
import { downloadModule, type ExportFormat } from '@/lib/report-actions'
import { withCurrency, type ReportContext } from '@/lib/reports'
import { BCC_REFERENCE, formatRate } from '@/lib/currency'
import { InfoTip } from '@/components/ui-extras'

const ROWS_KEY = (page: string) => `regedek-module-rows:${page}`
const loadRows = (page: string): string[][] | null => { try { const v = JSON.parse(window.localStorage.getItem(ROWS_KEY(page)) ?? 'null'); return Array.isArray(v) ? v : null } catch { return null } }

export default function ModulePage({ page, ctx, profile, tariffs, onTariffsChange, initialQuery = '' }: { page: string; ctx: ReportContext; profile: Profile; tariffs: TariffState; onTariffsChange: (next: TariffState) => void; initialQuery?: string }) {
  const currency = ctx.currency
  const module = modules[page as ModuleKey]
  const [query, setQuery] = useState(initialQuery)
  const [category, setCategory] = useState('')
  const [notice, setNotice] = useState('')
  // Les lignes de la Tarification découlent de la grille tarifaire : elles se modifient dans l’éditeur dédié.
  const readOnly = page === 'Tarification'
  // Le taux de change vient des Paramètres : ligne affichée en lecture seule dans les Référentiels.
  const fxRow = page === 'Référentiels' ? ['Taux de change USD/CDF', formatRate(ctx.rate), 'CDF / USD', ctx.rate === BCC_REFERENCE.rate ? 'Banque Centrale du Congo' : 'Saisie manuelle (Paramètres)', 'Actif'] : null
  // Les données sources sont en USD ; l’affichage applique la devise et le taux définis dans Paramètres.
  const [rows, setRows] = useState<string[][]>(module.rows)
  const [custom, setCustom] = useState(false)
  useEffect(() => { const stored = readOnly ? null : loadRows(page); if (stored) { setRows(stored); setCustom(true) } }, [page, readOnly])
  const persist = (next: string[][]) => { setRows(next); setCustom(true); window.localStorage.setItem(ROWS_KEY(page), JSON.stringify(next)) }
  const resetRows = () => { window.localStorage.removeItem(ROWS_KEY(page)); setRows(modules[page as ModuleKey].rows); setCustom(false); setNotice('Données d’origine restaurées.') }
  // Une nouvelle grille tarifaire recalcule les lignes du module (sauf si elles ont été modifiées à la main).
  const tariffVersion = `${tariffs.updatedAt ?? 'default'}`
  const firstVersion = useRef(tariffVersion)
  useEffect(() => { if (tariffVersion !== firstVersion.current) { firstVersion.current = tariffVersion; if (!custom) setRows(modules[page as ModuleKey].rows) } }, [tariffVersion, page, custom])
  const entries = useMemo(() => [...(fxRow ? [{ row: fxRow, idx: -1 }] : []), ...rows.map((row, idx) => ({ row, idx }))], [rows, fxRow?.[1], fxRow?.[3]])
  const filtered = useMemo(() => entries.filter(({ row }) => {
    const matchesQuery = row.join(' ').toLocaleLowerCase('fr').includes(query.toLocaleLowerCase('fr'))
    const matchesCategory = !category || category.startsWith('Tous') || category.startsWith('Toutes') || row.some((cell) => cell.toLocaleLowerCase('fr').includes(category.toLocaleLowerCase('fr')))
    return matchesQuery && matchesCategory
  }), [entries, query, category])
  const filteredRows = filtered.map((e) => e.row)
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
  // Formulaire complet : une saisie par colonne, en création comme en modification.
  const [editor, setEditor] = useState<null | { idx: number; values: string[] }>(null)
  const [formError, setFormError] = useState('')
  const [confirmIdx, setConfirmIdx] = useState<number | null>(null)
  const suggestions = useMemo(() => module.columns.map((_, c) => [...new Set(rows.map((r) => r[c]).filter(Boolean))].slice(0, 30)), [rows, module])
  const openCreate = () => { if (readOnly) { document.getElementById('tariff-editor')?.scrollIntoView({ behavior: 'smooth' }); setNotice('Les offres se modifient dans la grille tarifaire ci-dessous.'); return } setFormError(''); setEditor({ idx: -1, values: module.columns.map(() => '') }); setNotice('') }
  const openEdit = (idx: number) => { setFormError(''); setEditor({ idx, values: module.columns.map((_, c) => rows[idx][c] ?? '') }) }
  const submitEntry = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!editor) return
    const values = editor.values.map((v) => v.trim())
    const missing = module.columns.filter((_, c) => !values[c])
    if (missing.length) { setFormError(`Champ(s) à compléter : ${missing.join(', ')}.`); return }
    const duplicate = rows.some((r, i) => i !== editor.idx && r[0].toLocaleLowerCase('fr') === values[0].toLocaleLowerCase('fr'))
    if (duplicate) { setFormError(`« ${values[0]} » existe déjà.`); return }
    if (editor.idx < 0) { persist([values, ...rows]); setQuery(''); setCategory(''); setNotice(`« ${values[0]} » a été ajouté.`) }
    else { persist(rows.map((r, i) => i === editor.idx ? values : r)); setNotice(`« ${values[0]} » a été modifié.`) }
    setEditor(null)
  }
  const removeEntry = (idx: number) => { const name = rows[idx][0]; persist(rows.filter((_, i) => i !== idx)); setConfirmIdx(null); setNotice(`« ${name} » a été supprimé.`) }
  const Icon = module.icon
  return <>
    <div className="page-heading module-heading">
      <div><div className="eyebrow"><span className="eyebrow-dot" /> {module.eyebrow} <span className="eyebrow-sep">/</span> KINSHASA</div><h1>{module.title}</h1><p className="page-description">{module.description}</p>{module.scope && <div className="module-scope">{module.scope.map((item) => <span key={item}>{item}</span>)}</div>}</div>
      <div className="heading-actions"><Button className="secondary-button" onClick={() => exportRows('CSV')} disabled={!!exporting} data-tip="Exporter les lignes affichées (tableur)"><Download data-icon="inline-start" />CSV</Button><Button className="secondary-button" onClick={() => exportRows('PDF')} disabled={!!exporting} data-tip="Rapport PDF : graphique, tableau, indicateurs"><FileText data-icon="inline-start" />{exporting === 'PDF' ? 'Génération…' : 'PDF'}</Button>{custom && <Button className="secondary-button" onClick={resetRows} data-tip="Supprime vos ajouts et modifications"><RotateCcw data-icon="inline-start" />Réinitialiser</Button>}<Button className="primary-button" onClick={openCreate} data-tip={readOnly ? 'Modifier la grille tarifaire' : 'Ajouter une ligne au tableau'}><Plus data-icon="inline-start" />{readOnly ? 'Modifier la grille' : module.action}</Button></div>
    </div>
    <div className="demo-banner"><Sparkles size={15} /><span><strong>Mode démonstration</strong> — {readOnly ? 'Les offres découlent de la grille tarifaire : modifiez-la plus bas.' : 'Ajouts, modifications et suppressions sont enregistrés dans ce navigateur (aucun serveur).'}{custom && <b className="banner-flag"> Données modifiées</b>}</span></div>
    <section className="metric-grid module-metrics" aria-label={`Indicateurs ${module.title}`}>
      {module.metrics.map((metric) => <article className="metric-card" key={metric.label}><span className="module-metric-icon"><Icon size={17} /></span><p className="metric-label">{metric.label}</p><strong className="metric-value">{metric.value === 'USD' ? currency : withCurrency(metric.value, ctx, 1e7)}</strong><span className={`metric-change ${metric.trend === 'down' ? 'metric-down' : ''}`}>{metric.trend === 'down' ? <ArrowDownRight size={13} /> : metric.trend === 'up' ? <ArrowUpRight size={13} /> : <span className="metric-neutral-dot" />}{metric.note}</span></article>)}
    </section>
    <section className="module-overview">
      <article className="panel module-table-panel">
        <div className="panel-heading module-panel-heading"><div><span className="panel-icon"><Icon size={17} /></span><div><h2>{module.title} — vue détaillée</h2><p>{filteredRows.length} entrées affichées · {custom ? 'données modifiées localement' : 'données indicatives'}</p></div></div><span className="module-record-count">{filteredRows.length} lignes</span></div>
        <div className="module-toolbar"><label className="module-search"><Search size={15} /><span className="sr-only">Rechercher dans {module.title}</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher dans les entrées…" /></label><label className="module-filter"><Filter size={14} /><span className="sr-only">Filtrer par catégorie</span><select value={category} onChange={(event) => setCategory(event.target.value)}>{module.categories.map((option) => <option key={option} value={option.startsWith('Tous') || option.startsWith('Toutes') ? '' : option}>{option}</option>)}</select></label></div>
        <div className="table-scroll module-table-scroll"><table className="module-table"><thead><tr>{module.columns.map((column) => <th key={column}>{column}</th>)}{!readOnly && <th className="row-actions-head"><span className="sr-only">Actions</span></th>}</tr></thead><tbody>{filtered.map(({ row, idx }) => <tr key={`${row[0]}-${idx}`}>{row.map((raw, cellIndex) => { const cell = withCurrency(raw, ctx); return <td key={`${raw}-${cellIndex}`} className={cell.startsWith('+') ? 'positive' : cell.startsWith('−') ? 'module-negative' : ''}>{cellIndex === 0 ? <strong>{cell}</strong> : cell}</td> })}{!readOnly && <td className="row-actions">{idx < 0 ? <InfoTip align="right" label="Ligne en lecture seule" text="Taux défini dans Paramètres → Taux de change." /> : <><button className="row-action" aria-label={`Modifier ${row[0]}`} title="Modifier" onClick={() => openEdit(idx)}><Pencil size={14} /></button><button className="row-action danger" aria-label={`Supprimer ${row[0]}`} title="Supprimer" onClick={() => setConfirmIdx(idx)}><Trash2 size={14} /></button></>}</td>}</tr>)}{filtered.length === 0 && <tr><td className="module-empty-cell" colSpan={module.columns.length + (readOnly ? 0 : 1)}>Aucune entrée ne correspond à votre recherche.</td></tr>}</tbody></table></div>
        <div className="module-table-footer"><span>Valeurs fictives · à confirmer avec les équipes REGEDEK</span><button className="table-link" onClick={() => exportRows('PDF')}>Rapport PDF des lignes <ArrowRight size={13} /></button></div>
      </article>
      <aside className="panel module-insight"><span className="module-insight-icon"><Sparkles size={17} /></span><p className="module-insight-label">POINT DE VIGILANCE</p><h2>À retenir</h2><p>{module.insight}</p><div className="module-insight-foot"><span><span className="status-dot" /> Analyse indicative</span><button onClick={() => setNotice('Les valeurs de cette analyse proviennent des données de démonstration.')}>Détails <ArrowRight size={13} /></button></div></aside>
    </section>
    {page === 'Tarification' && <div id="tariff-editor" /> }{page === 'Tarification' && <TariffEditor ctx={ctx} profile={profile} tariffs={tariffs} onChange={onTariffsChange} onNotify={setNotice} />}
    {module.secondary && <article className="panel module-secondary"><div className="panel-heading"><div><span className="panel-icon"><MapPinned size={17} /></span><div><h2>{module.secondary.title}</h2><p>{module.secondary.subtitle}</p></div></div><span className="module-record-count">{module.secondary.rows.length} communes</span></div><div className="table-scroll"><table className="module-table"><thead><tr>{module.secondary.columns.map((c) => <th key={c}>{c}</th>)}</tr></thead><tbody>{module.secondary.rows.map((row) => <tr key={row[0]}>{row.map((raw, i) => <td key={`${row[0]}-${i}`}>{i === 0 ? <strong>{raw}</strong> : withCurrency(raw, ctx)}</td>)}</tr>)}</tbody>{module.secondary.totals && <tfoot><tr>{module.secondary.totals.map((raw, i) => <td key={`t-${i}`}>{i === 0 ? <strong>{raw}</strong> : <strong>{withCurrency(raw, ctx)}</strong>}</td>)}</tr></tfoot>}</table></div></article>}
    {editor && <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditor(null) }}><section className="study-dialog study-dialog-wide" role="dialog" aria-modal="true" aria-labelledby="module-dialog-title"><div className="dialog-top"><span className="dialog-icon">{editor.idx < 0 ? <Plus size={20} /> : <Pencil size={20} />}</span><button className="icon-button" onClick={() => setEditor(null)} aria-label="Fermer"><X size={18} /></button></div><p className="eyebrow">{module.title.toLocaleUpperCase('fr')}</p><h2 id="module-dialog-title">{editor.idx < 0 ? module.action : `Modifier « ${rows[editor.idx]?.[0]} »`}</h2><p className="dialog-copy">Renseignez chaque colonne. Les montants se saisissent en USD (ex. « +1 200 USD ») ; ils sont convertis à l’affichage selon la devise choisie.</p>
      <form onSubmit={submitEntry} className="dialog-form">{module.columns.map((column, c) => <label key={column} className={`dialog-field ${c === 0 ? 'span-2' : ''}`}>{column} *<input autoFocus={c === 0} maxLength={80} list={`dl-${c}`} value={editor.values[c]} onChange={(e) => { setFormError(''); setEditor((ed) => ed && { ...ed, values: ed.values.map((v, i) => i === c ? e.target.value : v) }) }} placeholder={module.rows[0]?.[c] ? `Ex. ${module.rows[0][c]}` : ''} /><datalist id={`dl-${c}`}>{suggestions[c].map((v) => <option key={v} value={v} />)}</datalist></label>)}
        {formError && <p className="dialog-error span-2" role="alert">{formError}</p>}
        <div className="dialog-note span-2"><Sparkles size={15} />Suggestions proposées à partir des valeurs existantes</div>
        <div className="dialog-actions span-2"><Button type="button" className="secondary-button" onClick={() => setEditor(null)}>Annuler</Button><Button type="submit" className="primary-button">{editor.idx < 0 ? <><Plus data-icon="inline-start" />Ajouter</> : <><Pencil data-icon="inline-start" />Enregistrer</>}</Button></div>
      </form></section></div>}
    {confirmIdx !== null && rows[confirmIdx] && <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setConfirmIdx(null) }}><section className="study-dialog confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title"><div className="dialog-top"><span className="dialog-icon danger"><Trash2 size={20} /></span><button className="icon-button" onClick={() => setConfirmIdx(null)} aria-label="Fermer"><X size={18} /></button></div><h2 id="confirm-title">Supprimer « {rows[confirmIdx][0]} » ?</h2><p className="dialog-copy">La ligne sera retirée du tableau et des exports. « Réinitialiser » restaure les données d’origine.</p><div className="dialog-actions"><Button type="button" className="secondary-button" onClick={() => setConfirmIdx(null)}>Annuler</Button><Button type="button" className="danger-button" autoFocus onClick={() => removeEntry(confirmIdx)}><Trash2 data-icon="inline-start" />Supprimer</Button></div></section></div>}
    {notice && <div className="toast-message" role="status"><span className="status-dot" />{notice}<button aria-label="Fermer le message" onClick={() => setNotice('')}>×</button></div>}
    <div className="page-bottom"><span>© 2026 REGEDEK · SmartWaste</span><span>Démonstration — {filteredRows.length} entrées visibles</span><button onClick={() => exportRows('CSV')}><Download size={13} /> Exporter en CSV</button></div>
  </>
}

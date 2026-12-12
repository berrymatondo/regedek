'use client'

import { useEffect, useState } from 'react'
import { Clock3, Download, FileBarChart, FileText, LoaderCircle, Sparkles } from 'lucide-react'
import { downloadReport, type ExportFormat } from '@/lib/report-actions'
import { months, monthlyCosts, monthlyRevenue, palette, wasteSplit } from '@/lib/report-data'
import { readReportHistory, reportCatalog, type ReportContext, type ReportDefinition, type ReportHistoryEntry, type ReportId } from '@/lib/reports'

/** Aperçu miniature (SVG) du graphique principal de chaque rapport. */
function Preview({ type, color }: { type: ReportDefinition['preview']; color: string }) {
  const w = 220, h = 78
  if (type === 'line') {
    const max = 6000, x = (i: number) => 6 + (i * (w - 12)) / 11, y = (v: number) => h - 8 - (v / max) * (h - 18)
    const rev = monthlyRevenue.map((v, i) => `${x(i)},${y(v)}`).join(' ')
    return <svg viewBox={`0 0 ${w} ${h}`} className="report-preview" aria-hidden="true">
      {[0, 1, 2].map((g) => <line key={g} x1="6" x2={w - 6} y1={12 + g * 24} y2={12 + g * 24} stroke="#edf2ef" />)}
      <polygon points={`6,${h - 8} ${rev} ${w - 6},${h - 8}`} fill={color} opacity=".14" />
      <polyline points={rev} fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <polyline points={monthlyCosts.map((v, i) => `${x(i)},${y(v)}`).join(' ')} fill="none" stroke={palette.sage} strokeWidth="1.8" strokeDasharray="4 3" />
      <title>{months.length} mois</title>
    </svg>
  }
  if (type === 'donut') {
    let acc = 0
    const r = 26, c = 2 * Math.PI * r
    return <svg viewBox={`0 0 ${w} ${h}`} className="report-preview" aria-hidden="true">
      <g transform={`translate(${w / 2 - 50} ${h / 2}) rotate(-90)`}>
        {wasteSplit.map((s, i) => { const len = (s.value / 100) * c; const el = <circle key={s.label} r={r} fill="none" stroke={i === 0 ? color : s.color} strokeWidth="13" strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-acc} />; acc += len; return el })}
      </g>
      {wasteSplit.map((s, i) => <g key={s.label} transform={`translate(${w / 2 - 6} ${18 + i * 14})`}><rect width="8" height="8" rx="2" fill={i === 0 ? color : s.color} /><text x="13" y="7.5" fontSize="9" fill={palette.muted}>{s.label}</text></g>)}
    </svg>
  }
  if (type === 'hbars') {
    const vals = [34, 19, 16, 14, 11]
    return <svg viewBox={`0 0 ${w} ${h}`} className="report-preview" aria-hidden="true">
      {vals.map((v, i) => <g key={i} transform={`translate(8 ${8 + i * 14})`}><rect width={w - 16} height="7" rx="3.5" fill="#eef3f0" /><rect width={((w - 16) * v) / 40} height="7" rx="3.5" fill={i === 0 ? color : i < 3 ? palette.moss : palette.amber} /></g>)}
    </svg>
  }
  if (type === 'stacked') {
    const parts = [54, 18, 11, 10, 7], colors = [color, palette.green, palette.moss, palette.teal, palette.amber]
    let x = 8
    return <svg viewBox={`0 0 ${w} ${h}`} className="report-preview" aria-hidden="true">
      {parts.map((p, i) => { const pw = ((w - 16) * p) / 100; const el = <rect key={i} x={x} y="22" width={pw} height="22" fill={colors[i]} />; x += pw; return el })}
      {parts.slice(0, 3).map((p, i) => <text key={i} x={8 + i * 70} y="62" fontSize="9" fill={palette.muted}>{p} %</text>)}
    </svg>
  }
  const groups = type === 'grouped' ? [[26, -9], [38, 8], [65, 33]] : [[62], [54], [30], [50], [24]]
  const slot = (w - 16) / groups.length
  return <svg viewBox={`0 0 ${w} ${h}`} className="report-preview" aria-hidden="true">
    <line x1="8" x2={w - 8} y1="56" y2="56" stroke="#c9d8d0" />
    {groups.map((g, gi) => g.map((v, si) => {
      const bw = Math.min(18, (slot * 0.7) / g.length), x = 8 + gi * slot + (slot - bw * g.length) / 2 + si * bw
      return <rect key={`${gi}-${si}`} x={x + 1} y={v >= 0 ? 56 - v * 0.7 : 56} width={bw - 2} height={Math.abs(v) * 0.7} rx="2" fill={v < 0 ? palette.red : si === 0 ? color : palette.amber} />
    }))}
  </svg>
}

export default function ReportsPage({ ctx }: { ctx: ReportContext }) {
  const [history, setHistory] = useState<ReportHistoryEntry[]>([])
  const [busy, setBusy] = useState<string | null>(null)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    const refresh = () => setHistory(readReportHistory())
    refresh()
    window.addEventListener('regedek-report-history', refresh)
    return () => window.removeEventListener('regedek-report-history', refresh)
  }, [])

  const run = async (id: ReportId, format: ExportFormat) => {
    const key = `${id}-${format}`
    setBusy(key); setNotice('')
    try {
      await downloadReport(id, format, ctx)
      setNotice(`Rapport ${format} téléchargé.`)
    } catch {
      setNotice('La génération du rapport a échoué. Réessayez.')
    } finally { setBusy(null) }
  }

  const pdfCount = history.filter((h) => h.format === 'PDF').length
  return <>
    <div className="page-heading module-heading">
      <div><div className="eyebrow"><span className="eyebrow-dot" /> RESSOURCES · RAPPORTS <span className="eyebrow-sep">/</span> KINSHASA</div><h1>Rapports</h1><p className="page-description">Des rapports PDF illustrés et des exports CSV prêts à partager, aux couleurs de REGEDEK.</p></div>
      <div className="heading-actions"><button className="secondary-button" onClick={() => run('synthese', 'CSV')} disabled={!!busy}><Download size={15} /> Synthèse CSV</button><button className="primary-button" onClick={() => run('synthese', 'PDF')} disabled={!!busy}>{busy === 'synthese-PDF' ? <LoaderCircle size={15} className="spin" /> : <FileText size={15} />} Synthèse PDF</button></div>
    </div>
    <div className="demo-banner"><Sparkles size={15} /><span><strong>Mode démonstration</strong> — Les rapports sont générés dans votre navigateur à partir des données fictives. La devise choisie ({ctx.currency}) et votre profil y figurent.</span></div>

    <section className="metric-grid module-metrics" aria-label="Indicateurs des rapports">
      <article className="metric-card"><span className="module-metric-icon"><FileBarChart size={17} /></span><p className="metric-label">Rapports disponibles</p><strong className="metric-value">{reportCatalog.length}</strong><span className="metric-change"><span className="metric-neutral-dot" />avec graphiques et tableaux</span></article>
      <article className="metric-card"><span className="module-metric-icon"><FileText size={17} /></span><p className="metric-label">Formats</p><strong className="metric-value">PDF · CSV</strong><span className="metric-change"><span className="metric-neutral-dot" />PDF A4 couleur, CSV pour tableur</span></article>
      <article className="metric-card"><span className="module-metric-icon"><Clock3 size={17} /></span><p className="metric-label">Générés cette session</p><strong className="metric-value">{history.length}</strong><span className="metric-change"><span className="metric-neutral-dot" />dont {pdfCount} PDF</span></article>
    </section>

    <section className="report-grid" aria-label="Catalogue des rapports">
      {reportCatalog.map((r) => <article key={r.id} className="panel report-card" style={{ ['--report-color' as string]: r.color }}>
        <div className="report-card-top"><span className="report-period">{r.period}</span><span className="report-sources">{r.sources.join(' · ')}</span></div>
        <h2>{r.title}</h2>
        <p>{r.description}</p>
        <div className="report-preview-wrap"><Preview type={r.preview} color={r.color} /></div>
        <ul className="report-contents">{r.contents.map((c) => <li key={c}>{c}</li>)}</ul>
        <div className="report-actions">
          <button className="secondary-button" onClick={() => run(r.id, 'CSV')} disabled={!!busy}>{busy === `${r.id}-CSV` ? <LoaderCircle size={14} className="spin" /> : <Download size={14} />} CSV</button>
          <button className="primary-button" onClick={() => run(r.id, 'PDF')} disabled={!!busy}>{busy === `${r.id}-PDF` ? <LoaderCircle size={14} className="spin" /> : <FileText size={14} />} {busy === `${r.id}-PDF` ? 'Génération…' : 'Télécharger le PDF'}</button>
        </div>
      </article>)}
    </section>

    <article className="panel module-table-panel report-history">
      <div className="panel-heading module-panel-heading"><div><span className="panel-icon"><Clock3 size={17} /></span><div><h2>Historique de la session</h2><p>Rapports et exports générés depuis l’ouverture de l’onglet, sur toutes les pages</p></div></div><span className="module-record-count">{history.length} exports</span></div>
      {history.length === 0 ? <p className="report-empty">Aucun rapport généré pour l’instant. Choisissez un rapport ci-dessus.</p> : <div className="table-scroll module-table-scroll"><table className="module-table"><thead><tr><th>Rapport</th><th>Format</th><th>Généré le</th><th>Profil</th><th>Devise</th></tr></thead><tbody>
        {history.map((h, i) => <tr key={`${h.at}-${i}`}><td><strong>{h.title}</strong></td><td><span className={`report-format ${h.format === 'PDF' ? 'is-pdf' : ''}`}>{h.format}</span></td><td>{new Date(h.at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}</td><td>{h.profile}</td><td>{h.currency}</td></tr>)}
      </tbody></table></div>}
    </article>
    {notice && <div className="toast-message" role="status"><span className="status-dot" />{notice}<button aria-label="Fermer le message" onClick={() => setNotice('')}>×</button></div>}
    <div className="page-bottom"><span>© 2026 REGEDEK · SmartWaste</span><span>Rapports générés localement — données fictives</span></div>
  </>
}

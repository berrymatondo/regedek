'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle, ArrowDownRight, ArrowUpRight, Banknote, Check, Download, FileText, Gauge, Landmark,
  RotateCcw, ShieldAlert, ShieldCheck, SlidersHorizontal, TrendingUp, Wallet,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { fxFactor } from '@/lib/currency'
import { formatNumber } from '@/lib/report-data'
import {
  baseVerdict, breakpoints, computeInvestment, defaultInvest, DSCR_COVENANT, fundUses, HORIZON, investFields, sanitizeInvest,
  sensitivity, START_YEAR, stressTests, type FieldDef, type InvestAssumptions, type InvestResult,
} from '@/lib/investment'
import type { ReportContext } from '@/lib/reports'

type Props = { ctx: ReportContext; assumptions: InvestAssumptions; onChange: (next: InvestAssumptions) => void; onExport: (format: 'PDF' | 'CSV') => Promise<void>; onNavigate: (page: string) => void }

// ---------- formats ----------
const useFormats = (ctx: ReportContext) => {
  const k = fxFactor(ctx.currency, ctx.rate)
  const c = ctx.currency
  const short = (usd: number, signed = false) => {
    const v = usd * k, a = Math.abs(v)
    const sign = v < 0 ? '−' : signed && v > 0 ? '+' : ''
    const body = a >= 1e9 ? `${formatNumber(a / 1e9, 2)} Md` : a >= 1e6 ? `${formatNumber(a / 1e6, 2)} M` : a >= 1e4 ? `${formatNumber(a / 1e3, 0)} k` : formatNumber(a, a < 100 ? 2 : 0)
    return `${sign}${body} ${c}`
  }
  const thousands = (usd: number) => { const v = Math.round(usd * k / 1000); return `${v < 0 ? '−' : ''}${formatNumber(Math.abs(v))}` }
  return { k, c, short, thousands }
}
const signedNum = (v: number, digits = 1) => `${v < 0 ? '−' : ''}${formatNumber(Math.abs(v), digits)}`
const pct = (v: number | null, digits = 1) => (v === null ? 'n.d.' : `${signedNum(v, digits)} %`)
const ratio = (v: number | null) => (v === null ? '—' : formatNumber(v, 2))
const years = (v: number | null) => (v === null ? `> ${HORIZON} ans` : `${formatNumber(v, 1)} ans`)

function Heading({ eyebrow, title, description, onExport }: { eyebrow: string; title: string; description: string; onExport: Props['onExport'] }) {
  const [busy, setBusy] = useState<'PDF' | 'CSV' | null>(null)
  const run = async (f: 'PDF' | 'CSV') => { setBusy(f); try { await onExport(f) } finally { setBusy(null) } }
  return <div className="page-heading module-heading">
    <div><div className="eyebrow"><span className="eyebrow-dot" /> {eyebrow} <span className="eyebrow-sep">/</span> KINSHASA</div><h1>{title}</h1><p className="page-description">{description}</p></div>
    <div className="heading-actions"><Button className="secondary-button" disabled={!!busy} onClick={() => run('CSV')}><Download data-icon="inline-start" />CSV</Button><Button className="primary-button" disabled={!!busy} onClick={() => run('PDF')}><FileText data-icon="inline-start" />{busy === 'PDF' ? 'Génération…' : 'Dossier investisseur PDF'}</Button></div>
  </div>
}

function Kpi({ icon: Icon, label, value, note, tone }: { icon: typeof Landmark; label: string; value: string; note: string; tone?: 'good' | 'warn' | 'bad' }) {
  return <article className={`metric-card invest-kpi ${tone ?? ''}`}><span className="module-metric-icon"><Icon size={17} /></span><p className="metric-label">{label}</p><strong className="metric-value">{value}</strong><span className="metric-change">{tone === 'bad' ? <ArrowDownRight size={13} /> : tone === 'good' ? <ArrowUpRight size={13} /> : <span className="metric-neutral-dot" />}{note}</span></article>
}

function Verdict({ result, a, short }: { result: InvestResult; a: InvestAssumptions; short: (v: number, s?: boolean) => string }) {
  const v = baseVerdict(result)
  const profitable = result.npv >= 0
  const bankable = result.minDscr === null || result.minDscr >= DSCR_COVENANT
  const text = `${profitable ? 'Rentable' : 'Non rentable'} au taux de ${formatNumber(a.discountRate, 1)} % : VAN ${short(result.npv, true)}, TRI ${pct(result.irr)}. ${result.minDscr === null ? 'Aucun prêt dans le montage.' : `${bankable ? 'Finançable' : 'Couverture de la dette insuffisante'} : DSCR minimal ${ratio(result.minDscr)} (seuil bancaire ${formatNumber(DSCR_COVENANT, 1)}).`}`
  return <div className={`invest-verdict ${v === 'Résiste' ? 'good' : v === 'Sous tension' ? 'warn' : 'bad'}`}>{v === 'Résiste' ? <ShieldCheck size={18} /> : <AlertTriangle size={18} />}<div><strong>Avis : {v === 'Résiste' ? 'programme rentable et finançable' : v === 'Sous tension' ? 'programme sous tension' : 'programme en rupture'}</strong><p>{text}</p></div></div>
}

// ---------- graphiques ----------
/** Graduations « rondes » (1, 2, 2,5 ou 5 × 10^n) couvrant [min, max]. */
const niceTicks = (min: number, max: number, count = 4) => {
  const raw = (max - min || 1) / count
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((v) => v >= raw)!
  const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step
  return Array.from({ length: Math.round((hi - lo) / step) + 1 }, (_, i) => lo + i * step)
}
function CashFlowChart({ result, k, c }: { result: InvestResult; k: number; c: string }) {
  const W = 640, H = 250, L = 52, R = 12, T = 16, B = 30
  const fcf = result.rows.map((r) => r.fcf * k), cum = result.rows.map((r) => r.cumulative * k)
  const all = [...fcf, ...cum, 0]
  const ticks = niceTicks(Math.min(...all), Math.max(...all))
  const max = ticks[ticks.length - 1], min = ticks[0]
  const span = max - min || 1
  const y = (v: number) => T + (max - v) / span * (H - T - B)
  const slot = (W - L - R) / fcf.length
  const x = (i: number) => L + slot * i + slot / 2
  const label = (v: number) => { const a = Math.abs(v); if (a < 1) return '0'; return `${v < 0 ? '−' : ''}${a >= 1e9 ? `${formatNumber(a / 1e9, 1)} Md` : a >= 1e6 ? `${formatNumber(a / 1e6, 1)} M` : `${formatNumber(a / 1e3, 0)} k`}` }
  return <svg className="invest-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Flux de trésorerie annuels et cumulés en ${c}`}>
    {ticks.map((t) => <g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} className="grid" /><text x={L - 6} y={y(t) + 3} className="axis" textAnchor="end">{label(t)}</text></g>)}
    <line x1={L} x2={W - R} y1={y(0)} y2={y(0)} className="zero" />
    {fcf.map((v, i) => <rect key={i} x={x(i) - slot * 0.3} width={slot * 0.6} y={Math.min(y(0), y(v))} height={Math.max(1, Math.abs(y(v) - y(0)))} rx={3} className={v < 0 ? 'bar-neg' : 'bar-pos'} />)}
    <polyline points={cum.map((v, i) => `${x(i)},${y(v)}`).join(' ')} className="cum-line" />
    {cum.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r={3} className="cum-dot" />)}
    {result.rows.map((r, i) => <text key={r.year} x={x(i)} y={H - 10} className="axis" textAnchor="middle">{r.year}</text>)}
  </svg>
}

function DscrChart({ result }: { result: InvestResult }) {
  const W = 420, H = 230, L = 30, R = 8, T = 16, B = 26
  const rows = result.rows
  const max = Math.ceil(Math.max(2.5, ...rows.map((r) => (r.dscr ?? 0) * 1.1)))
  const y = (v: number) => T + (1 - v / max) * (H - T - B)
  const slot = (W - L - R) / rows.length
  const x = (i: number) => L + slot * i + slot / 2
  return <svg className="invest-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Ratio de couverture du service de la dette par année">
    {Array.from({ length: max + 1 }, (_, i) => i).map((t) => <g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} className="grid" /><text x={L - 6} y={y(t) + 3} className="axis" textAnchor="end">{formatNumber(t, 1)}</text></g>)}
    <line x1={L} x2={W - R} y1={y(DSCR_COVENANT)} y2={y(DSCR_COVENANT)} className="covenant" /><text x={W - R} y={y(DSCR_COVENANT) + 12} className="axis covenant-label" textAnchor="end">seuil {formatNumber(DSCR_COVENANT, 1)}</text>
    {rows.map((r, i) => r.dscr === null
      ? <text key={r.year} x={x(i)} y={y(0) - 6} className="axis" textAnchor="middle">{r.debtService > 0 ? 'diff.' : '—'}</text>
      : <g key={r.year}><rect x={x(i) - slot * 0.28} width={slot * 0.56} y={y(Math.min(r.dscr, max))} height={y(0) - y(Math.min(r.dscr, max))} rx={3} className={r.dscr < 1 ? 'bar-neg' : r.dscr < DSCR_COVENANT ? 'bar-warn' : 'bar-pos'} /><text x={x(i)} y={y(Math.min(r.dscr, max)) - 4} className="value" textAnchor="middle">{formatNumber(r.dscr, 2)}</text></g>)}
    {rows.map((r, i) => <text key={`l${r.year}`} x={x(i)} y={H - 9} className="axis" textAnchor="middle">{String(r.year).slice(2)}</text>)}
  </svg>
}

function Donut({ parts }: { parts: { label: string; value: number; color: string }[] }) {
  const total = parts.reduce((s, p) => s + p.value, 0) || 1
  let acc = 0
  const r = 40, c = 2 * Math.PI * r
  return <svg className="invest-donut" viewBox="0 0 100 100" role="img" aria-label={parts.map((p) => `${p.label} ${Math.round(p.value / total * 100)} %`).join(', ')}>
    <circle cx="50" cy="50" r={r} fill="none" stroke="#eef3f0" strokeWidth="16" />
    {parts.filter((p) => p.value > 0).map((p) => { const len = p.value / total * c; const el = <circle key={p.label} cx="50" cy="50" r={r} fill="none" stroke={p.color} strokeWidth="16" strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-acc} transform="rotate(-90 50 50)" />; acc += len; return el })}
  </svg>
}

function Tornado({ items, base, short }: { items: ReturnType<typeof sensitivity>; base: number; short: (v: number, s?: boolean) => string }) {
  const W = 1000, rowH = 30, L = 190, R = 16, T = 24, PAD = 70
  const H = T + items.length * rowH + 10
  const values = items.flatMap((s) => [s.low, s.high]).concat(base, 0)
  const min = Math.min(...values), max = Math.max(...values), span = max - min || 1
  const x = (v: number) => L + PAD + (v - min) / span * (W - L - R - 2 * PAD)
  return <svg className="invest-chart tornado" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Sensibilité de la VAN aux principales hypothèses">
    <line x1={x(base)} x2={x(base)} y1={T - 8} y2={H - 4} className="base-line" /><text x={x(base)} y={T - 11} className="axis" textAnchor="middle">VAN de base {short(base, true)}</text>
    {min < 0 && <line x1={x(0)} x2={x(0)} y1={T - 4} y2={H - 4} className="zero" />}
    {items.map((s, i) => {
      const cy = T + i * rowH + rowH / 2
      const seg = (v: number, label: string, key: string) => { const x0 = Math.min(x(base), x(v)), w = Math.max(1, Math.abs(x(v) - x(base))); const left = v < base; return <g key={key}><rect x={x0} y={cy - 9} width={w} height={18} rx={3} className={v < 0 ? 'bar-neg' : left ? 'bar-warn' : 'bar-pos'} /><text x={left ? x0 - 4 : x0 + w + 4} y={cy + 3.5} className="value" textAnchor={left ? 'end' : 'start'}>{label}</text></g> }
      return <g key={s.label}><text x={8} y={cy + 4} className="label">{s.label}</text>{seg(s.low, s.lowLabel, 'l')}{seg(s.high, s.highLabel, 'h')}</g>
    })}
  </svg>
}

// ---------- saisie des hypothèses ----------
function NumberField({ field, value, onCommit }: { field: FieldDef; value: number; onCommit: (v: number) => void }) {
  const [draft, setDraft] = useState(String(value).replace('.', ','))
  useEffect(() => { setDraft(String(value).replace('.', ',')) }, [value])
  const commit = () => {
    const n = Number(draft.replace(/\s/g, '').replace(',', '.'))
    if (Number.isFinite(n)) onCommit(Math.min(field.max, Math.max(field.min, n)))
    else setDraft(String(value).replace('.', ','))
  }
  return <label className="invest-field" title={field.hint}><span>{field.label}</span><div><input inputMode="decimal" value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === 'Enter') commit() }} /><em>{field.unit}</em></div>{field.hint && <small>{field.hint}</small>}</label>
}

function Assumptions({ a, onChange }: { a: InvestAssumptions; onChange: (next: InvestAssumptions) => void }) {
  const isDefault = investFields.every(({ fields }) => fields.every((f) => a[f.key] === defaultInvest[f.key]))
  return <article className="panel invest-assumptions">
    <div className="panel-heading"><div><span className="panel-icon"><SlidersHorizontal size={17} /></span><div><h2>Hypothèses du plan</h2><p>Montants en USD · recalcul immédiat de toutes les analyses</p></div></div><button className="text-action" disabled={isDefault} onClick={() => onChange(defaultInvest)}><RotateCcw size={13} /> Plan de base</button></div>
    {investFields.map(({ group, fields }) => <fieldset key={group}><legend>{group}</legend><div className="invest-fields">{fields.map((f) => <NumberField key={f.key} field={f} value={a[f.key]} onCommit={(v) => onChange(sanitizeInvest({ ...a, [f.key]: v }))} />)}</div></fieldset>)}
    <p className="invest-equity-note">Fonds propres : {formatNumber(100 - a.grantShare - a.loanShare)} % du CAPEX (complément de la subvention et du prêt).</p>
  </article>
}

// ---------- page Plan d'investissement ----------
export function InvestmentPlanPage({ ctx, assumptions: a, onChange, onExport, onNavigate }: Props) {
  const { k, c, short, thousands } = useFormats(ctx)
  const r = useMemo(() => computeInvestment(a), [a])
  const uses = fundUses(a)
  const financing = [
    { label: 'Subvention', value: r.grant, color: '#97bd50' },
    { label: `Prêt (${formatNumber(a.loanRate, 1)} %, ${a.loanYears} ans)`, value: r.loan, color: '#087f53' },
    { label: 'Fonds propres', value: r.equity, color: '#2a9d8f' },
  ]
  const steady = r.rows[r.rows.length - 1]
  return <>
    <Heading eyebrow="ANALYSE · INVESTISSEURS" title="Plan d’investissement" description={`Rentabilité sur ${HORIZON} ans (${START_YEAR} — ${START_YEAR + HORIZON - 1}) du programme de ${a.points} nouveaux points de collecte : flux de trésorerie, VAN, TRI, montage financier et capacité de remboursement.`} onExport={onExport} />
    <Verdict result={r} a={a} short={short} />
    <section className="metric-grid invest-kpis" aria-label="Indicateurs investisseurs">
      <Kpi icon={Landmark} label="VAN du projet" value={short(r.npv, true)} note={`actualisée à ${formatNumber(a.discountRate, 1)} %, sans valeur résiduelle`} tone={r.npv >= 0 ? 'good' : 'bad'} />
      <Kpi icon={TrendingUp} label="TRI du projet" value={pct(r.irr)} note={`rendement exigé ${formatNumber(a.discountRate, 1)} %`} tone={r.irr !== null && r.irr >= a.discountRate ? 'good' : 'bad'} />
      <Kpi icon={Wallet} label="TRI des fonds propres" value={pct(r.equityIrr)} note={`après subvention et prêt · ${short(r.equity)} investis`} tone={r.equityIrr !== null && r.equityIrr >= a.discountRate ? 'good' : 'bad'} />
      <Kpi icon={Gauge} label="Délai de récupération" value={years(r.payback)} note={`actualisé : ${years(r.discountedPayback)}`} />
      <Kpi icon={Banknote} label="Besoin de financement maximal" value={short(r.peakFunding)} note="creux de trésorerie cumulée du projet" />
      <Kpi icon={ShieldCheck} label="DSCR minimal" value={ratio(r.minDscr)} note={r.minDscr === null ? 'aucun remboursement de prêt' : `moyenne ${ratio(r.avgDscr)} · seuil ${formatNumber(DSCR_COVENANT, 1)}`} tone={r.minDscr === null ? undefined : r.minDscr >= DSCR_COVENANT ? 'good' : r.minDscr >= 1 ? 'warn' : 'bad'} />
    </section>
    <div className="invest-layout">
      <Assumptions a={a} onChange={onChange} />
      <div className="invest-main">
        <article className="panel invest-panel"><div className="panel-heading"><div><span className="panel-icon"><TrendingUp size={17} /></span><div><h2>Flux de trésorerie du projet</h2><p>Barres : flux annuel disponible · courbe : cumul ({c})</p></div></div></div><div className="invest-chart-scroll"><CashFlowChart result={r} k={k} c={c} /></div>
          <div className="invest-legend"><span><i className="sw pos" /> Flux positif</span><span><i className="sw neg" /> Flux négatif (investissement)</span><span><i className="sw line" /> Trésorerie cumulée</span></div>
          <p className="invest-reading">Un point type dégage {short(r.pointMonthly.result, true)} par mois ({formatNumber(r.pointMonthly.subscribers)} abonnés, {short(r.pointMonthly.revenue)} de recettes pour {short(r.pointMonthly.opex)} de charges). En {steady.year}, les {steady.pointsOpen} points produisent un excédent brut de {short(steady.ebitda)} par an.</p>
        </article>
        <div className="invest-two">
          <article className="panel invest-panel"><div className="panel-heading"><div><span className="panel-icon"><Wallet size={17} /></span><div><h2>Montage financier</h2><p>Origine des {short(r.totalCapex)} investis</p></div></div></div>
            <div className="invest-financing"><Donut parts={financing} /><div className="invest-financing-legend">{financing.map((f) => <div key={f.label}><i style={{ background: f.color }} /><span>{f.label}</span><strong>{short(f.value)}</strong><em>{formatNumber(f.value / (r.totalCapex || 1) * 100)} %</em></div>)}</div></div>
            <h3 className="invest-subtitle">Utilisation des fonds</h3>
            <div className="invest-uses">{uses.map((u) => <div key={u.label}><span>{u.label}</span><div className="bar"><i style={{ width: `${u.value / Math.max(...uses.map((x) => x.value)) * 100}%` }} /></div><strong>{short(u.value)}</strong></div>)}</div>
            <button className="table-link" onClick={() => onNavigate('Investissements')}>Détail des postes (Investissements) →</button>
          </article>
          <article className="panel invest-panel"><div className="panel-heading"><div><span className="panel-icon"><ShieldCheck size={17} /></span><div><h2>Capacité de remboursement</h2><p>DSCR = flux disponible pour la dette ÷ service de la dette</p></div></div></div>
            <div className="invest-chart-scroll"><DscrChart result={r} /></div>
            <p className="invest-reading">Prêt de {short(r.loan)} à {formatNumber(a.loanRate, 1)} % sur {a.loanYears} ans, dont {a.graceYears} an(s) de différé (intérêts seuls). Un DSCR supérieur à {formatNumber(DSCR_COVENANT, 1)} chaque année est le niveau généralement attendu par les prêteurs.</p>
          </article>
        </div>
      </div>
    </div>
    <article className="panel invest-panel invest-table-panel"><div className="panel-heading"><div><span className="panel-icon"><FileText size={17} /></span><div><h2>Plan financier sur {HORIZON} ans</h2><p>Montants en milliers de {c} · flux de fin d’année</p></div></div></div>
      <div className="table-scroll"><table className="module-table invest-table"><thead><tr><th>Année</th><th>Points en service</th><th>Recettes</th><th>Charges</th><th>Excédent brut (EBE)</th><th>Impôt</th><th>CAPEX & renouvellement</th><th>Flux disponible</th><th>Cumul</th><th>Service de la dette</th><th>DSCR</th></tr></thead>
        <tbody>{r.rows.map((y) => <tr key={y.year}><td><strong>{y.year}</strong></td><td>{y.pointsOpen}</td><td>{thousands(y.revenue)}</td><td>{thousands(y.charges)}</td><td>{thousands(y.ebitda)}</td><td>{thousands(y.tax)}</td><td>{thousands(y.capex + y.renewal)}</td><td className={y.fcf < 0 ? 'module-negative' : 'positive'}>{thousands(y.fcf)}</td><td className={y.cumulative < 0 ? 'module-negative' : 'positive'}>{thousands(y.cumulative)}</td><td>{thousands(y.debtService)}</td><td>{y.dscr === null ? (y.debtService > 0 ? 'différé' : '—') : formatNumber(y.dscr, 2)}</td></tr>)}</tbody>
        <tfoot><tr><td><strong>Total</strong></td><td>{a.points}</td><td>{thousands(r.rows.reduce((s, y) => s + y.revenue, 0))}</td><td>{thousands(r.rows.reduce((s, y) => s + y.charges, 0))}</td><td>{thousands(r.rows.reduce((s, y) => s + y.ebitda, 0))}</td><td>{thousands(r.rows.reduce((s, y) => s + y.tax, 0))}</td><td>{thousands(r.rows.reduce((s, y) => s + y.capex + y.renewal, 0))}</td><td>{thousands(r.rows.reduce((s, y) => s + y.fcf, 0))}</td><td>—</td><td>{thousands(r.rows.reduce((s, y) => s + y.debtService, 0))}</td><td>—</td></tr></tfoot>
      </table></div>
      <p className="invest-reading">Méthode : analyse incrémentale (seuls les flux créés par les nouveaux points sont comptés), points mis en service à {formatNumber(60)} % la première année et {formatNumber(40)} % la deuxième, 6 mois d’exploitation l’année d’ouverture, impôt avec report des pertes, aucune valeur résiduelle en fin de période (approche prudente). <button className="table-link" onClick={() => onNavigate('Risques & sensibilité')}>Voir les risques et la sensibilité →</button></p>
    </article>
  </>
}

// ---------- page Risques & sensibilité ----------
export function RiskPage({ ctx, assumptions: a, onExport, onNavigate }: Props) {
  const { short } = useFormats(ctx)
  const r = useMemo(() => computeInvestment(a), [a])
  const sens = useMemo(() => sensitivity(a), [a])
  const stress = useMemo(() => stressTests(a), [a])
  const breaks = useMemo(() => breakpoints(a), [a])
  const resisted = stress.filter((s) => s.verdict === 'Résiste').length
  const recovery = breaks[0]
  const fmtBreak = (v: number, b: (typeof breaks)[number]) => (b.money ? short(v) : `${formatNumber(v, b.digits)} ${b.unit}`)
  return <>
    <Heading eyebrow="ANALYSE · INVESTISSEURS" title="Risques & sensibilité" description="Ce qui peut faire dérailler le plan d’investissement, de combien, et à partir de quel seuil : sensibilité de la VAN, tests de résistance et seuils de rupture." onExport={onExport} />
    <Verdict result={r} a={a} short={short} />
    {(() => {
      const fragile = resisted < stress.length / 2 || (recovery.threshold !== null && recovery.current - recovery.threshold < 5)
      return <div className={`invest-verdict ${fragile ? 'warn' : 'good'}`}>{fragile ? <AlertTriangle size={18} /> : <ShieldCheck size={18} />}<div><strong>Robustesse : {fragile ? 'plan fragile, à sécuriser avant présentation' : 'plan robuste'}</strong><p>{resisted} choc(s) sur {stress.length} absorbé(s). {recovery.threshold !== null ? `La VAN s’annule si le recouvrement passe sous ${formatNumber(recovery.threshold, 1)} % (actuel ${formatNumber(recovery.current)} %). ` : ''}{fragile ? `Leviers : sécuriser « ${sens[0].label} » et « ${sens[1].label} », négocier une indexation contractuelle des forfaits, augmenter la part de subvention ou réduire le CAPEX.` : 'Les principaux chocs sont absorbés sans mettre en défaut le remboursement de la dette.'}</p></div></div>
    })()}
    <section className="metric-grid invest-kpis" aria-label="Indicateurs de risque">
      <Kpi icon={ShieldCheck} label="Tests de résistance" value={`${resisted} / ${stress.length}`} note="chocs absorbés (VAN ≥ 0 et DSCR ≥ 1,2)" tone={resisted >= stress.length / 2 ? 'good' : 'warn'} />
      <Kpi icon={AlertTriangle} label="Hypothèse la plus sensible" value={sens[0].label} note={`écart de VAN : ${short(Math.abs(sens[0].high - sens[0].low))}`} />
      <Kpi icon={Gauge} label="Marge sur le recouvrement" value={recovery.threshold === null ? '—' : `${signedNum(recovery.current - recovery.threshold)} pts`} note={recovery.threshold === null ? 'pas de seuil dans la plage' : `VAN nulle à ${formatNumber(recovery.threshold, 1)} % (actuel ${formatNumber(recovery.current)} %)`} tone={recovery.threshold !== null && recovery.current - recovery.threshold >= 5 ? 'good' : 'warn'} />
    </section>
    <article className="panel invest-panel"><div className="panel-heading"><div><span className="panel-icon"><SlidersHorizontal size={17} /></span><div><h2>Sensibilité de la VAN</h2><p>Chaque barre montre la VAN quand une seule hypothèse varie, les autres restant au plan de base</p></div></div></div>
      <div className="invest-chart-scroll"><Tornado items={sens} base={r.npv} short={short} /></div>
      <div className="invest-legend"><span><i className="sw pos" /> Améliore la VAN</span><span><i className="sw warn" /> Dégrade la VAN</span><span><i className="sw neg" /> VAN négative</span></div>
      <p className="invest-reading">Les hypothèses du haut du graphique sont celles à sécuriser en priorité : ce sont elles qui doivent être étayées par des données terrain (enquêtes de consentement à payer, historique de recouvrement, devis).</p>
    </article>
    <article className="panel invest-panel"><div className="panel-heading"><div><span className="panel-icon"><ShieldAlert size={17} /></span><div><h2>Tests de résistance</h2><p>Chocs défavorables appliqués au plan de base</p></div></div></div>
      <div className="table-scroll"><table className="module-table invest-table"><thead><tr><th>Choc</th><th>Hypothèse</th><th>VAN</th><th>TRI</th><th>DSCR minimal</th><th>Besoin de financement</th><th>Verdict</th></tr></thead>
        <tbody>{stress.map((s) => <tr key={s.name}><td><strong>{s.name}</strong></td><td className="invest-detail">{s.detail}</td><td className={s.npv < 0 ? 'module-negative' : 'positive'}>{short(s.npv, true)}</td><td>{pct(s.irr)}</td><td>{ratio(s.minDscr)}</td><td>{short(s.peakFunding)}</td><td><span className={`invest-badge ${s.verdict === 'Résiste' ? 'good' : s.verdict === 'Sous tension' ? 'warn' : 'bad'}`}>{s.verdict}</span></td></tr>)}</tbody>
      </table></div>
      <p className="invest-reading"><strong>Résiste</strong> : VAN positive et DSCR ≥ {formatNumber(DSCR_COVENANT, 1)}. <strong>Sous tension</strong> : la dette reste remboursable (DSCR ≥ 1) mais la rentabilité ou la marge bancaire est entamée. <strong>Rupture</strong> : les flux ne couvrent plus le service de la dette une année au moins.</p>
    </article>
    <article className="panel invest-panel"><div className="panel-heading"><div><span className="panel-icon"><Gauge size={17} /></span><div><h2>Seuils de rupture</h2><p>Valeur à partir de laquelle la VAN devient nulle (ou le DSCR tombe à 1), une hypothèse à la fois</p></div></div></div>
      <div className="invest-breaks">{breaks.map((b) => {
        const margin = b.threshold === null ? null : b.direction === 'min' ? b.current - b.threshold : b.threshold - b.current
        const rel = margin === null ? null : margin / (b.current || 1) * 100
        const tone = rel === null ? '' : rel >= 10 ? 'good' : rel >= 3 ? 'warn' : 'bad'
        return <div key={b.label} className={`invest-break ${tone}`}><span>{b.label}</span><strong>{b.threshold === null ? 'Hors plage' : fmtBreak(b.threshold, b)}</strong><em>Actuel : {fmtBreak(b.current, b)}{margin !== null && <> · marge {b.unit === '%' ? `${signedNum(margin)} pts` : `${signedNum(rel!)} %`}</>}</em></div>
      })}</div>
      <p className="invest-reading">Une marge faible signale une hypothèse à sécuriser avant d’engager les fonds (par exemple : contrat de recouvrement, clause d’indexation des forfaits, devis fermes). Modifiez les hypothèses dans <button className="table-link" onClick={() => onNavigate('Plan d’investissement')}>Plan d’investissement →</button></p>
    </article>
    <div className="invest-footnote"><Check size={14} /> Analyse déterministe sur données de démonstration, à valider avec les équipes REGEDEK et les partenaires financiers.</div>
  </>
}

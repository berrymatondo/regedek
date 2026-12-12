'use client'

import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { ArrowDownRight, ArrowUpRight, Coins, MapPin, Recycle, Sparkles, Truck, Users } from 'lucide-react'
import { InfoTip } from '@/components/ui-extras'
import {
  collectedTonnes, monthlyCharges, monthlyCosts, monthlyIncome, monthlyRevenue, monthlySurplus, months, network,
  operatingMargin, subscribedHouseholds, territories, wasteSplit,
} from '@/lib/report-data'

type Fmt = (usd: number) => string
const CURRENT = 5 // juin 2026 : dernier mois réalisé
const nf = (v: number, d = 0) => v.toLocaleString('fr-FR', { maximumFractionDigits: d, minimumFractionDigits: d })

/** Fait défiler un nombre de 0 à sa valeur (désactivé si l'utilisateur limite les animations). */
function useCountUp(target: number, duration = 1100) {
  const [value, setValue] = useState(target)
  const first = useRef(true)
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) { setValue(target); return }
    const from = first.current ? 0 : value
    first.current = false
    const start = performance.now()
    let frame = 0
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - (1 - t) ** 3
      setValue(from + (target - from) * eased)
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, duration])
  return value
}

function CountUp({ value, format }: { value: number; format: (v: number) => string }) {
  const v = useCountUp(value)
  return <>{format(v)}</>
}

/** Mini-courbe 12 mois : réalisé (jan.–juin) en trait plein, prévision en pointillés, survol = infobulle. */
function Sparkline({ values, format, tone = 'light', label }: { values: number[]; format: (v: number) => string; tone?: 'light' | 'dark'; label: string }) {
  const [hover, setHover] = useState<number | null>(null)
  const W = 200, H = 52, P = 5
  const min = Math.min(...values), max = Math.max(...values), span = max - min || 1
  const x = (i: number) => P + i * (W - 2 * P) / (values.length - 1)
  const y = (v: number) => P + (1 - (v - min) / span) * (H - 2 * P)
  const path = (from: number, to: number) => values.slice(from, to + 1).map((v, i) => `${i ? 'L' : 'M'}${x(from + i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')
  const area = `${path(0, CURRENT)} L${x(CURRENT).toFixed(1)},${H} L${x(0).toFixed(1)},${H} Z`
  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const i = Math.round(((e.clientX - r.left) / r.width * W - P) / ((W - 2 * P) / (values.length - 1)))
    setHover(Math.max(0, Math.min(values.length - 1, i)))
  }
  const h = hover ?? CURRENT
  return <div className={`kpi-spark ${tone}`}>
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={`${label} : ${months.map((m, i) => `${m} ${format(values[i])}`).join(', ')}`} onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
      <path d={area} className="spark-area" />
      <path d={path(CURRENT, values.length - 1)} className="spark-forecast" />
      <path d={path(0, CURRENT)} className="spark-line" />
      {hover !== null && <line x1={x(h)} x2={x(h)} y1={0} y2={H} className="spark-cross" />}
      <circle cx={x(h)} cy={y(values[h])} r={3.6} className="spark-dot" />
    </svg>
    <span className="kpi-spark-tip" style={{ left: `${x(h) / W * 100}%` }}>{months[h]}{h > CURRENT ? ' (prév.)' : ''} · <b>{format(values[h])}</b></span>
  </div>
}

function Delta({ text, direction, good }: { text: string; direction: 'up' | 'down'; good: boolean }) {
  return <span className={`kpi-delta ${good ? 'good' : 'watch'}`}>{direction === 'up' ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}{text}</span>
}

export default function KpiBoard({ compact }: { compact: Fmt }) {
  const surplus = monthlyRevenue.map((r, i) => r - monthlyCosts[i])
  const studied = territories.reduce((s, t) => s + t.households, 0)
  const coverage = subscribedHouseholds / studied * 100
  const chargesShare = monthlyCharges / monthlyIncome * 100
  const signed = (v: number) => `${v >= 0 ? '+' : '−'}${compact(Math.abs(v))}`
  return <section className="kpi-board" aria-label="Indicateurs clés">
    <article className="kpi-hero" style={{ ['--i' as string]: 0 }}>
      <div className="kpi-hero-glow" aria-hidden="true" />
      <div className="kpi-hero-top"><span className="kpi-hero-chip"><Sparkles size={13} /> Excédent d’exploitation · juin 2026</span><InfoTip label="Excédent d’exploitation" text="Recettes − charges d’exploitation du mois. La marge rapporte cet excédent aux recettes. Une partie alimente la réserve de renouvellement." /><span className="kpi-hero-margin"><b><CountUp value={operatingMargin} format={(v) => `${nf(v, 1)} %`} /></b> de marge</span></div>
      <strong className="kpi-hero-value"><CountUp value={monthlySurplus} format={(v) => signed(v)} /></strong>
      <p className="kpi-hero-sub">par mois, après {compact(monthlyCharges)} de charges sur {compact(monthlyIncome)} de recettes</p>
      <div className="kpi-split" role="img" aria-label={`Recettes : ${nf(chargesShare, 1)} % de charges, ${nf(100 - chargesShare, 1)} % d’excédent`}>
        <span className="charges" style={{ width: `${chargesShare}%` }} /><span className="surplus" style={{ width: `${Math.max(0, 100 - chargesShare)}%` }} />
      </div>
      <div className="kpi-split-legend"><span><i className="charges" /> Charges {nf(chargesShare, 1)} %</span><span><i className="surplus" /> Excédent {nf(100 - chargesShare, 1)} %</span></div>
      <Sparkline values={surplus} format={signed} tone="dark" label="Excédent mensuel 2026" />
      <p className="kpi-hero-foot">Trait plein : réalisé jan.–juin · pointillés : prévision · survolez la courbe</p>
    </article>

    <article className="kpi-tile" style={{ ['--i' as string]: 1 }}>
      <header><span className="kpi-icon green"><Coins size={17} /></span><span className="kpi-label">Recettes mensuelles</span><InfoTip label="Recettes mensuelles" text="Abonnements effectivement encaissés (forfait × ménages abonnés × recouvrement) + ventes de matières valorisées. Mois de juin 2026." /></header>
      <strong className="kpi-value"><CountUp value={monthlyIncome} format={compact} /></strong>
      <Delta text="18,7 % vs période préc." direction="up" good />
      <Sparkline values={monthlyRevenue} format={compact} label="Recettes mensuelles 2026" />
    </article>

    <article className="kpi-tile" style={{ ['--i' as string]: 2 }}>
      <header><span className="kpi-icon sage"><Truck size={17} /></span><span className="kpi-label">Charges mensuelles</span><InfoTip label="Charges mensuelles" text="Charges d’exploitation du réseau : collecte, transport, personnel, maintenance et frais de structure. Hors investissements (CAPEX)." /></header>
      <strong className="kpi-value"><CountUp value={monthlyCharges} format={compact} /></strong>
      <Delta text="9,6 % vs période préc." direction="up" good={false} />
      <Sparkline values={monthlyCosts} format={compact} label="Charges mensuelles 2026" />
    </article>

    <article className="kpi-tile" style={{ ['--i' as string]: 3 }}>
      <header><span className="kpi-icon lime"><Users size={17} /></span><span className="kpi-label">Ménages abonnés</span><InfoTip label="Ménages abonnés" text="Ménages ayant souscrit une offre. La jauge montre la couverture : abonnés ÷ ménages recensés dans les communes desservies." /></header>
      <strong className="kpi-value"><CountUp value={subscribedHouseholds} format={(v) => nf(Math.round(v))} /></strong>
      <Delta text="12,4 % vs période préc." direction="up" good />
      <div className="kpi-meter" role="img" aria-label={`Couverture : ${nf(coverage, 1)} % des ménages des communes desservies`}><span style={{ width: `${Math.max(2, coverage)}%` }} /></div>
      <p className="kpi-note"><b>{nf(coverage, 1)} %</b> des {nf(studied)} ménages des {territories.length} communes desservies</p>
    </article>

    <article className="kpi-tile" style={{ ['--i' as string]: 4 }}>
      <header><span className="kpi-icon green"><MapPin size={17} /></span><span className="kpi-label">Points de collecte</span><InfoTip label="Points de collecte" text="Points opérationnels et en développement, comparés au réseau cible du plan de déploiement." /></header>
      <strong className="kpi-value"><CountUp value={network.total} format={(v) => nf(Math.round(v))} /><small> / {network.target}</small></strong>
      <span className="kpi-delta neutral">{nf(network.total / network.target * 100, 1)} % du réseau cible</span>
      <div className="kpi-meter two" role="img" aria-label={`${network.operational} opérationnels, ${network.development} en développement, objectif ${network.target}`}><span className="op" style={{ width: `${network.operational / network.target * 100}%` }} /><span className="dev" style={{ width: `${network.development / network.target * 100}%` }} /></div>
      <p className="kpi-note kpi-legend"><span><i className="op" /> {network.operational} opérationnels</span><span><i className="dev" /> {network.development} en développement</span></p>
    </article>

    <article className="kpi-tile kpi-wide" style={{ ['--i' as string]: 5 }}>
      <header><span className="kpi-icon green"><Recycle size={17} /></span><span className="kpi-label">Déchets collectés</span><InfoTip label="Déchets collectés" text="Tonnage collecté sur le mois, réparti par filière : organique, plastique, recyclable, résiduel. Survolez un segment pour le détail." /><span className="kpi-delta good inline"><ArrowUpRight size={13} />15,2 % vs période préc.</span></header>
      <strong className="kpi-value"><CountUp value={collectedTonnes} format={(v) => nf(Math.round(v))} /><small> t / mois</small></strong>
      <div className="kpi-stack" role="img" aria-label={wasteSplit.map((w) => `${w.label} ${w.value} %`).join(', ')}>
        {wasteSplit.map((w) => <span key={w.label} style={{ width: `${w.value}%`, background: w.color }} title={`${w.label} : ${w.value} % · ${nf(collectedTonnes * w.value / 100)} t`}><b className={w.value >= 12 ? '' : 'sr-only'}>{w.value} %</b></span>)}
      </div>
      <div className="kpi-stack-legend">{wasteSplit.map((w) => <span key={w.label}><i style={{ background: w.color }} />{w.label} <em>{nf(collectedTonnes * w.value / 100)} t</em></span>)}</div>
    </article>
  </section>
}

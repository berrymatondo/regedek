'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { ArrowRightLeft, Check, Coins, ExternalLink, History, Landmark, RotateCcw, Settings2, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { external } from '@/lib/regedek'
import { modules } from '@/lib/module-data'
import {
  BCC_REFERENCE, convertMoneyText, formatRate, loadFxHistory, RATE_MAX, RATE_MIN,
  type Currency, type FxHistoryEntry, type FxSettings,
} from '@/lib/currency'

const examples = [
  { label: 'Forfait mensuel d’un ménage', value: '5 USD' },
  { label: 'Résultat mensuel du point GOM-001', value: '+2 300 USD' },
  { label: 'Investissement initial d’un point (CAPEX)', value: '45 000 USD' },
  { label: 'Recettes mensuelles du réseau', value: '142 800 USD' },
  { label: 'Budget d’investissement de référence', value: modules['Investissements'].metrics[0].value },
]

const formatDate = (iso: string, withTime = false) => new Date(iso).toLocaleString('fr-FR', withTime ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'long' })
const bccDate = new Date(`${BCC_REFERENCE.date}T12:00:00`).toLocaleDateString('fr-FR', { dateStyle: 'long' })
const parseRate = (value: string) => Number(value.replace(/[\s  ]/g, '').replace(',', '.'))

export default function SettingsPage({ fx, onChange, onNotify }: { fx: FxSettings; onChange: (fx: FxSettings) => void; onNotify: (message: string) => void }) {
  const [draft, setDraft] = useState(formatRate(fx.rate))
  const [amount, setAmount] = useState('100')
  const [history, setHistory] = useState<FxHistoryEntry[]>([])
  useEffect(() => { setDraft(formatRate(fx.rate)); setHistory(loadFxHistory()) }, [fx.rate])

  const parsed = parseRate(draft)
  const valid = Number.isFinite(parsed) && parsed >= RATE_MIN && parsed <= RATE_MAX
  const previewRate = valid ? parsed : fx.rate
  const isBcc = fx.rate === BCC_REFERENCE.rate
  const changed = valid && parsed !== fx.rate

  const apply = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!valid) return
    const rate = Math.round(parsed * 10000) / 10000
    onChange({ ...fx, rate, source: rate === BCC_REFERENCE.rate ? 'bcc' : 'manual', updatedAt: new Date().toISOString() })
    onNotify(`Taux appliqué : 1 USD = ${formatRate(rate)} CDF.`)
  }
  const reset = () => {
    onChange({ ...fx, rate: BCC_REFERENCE.rate, source: 'bcc', updatedAt: new Date().toISOString() })
    onNotify('Cours officiel de la Banque Centrale du Congo rétabli.')
  }
  const setCurrency = (currency: Currency) => { onChange({ ...fx, currency }); onNotify(`Montants affichés en ${currency}.`) }
  const usd = parseRate(amount)

  return <>
    <div className="page-heading">
      <div><div className="eyebrow"><span className="eyebrow-dot" /> RESSOURCES <span className="eyebrow-sep">/</span> PARAMÈTRES</div><h1>Paramètres</h1><p className="page-description">Taux de change USD/CDF et devise d’affichage des montants de la plateforme.</p></div>
    </div>
    <div className="demo-banner"><Sparkles size={15} /><span><strong>Réglage local</strong> — Le taux et la devise sont conservés dans ce navigateur et s’appliquent au tableau de bord, aux modules, à la simulation et aux rapports PDF/CSV.</span></div>

    <section className="settings-grid">
      <article className="panel settings-rate">
        <div className="panel-heading"><div><span className="panel-icon"><Landmark size={17} /></span><div><h2>Taux de change USD/CDF</h2><p>Nombre de francs congolais pour 1 dollar américain</p></div></div><span className={`settings-badge ${isBcc ? '' : 'is-manual'}`}>{isBcc ? 'Cours BCC' : 'Saisie manuelle'}</span></div>
        <div className="settings-current">
          <span>Taux appliqué</span>
          <strong>1 USD = {formatRate(fx.rate)} CDF</strong>
          <small>{isBcc ? `Cours officiel du ${bccDate}` : `Modifié le ${formatDate(fx.updatedAt, true)}`}</small>
        </div>
        <form className="settings-form" onSubmit={apply}>
          <label className="field-row"><span>Nouveau taux</span><span className="field-input"><input aria-label="Taux de change en CDF pour 1 USD" inputMode="decimal" value={draft} onChange={(e) => setDraft(e.target.value)} aria-invalid={!valid} /><small>CDF</small></span></label>
          {!valid && <p className="settings-error" role="alert">Saisissez un taux entre {formatRate(RATE_MIN)} et {formatRate(RATE_MAX)} CDF (par exemple {formatRate(BCC_REFERENCE.rate)}).</p>}
          {valid && changed && <p className="settings-hint">Écart avec le taux appliqué : {(parsed / fx.rate - 1 >= 0 ? '+' : '')}{((parsed / fx.rate - 1) * 100).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} %</p>}
          <div className="settings-actions">
            <Button type="submit" className="primary-button" disabled={!changed}><Check data-icon="inline-start" />Appliquer le taux</Button>
            <Button type="button" className="secondary-button" onClick={reset} disabled={isBcc}><RotateCcw data-icon="inline-start" />Rétablir le cours BCC</Button>
          </div>
        </form>
        <div className="settings-source">
          <p><strong>Référence : {BCC_REFERENCE.label}</strong><br />1 USD = {formatRate(BCC_REFERENCE.rate)} CDF au {bccDate}. La BCC publie chaque jour ses cours officiels ; la plateforme ne s’y connecte pas : reportez ici le cours du jour.</p>
          <a href={BCC_REFERENCE.url} {...external} className="doc-link">Consulter les cours sur bcc.cd <ExternalLink size={12} /></a>
        </div>
      </article>

      <div className="settings-side">
        <article className="panel">
          <div className="panel-heading"><div><span className="panel-icon"><Coins size={17} /></span><div><h2>Devise d’affichage</h2><p>Aussi modifiable depuis la barre supérieure</p></div></div></div>
          <div className="settings-currency" role="radiogroup" aria-label="Devise d’affichage">
            {(['USD', 'CDF'] as Currency[]).map((c) => <button key={c} role="radio" aria-checked={fx.currency === c} className={fx.currency === c ? 'selected' : ''} onClick={() => setCurrency(c)}>
              <strong>{c}</strong><span>{c === 'USD' ? 'Dollar américain — devise des données de référence' : `Franc congolais — converti à ${formatRate(fx.rate)} CDF/USD`}</span>
            </button>)}
          </div>
        </article>
        <article className="panel">
          <div className="panel-heading"><div><span className="panel-icon"><ArrowRightLeft size={17} /></span><div><h2>Convertisseur</h2><p>Avec le taux {changed ? 'saisi (non appliqué)' : 'appliqué'}</p></div></div></div>
          <div className="settings-converter">
            <label className="field-input"><input aria-label="Montant en USD" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} /><small>USD</small></label>
            <span aria-hidden>=</span>
            <output>{Number.isFinite(usd) ? `${(usd * previewRate).toLocaleString('fr-FR', { maximumFractionDigits: 0 })} CDF` : '—'}</output>
          </div>
        </article>
      </div>

      <article className="panel settings-preview">
        <div className="panel-heading"><div><span className="panel-icon"><Settings2 size={17} /></span><div><h2>Aperçu des montants</h2><p>Exemples tirés de la plateforme, au taux {changed ? 'saisi' : 'appliqué'}</p></div></div></div>
        <div className="table-scroll"><table><thead><tr><th>Montant</th><th>USD</th><th>CDF</th></tr></thead><tbody>
          {examples.map((e) => <tr key={e.label}><td>{e.label}</td><td>{e.value}</td><td><strong>{convertMoneyText(e.value, 'CDF', previewRate)}</strong></td></tr>)}
        </tbody></table></div>
      </article>

      <article className="panel settings-history">
        <div className="panel-heading"><div><span className="panel-icon"><History size={17} /></span><div><h2>Historique des taux</h2><p>Dix dernières modifications sur ce navigateur</p></div></div></div>
        {history.length === 0 ? <p className="settings-empty">Aucune modification : le cours officiel BCC du {bccDate} est appliqué.</p> : <div className="table-scroll"><table><thead><tr><th>Date</th><th>Taux</th><th>Origine</th></tr></thead><tbody>
          {history.map((h, i) => <tr key={`${h.at}-${i}`}><td>{formatDate(h.at, true)}</td><td><strong>{formatRate(h.rate)} CDF</strong></td><td>{h.source === 'bcc' ? 'Cours BCC' : 'Saisie manuelle'}</td></tr>)}
        </tbody></table></div>}
      </article>
    </section>
  </>
}

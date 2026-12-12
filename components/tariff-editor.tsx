'use client'

import { useState } from 'react'
import { Check, Lock, RotateCcw, Save, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { defaultTariffGrid, formatNumber, monthlyCharges, tariffOffers, valorisationRevenue, type TariffSetting } from '@/lib/report-data'
import { canEditTariffs, FEE_MAX, FEE_MIN, isDefaultGrid, RECOVERY_MAX, RECOVERY_MIN, validateTariff, type TariffState } from '@/lib/tariffs'
import { profiles, type Profile } from '@/lib/profiles'
import { withCurrency, type ReportContext } from '@/lib/reports'

const editors = profiles.filter((p) => canEditTariffs(p.id))
const roundTo = (value: number, step: number) => Math.round(value / step) * step
const revenueOf = (g: TariffSetting) => roundTo(g.fee * tariffOffers.find((o) => o.offer === g.offer)!.households * g.recovery / 100, 100)
const signed = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${formatNumber(Math.abs(v))} USD`

type Draft = { offer: string; fee: string; recovery: string }
const toDraft = (grid: TariffSetting[]): Draft[] => grid.map((g) => ({ offer: g.offer, fee: String(g.fee).replace('.', ','), recovery: String(g.recovery) }))
const parse = (value: string) => Number(value.replace(/\s/g, '').replace(',', '.'))

export default function TariffEditor({ ctx, profile, tariffs, onChange, onNotify }: { ctx: ReportContext; profile: Profile; tariffs: TariffState; onChange: (next: TariffState) => void; onNotify: (message: string) => void }) {
  const editable = canEditTariffs(profile.id)
  const [draft, setDraft] = useState<Draft[]>(() => toDraft(tariffs.grid))
  const grid: TariffSetting[] = draft.map((d) => ({ offer: d.offer, fee: parse(d.fee), recovery: parse(d.recovery) }))
  const invalid = grid.filter((g) => !validateTariff(g)).map((g) => g.offer)
  const dirty = grid.some((g, i) => g.fee !== tariffs.grid[i].fee || g.recovery !== tariffs.grid[i].recovery)
  const total = invalid.length ? null : grid.reduce((s, g) => s + revenueOf(g), 0)
  const current = tariffs.grid.reduce((s, g) => s + revenueOf(g), 0)
  const money = (usd: number, sign = false) => withCurrency(sign ? signed(usd) : `${formatNumber(usd)} USD`, ctx)
  const update = (index: number, field: 'fee' | 'recovery', value: string) => setDraft((rows) => rows.map((r, i) => (i === index ? { ...r, [field]: value } : r)))
  const save = () => {
    if (!editable || invalid.length || !dirty) return
    onChange({ grid, updatedAt: new Date().toISOString(), updatedBy: `${profile.name} (${profile.role})` })
    onNotify('Grille tarifaire enregistrée : indicateurs, tableau de bord et rapports mis à jour.')
  }
  const reset = () => {
    if (!editable) return
    setDraft(toDraft(defaultTariffGrid))
    onChange({ grid: defaultTariffGrid, updatedAt: null, updatedBy: null })
    onNotify('Grille tarifaire de référence rétablie.')
  }
  const updated = tariffs.updatedAt ? new Date(tariffs.updatedAt).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' }) : null

  return <article className="panel tariff-editor">
    <div className="panel-heading"><div><span className="panel-icon">{editable ? <ShieldCheck size={17} /> : <Lock size={17} />}</span><div><h2>Grille tarifaire de référence</h2><p>Forfaits mensuels en USD (devise de référence) · appliqués dans toutes les communes</p></div></div><span className={`tariff-badge ${isDefaultGrid(tariffs.grid) ? '' : 'modified'}`}>{isDefaultGrid(tariffs.grid) ? 'Grille par défaut' : 'Grille modifiée'}</span></div>
    {editable
      ? <p className="tariff-access ok"><ShieldCheck size={14} /> Vous pouvez modifier la grille en tant que {profile.role}. L’enregistrement met à jour toute la plateforme.</p>
      : <p className="tariff-access"><Lock size={14} /> Lecture seule. Modification réservée à : {editors.map((p) => `${p.role} (${p.name})`).join(' et ')}. Changez de profil depuis l’accueil pour modifier la grille.</p>}
    <div className="table-scroll"><table className="tariff-table">
      <thead><tr><th>Offre</th><th>Forfait / mois (USD)</th><th>Recouvrement (%)</th><th>Ménages abonnés</th><th>Recettes / mois</th></tr></thead>
      <tbody>{draft.map((d, i) => {
        const offer = tariffOffers[i]
        const bad = invalid.includes(d.offer)
        return <tr key={d.offer} className={bad ? 'invalid' : ''}>
          <td><strong>{d.offer}</strong><small>{offer.audience}</small></td>
          <td><input inputMode="decimal" aria-label={`Forfait ${d.offer}`} value={d.fee} disabled={!editable} onChange={(e) => update(i, 'fee', e.target.value)} /></td>
          <td><input inputMode="numeric" aria-label={`Recouvrement ${d.offer}`} value={d.recovery} disabled={!editable} onChange={(e) => update(i, 'recovery', e.target.value)} /></td>
          <td>{formatNumber(offer.households)}</td>
          <td>{bad ? '—' : money(revenueOf(grid[i]))}</td>
        </tr>
      })}</tbody>
    </table></div>
    {invalid.length > 0 && <p className="tariff-error">Valeurs invalides pour {invalid.join(', ')} : forfait entre {formatNumber(FEE_MIN, 1)} et {FEE_MAX} USD, recouvrement entre {RECOVERY_MIN} et {RECOVERY_MAX} %.</p>}
    {total !== null && <div className="tariff-impact">
      <div><span>Abonnements / mois</span><strong>{money(total)}</strong>{dirty && <em>{money(total - current, true)} vs grille actuelle</em>}</div>
      <div><span>Recettes du réseau / mois</span><strong>{money(total + valorisationRevenue)}</strong><em>dont valorisation {money(valorisationRevenue)}</em></div>
      <div><span>Excédent d’exploitation / mois</span><strong className={total + valorisationRevenue - monthlyCharges < 0 ? 'negative' : ''}>{money(total + valorisationRevenue - monthlyCharges, true)}</strong><em>charges {money(monthlyCharges)}</em></div>
    </div>}
    <div className="tariff-foot">
      <span>{updated ? <><Check size={13} /> Modifiée le {updated} par {tariffs.updatedBy}</> : 'Grille de référence de la démonstration (aucune modification enregistrée)'}</span>
      {editable && <div className="tariff-actions">
        <Button className="secondary-button" onClick={reset} disabled={isDefaultGrid(tariffs.grid) && !dirty}><RotateCcw data-icon="inline-start" />Grille par défaut</Button>
        {dirty && <Button className="secondary-button" onClick={() => setDraft(toDraft(tariffs.grid))}>Annuler</Button>}
        <Button className="primary-button" onClick={save} disabled={!dirty || invalid.length > 0}><Save data-icon="inline-start" />Enregistrer la grille</Button>
      </div>}
    </div>
    <p className="tariff-note">Le nombre de ménages par offre reste celui observé : l’effet d’un changement de prix sur l’adhésion n’est pas modélisé. Les simulations de point (Simulations & études) gardent leur propre forfait.</p>
  </article>
}

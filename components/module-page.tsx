'use client'

import { useMemo, useState, type FormEvent } from 'react'
import {
  ArrowDownRight, ArrowRight, ArrowUpRight, BarChart3, Download, Filter, MapPin,
  Plus, Search, Sparkles, type LucideIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'

type ModuleKey = 'Points de collecte' | 'Territoires & zones' | 'Scénarios' | 'Tarification' | 'Investissements' | 'Valorisation' | 'Répartition des recettes' | 'Rapports' | 'Référentiels'
type Metric = { label: string; value: string; note: string; trend?: 'up' | 'down' }
type ModuleData = {
  eyebrow: string
  title: string
  description: string
  icon: LucideIcon
  action: string
  metrics: Metric[]
  columns: string[]
  rows: string[][]
  insight: string
  categories: string[]
}

const modules: Record<ModuleKey, ModuleData> = {
  'Points de collecte': {
    eyebrow: 'OPÉRATIONS · RÉSEAU', title: 'Points de collecte', description: 'Suivez les sites opérationnels, leurs capacités et leur équilibre économique.', icon: MapPin, action: 'Ajouter un point',
    metrics: [{ label: 'Points renseignés', value: '34 / 400', note: '8,5 % du réseau cible', trend: 'up' }, { label: 'Opérationnels', value: '20', note: '59 % des sites suivis' }, { label: 'En développement', value: '12', note: '2 prêts à démarrer' }],
    columns: ['Identifiant', 'Commune', 'Capacité / mois', 'Résultat mensuel', 'Statut'],
    rows: [['GOM-001', 'Gombe · Centre-ville', '120 t', '+2 300 USD', 'Opérationnel'], ['GOM-004', 'Gombe · Socimat', '95 t', '+1 900 USD', 'Opérationnel'], ['LEM-008', 'Lemba · Livulu', '80 t', '+420 USD', 'Opérationnel'], ['GOM-012', 'Gombe · Gare', '100 t', 'En étude', 'À déployer'], ['LIM-003', 'Limete · Industriel', '150 t', 'En étude', 'À déployer']],
    insight: 'Les sites GOM-001 et GOM-004 affichent les excédents les plus élevés du réseau suivi.', categories: ['Tous les statuts', 'Opérationnel', 'À déployer'],
  },
  'Territoires & zones': {
    eyebrow: 'PILOTAGE · COUVERTURE', title: 'Territoires & zones', description: 'Comparez les communes et repérez les secteurs prioritaires pour le déploiement.', icon: MapPin, action: 'Créer une zone',
    metrics: [{ label: 'Communes ciblées', value: '24', note: 'Kinshasa' }, { label: 'Couverture estimée', value: '18,6 %', note: 'du périmètre étudié', trend: 'up' }, { label: 'Zones prioritaires', value: '7', note: 'potentiel élevé' }],
    columns: ['Territoire', 'Ménages estimés', 'Couverture', 'Potentiel mensuel', 'Priorité'],
    rows: [['Gombe', '42 300', '34 %', '12 000 USD', 'Élevée'], ['Lemba', '86 500', '14 %', '8 400 USD', 'Élevée'], ['Limete', '105 200', '19 %', '7 800 USD', 'Élevée'], ['Ngaliema', '128 000', '11 %', '6 200 USD', 'À étudier'], ['Bandalungwa', '58 600', '16 %', '4 100 USD', 'À étudier']],
    insight: 'Gombe combine la meilleure couverture actuelle et un potentiel intéressant pour densifier le réseau.', categories: ['Toutes les priorités', 'Élevée', 'À étudier'],
  },
  'Scénarios': {
    eyebrow: 'ANALYSE · HYPOTHÈSES', title: 'Scénarios', description: 'Comparez les hypothèses de croissance et leur effet sur l’équilibre du réseau.', icon: BarChart3, action: 'Créer un scénario',
    metrics: [{ label: 'Scénarios disponibles', value: '3', note: 'hypothèses de démonstration' }, { label: 'Résultat réaliste', value: '+24 400 USD', note: 'par mois', trend: 'up' }, { label: 'Seuil de couverture', value: '83 %', note: 'scénario réaliste' }],
    columns: ['Scénario', 'Adhésion', 'Recouvrement', 'Recettes / mois', 'Résultat / mois'],
    rows: [['Pessimiste', '40 %', '60 %', '2 600 USD', '−900 USD'], ['Réaliste', '60 %', '80 %', '3 800 USD', '+800 USD'], ['Optimiste', '80 %', '95 %', '6 500 USD', '+3 300 USD']],
    insight: 'Le scénario réaliste équilibre les recettes et les charges avec une adhésion estimée à 60 %.', categories: ['Tous les scénarios', 'Pessimiste', 'Réaliste', 'Optimiste'],
  },
  'Tarification': {
    eyebrow: 'ANALYSE · RECOUVREMENT', title: 'Tarification', description: 'Examinez les forfaits ménages et leur contribution à l’équilibre opérationnel.', icon: BarChart3, action: 'Simuler un tarif',
    metrics: [{ label: 'Forfait de référence', value: '5 USD', note: 'par ménage / mois' }, { label: 'Taux de recouvrement', value: '80 %', note: 'hypothèse réaliste' }, { label: 'Ménages abonnés', value: '28 560', note: 'estimation de démonstration' }],
    columns: ['Offre', 'Forfait mensuel', 'Ménages concernés', 'Recouvrement', 'Recettes estimées'],
    rows: [['Essentiel', '3 USD', '12 400', '86 %', '32 100 USD'], ['Standard', '5 USD', '13 800', '80 %', '55 200 USD'], ['Professionnel', '12 USD', '2 360', '92 %', '26 100 USD']],
    insight: 'Toute modification du forfait doit être rapprochée du taux de recouvrement et de la capacité de paiement locale.', categories: ['Toutes les offres', 'Essentiel', 'Standard', 'Professionnel'],
  },
  'Investissements': {
    eyebrow: 'FINANCES · CAPEX', title: 'Investissements', description: 'Planifiez les dépenses de lancement et suivez les besoins de financement du réseau.', icon: BarChart3, action: 'Ajouter un investissement',
    metrics: [{ label: 'Budget de référence', value: '1,42 M USD', note: 'enveloppe indicative' }, { label: 'Déploiement engagé', value: '34 points', note: '8,5 % de la cible' }, { label: 'Retour indicatif', value: '3,8 ans', note: 'selon scénario réaliste' }],
    columns: ['Poste', 'Unité', 'Coût indicatif', 'Quantité cible', 'Priorité'],
    rows: [['Bacs de collecte', 'Unité', '180 USD', '1 200', 'Haute'], ['Tricycle utilitaire', 'Véhicule', '4 800 USD', '120', 'Haute'], ['Centre de tri', 'Site', '95 000 USD', '6', 'Moyenne'], ['Sensibilisation', 'Commune', '12 000 USD', '24', 'Moyenne']],
    insight: 'Les coûts unitaires sont des hypothèses de travail à confirmer par devis et validation terrain.', categories: ['Toutes les priorités', 'Haute', 'Moyenne'],
  },
  'Valorisation': {
    eyebrow: 'OPÉRATIONS · FILIÈRES', title: 'Valorisation', description: 'Suivez les volumes valorisés et les recettes estimées par filière de traitement.', icon: BarChart3, action: 'Ajouter une filière',
    metrics: [{ label: 'Volume collecté', value: '3 480 t', note: 'par mois', trend: 'up' }, { label: 'Volume valorisable', value: '65 %', note: 'du flux estimé' }, { label: 'Recettes nettes', value: '18 600 USD', note: 'estimation mensuelle' }],
    columns: ['Filière', 'Part du flux', 'Volume estimé / mois', 'Recette nette', 'Débouché'],
    rows: [['Organiques · compost', '40 %', '1 392 t', '7 200 USD', 'Agriculture urbaine'], ['Plastiques PET', '15 %', '522 t', '6 400 USD', 'Recyclage local'], ['Bio-makala', '10 %', '348 t', '5 000 USD', 'Combustible alternatif'], ['Résiduels', '35 %', '1 218 t', '—', 'Élimination contrôlée']],
    insight: 'Sécuriser les débouchés PET et bio-makala est essentiel avant d’intégrer ces recettes dans un budget.', categories: ['Toutes les filières', 'Organiques', 'Plastiques PET', 'Bio-makala', 'Résiduels'],
  },
  'Répartition des recettes': {
    eyebrow: 'FINANCES · AFFECTATION', title: 'Répartition des recettes', description: 'Visualisez les flux entre collecte, valorisation et charges de fonctionnement.', icon: BarChart3, action: 'Modifier la répartition',
    metrics: [{ label: 'Recettes mensuelles', value: '142 800 USD', note: 'estimation réseau' }, { label: 'Charges mensuelles', value: '118 400 USD', note: 'exploitation' }, { label: 'Excédent estimé', value: '24 400 USD', note: 'marge opérationnelle 17,1 %', trend: 'up' }],
    columns: ['Destination', 'Part des recettes', 'Montant estimé', 'Rythme', 'Statut'],
    rows: [['Collecte & logistique', '54 %', '77 112 USD', 'Mensuel', 'Planifié'], ['Traitement & valorisation', '18 %', '25 704 USD', 'Mensuel', 'Planifié'], ['Administration', '11 %', '15 708 USD', 'Mensuel', 'Planifié'], ['Réserve de renouvellement', '10 %', '14 280 USD', 'Mensuel', 'Proposé'], ['Excédent disponible', '7 %', '9 996 USD', 'Mensuel', 'Estimé']],
    insight: 'La réserve de renouvellement aide à anticiper l’entretien des véhicules et le remplacement des équipements.', categories: ['Toutes les affectations', 'Planifié', 'Proposé', 'Estimé'],
  },
  'Rapports': {
    eyebrow: 'RESSOURCES · EXPORTS', title: 'Rapports', description: 'Consultez les synthèses de pilotage et exportez les indicateurs de démonstration.', icon: Download, action: 'Générer un rapport',
    metrics: [{ label: 'Rapports disponibles', value: '4', note: 'période de démonstration' }, { label: 'Dernière période', value: 'Jan. — Juin', note: '2026' }, { label: 'Formats', value: 'CSV', note: 'export local, sans serveur' }],
    columns: ['Rapport', 'Période', 'Contenu', 'Mis à jour', 'Disponibilité'],
    rows: [['Synthèse exécutive', 'Jan. — Juin 2026', 'Indicateurs réseau', '30 juin 2026', 'Disponible'], ['Performance des points', 'Juin 2026', 'Recettes et charges', '30 juin 2026', 'Disponible'], ['Couverture territoriale', 'S1 2026', 'Zones et ménages', '28 juin 2026', 'Disponible'], ['Valorisation matière', 'Juin 2026', 'Volumes par filière', '28 juin 2026', 'Disponible']],
    insight: 'Les rapports utilisent exclusivement les valeurs fictives affichées dans ce prototype.', categories: ['Tous les rapports', 'Disponible'],
  },
  'Référentiels': {
    eyebrow: 'RESSOURCES · DONNÉES DE BASE', title: 'Référentiels', description: 'Explorez les unités, catégories et hypothèses partagées par les modules.', icon: BarChart3, action: 'Ajouter une entrée',
    metrics: [{ label: 'Catégories', value: '8', note: 'référentiels de démonstration' }, { label: 'Communes', value: '24', note: 'périmètre de travail' }, { label: 'Devise active', value: 'USD', note: 'modifiable depuis la barre supérieure' }],
    columns: ['Référentiel', 'Valeur', 'Unité', 'Source', 'État'],
    rows: [['Devise de référence', 'USD', 'Monétaire', 'Paramètre projet', 'Actif'], ['Période de projection', '12', 'Mois', 'Hypothèse projet', 'Actif'], ['Forfait ménages', '5', 'USD / mois', 'Simulation réaliste', 'À valider'], ['Taux de recouvrement', '80', '%', 'Simulation réaliste', 'À valider'], ['Filières de valorisation', '4', 'Catégories', 'Analyse REGEDEK', 'Actif']],
    insight: 'Les paramètres marqués « À valider » sont des hypothèses et ne constituent pas des tarifs officiels.', categories: ['Toutes les entrées', 'Actif', 'À valider'],
  },
}

export default function ModulePage({ page, currency }: { page: string; currency: string }) {
  const module = modules[page as ModuleKey]
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [notice, setNotice] = useState('')
  const [rows, setRows] = useState(module.rows)
  const [formOpen, setFormOpen] = useState(false)
  const [newEntryName, setNewEntryName] = useState('')
  const filteredRows = useMemo(() => rows.filter((row) => {
    const matchesQuery = row.join(' ').toLocaleLowerCase('fr').includes(query.toLocaleLowerCase('fr'))
    const matchesCategory = !category || category.startsWith('Tous') || category.startsWith('Toutes') || row.some((cell) => cell.toLocaleLowerCase('fr').includes(category.toLocaleLowerCase('fr')))
    return matchesQuery && matchesCategory
  }), [module, query, category, rows])
  const exportRows = () => {
    const content = [module.columns, ...filteredRows].map((row) => row.join(';')).join('\n')
    const href = URL.createObjectURL(new Blob([`\uFEFF${content}`], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a'); link.href = href; link.download = `regedek-${page.toLocaleLowerCase('fr').replaceAll(' ', '-')}.csv`; link.click(); URL.revokeObjectURL(href)
    setNotice('Export CSV téléchargé.')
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
      <div className="heading-actions"><Button className="secondary-button" onClick={exportRows}><Download data-icon="inline-start" />Exporter</Button><Button className="primary-button" onClick={() => { setFormOpen(true); setNotice('') }}><Plus data-icon="inline-start" />{module.action}</Button></div>
    </div>
    <div className="demo-banner"><Sparkles size={15} /><span><strong>Mode démonstration</strong> — Les données sont fictives et restent dans cette session. Aucun enregistrement distant.</span></div>
    <section className="metric-grid module-metrics" aria-label={`Indicateurs ${module.title}`}>
      {module.metrics.map((metric) => <article className="metric-card" key={metric.label}><span className="module-metric-icon"><Icon size={17} /></span><p className="metric-label">{metric.label}</p><strong className="metric-value">{metric.value.replace(/USD/g, currency)}</strong><span className={`metric-change ${metric.trend === 'down' ? 'metric-down' : ''}`}>{metric.trend === 'down' ? <ArrowDownRight size={13} /> : metric.trend === 'up' ? <ArrowUpRight size={13} /> : <span className="metric-neutral-dot" />}{metric.note}</span></article>)}
    </section>
    <section className="module-overview">
      <article className="panel module-table-panel">
        <div className="panel-heading module-panel-heading"><div><span className="panel-icon"><Icon size={17} /></span><div><h2>{module.title} — vue détaillée</h2><p>{filteredRows.length} entrées affichées · données indicatives</p></div></div><span className="module-record-count">{filteredRows.length} lignes</span></div>
        <div className="module-toolbar"><label className="module-search"><Search size={15} /><span className="sr-only">Rechercher dans {module.title}</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher dans les entrées…" /></label><label className="module-filter"><Filter size={14} /><span className="sr-only">Filtrer par catégorie</span><select value={category} onChange={(event) => setCategory(event.target.value)}>{module.categories.map((option) => <option key={option} value={option.startsWith('Tous') || option.startsWith('Toutes') ? '' : option}>{option}</option>)}</select></label></div>
        <div className="table-scroll module-table-scroll"><table className="module-table"><thead><tr>{module.columns.map((column) => <th key={column}>{column}</th>)}</tr></thead><tbody>{filteredRows.map((row, index) => <tr key={`${row[0]}-${index}`}>{row.map((cell, cellIndex) => <td key={`${cell}-${cellIndex}`} className={cell.startsWith('+') ? 'positive' : cell.startsWith('−') ? 'module-negative' : ''}>{cellIndex === 0 ? <strong>{cell}</strong> : cell}</td>)}</tr>)}{filteredRows.length === 0 && <tr><td className="module-empty-cell" colSpan={module.columns.length}>Aucune entrée ne correspond à votre recherche.</td></tr>}</tbody></table></div>
        <div className="module-table-footer"><span>Valeurs fictives · à confirmer avec les équipes REGEDEK</span><button className="table-link" onClick={exportRows}>Télécharger les lignes <ArrowRight size={13} /></button></div>
      </article>
      <aside className="panel module-insight"><span className="module-insight-icon"><Sparkles size={17} /></span><p className="module-insight-label">POINT DE VIGILANCE</p><h2>À retenir</h2><p>{module.insight}</p><div className="module-insight-foot"><span><span className="status-dot" /> Analyse indicative</span><button onClick={() => setNotice('Les valeurs de cette analyse proviennent des données de démonstration.')}>Détails <ArrowRight size={13} /></button></div></aside>
    </section>
    {formOpen && <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setFormOpen(false) }}><section className="study-dialog" role="dialog" aria-modal="true" aria-labelledby="module-dialog-title"><div className="dialog-top"><span className="dialog-icon"><Plus size={20} /></span><button className="icon-button" onClick={() => setFormOpen(false)} aria-label="Fermer"><span aria-hidden="true">×</span></button></div><p className="eyebrow">DÉMONSTRATION LOCALE</p><h2 id="module-dialog-title">{module.action}</h2><p className="dialog-copy">Ajoutez une entrée temporaire à cette vue. Les valeurs restent dans la session et ne sont pas enregistrées sur un serveur.</p><form onSubmit={createItem}><label className="dialog-field">Nom de l’entrée<input autoFocus required maxLength={80} value={newEntryName} onChange={(event) => setNewEntryName(event.target.value)} placeholder="Saisir un nom" /></label><div className="dialog-note"><Sparkles size={15} />Les autres colonnes restent à renseigner.</div><div className="dialog-actions"><Button type="button" className="secondary-button" onClick={() => setFormOpen(false)}>Annuler</Button><Button type="submit" className="primary-button"><Plus data-icon="inline-start" />Ajouter</Button></div></form></section></div>}
    {notice && <div className="toast-message" role="status"><span className="status-dot" />{notice}<button aria-label="Fermer le message" onClick={() => setNotice('')}>×</button></div>}
    <div className="page-bottom"><span>© 2026 REGEDEK · SmartWaste</span><span>Démonstration — {filteredRows.length} entrées visibles</span><button onClick={exportRows}><Download size={13} /> Exporter</button></div>
  </>
}

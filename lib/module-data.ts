import { BarChart3, Download, MapPin, type LucideIcon } from 'lucide-react'

import { defaultStudy, referenceStudy, studySite } from '@/lib/study'
import {
  availableSurplus, averageRecovery, capexBudget, capexItems, chargeItems, collectedTonnes, formatNumber, monthlyCharges,
  monthlyIncome, monthlySurplus, network, operatingMargin, renewalReserve, streams, subscribedHouseholds, subscriptionRevenue,
  communeSubscriptions, tariffOffers, tariffs, territories, valorisableShare, valorisationRevenue,
} from '@/lib/report-data'

// Données de démonstration des pages modules (valeurs fictives).
// Les chiffres partagés (scénarios, budget, état du réseau) sont calculés à partir d'une source unique.
const signedUsd = (value: number) => `${value > 0 ? '+' : value < 0 ? '−' : ''}${formatNumber(Math.abs(value))} USD`
const realistic = referenceStudy.scenarioSummaries.find((s) => s.name === 'Réaliste')!
const usd = (value: number) => `${formatNumber(value)} USD`
const pct = (value: number, digits = 1) => `${formatNumber(value, digits)} %`
const point = referenceStudy.balance // résultat mensuel d'un point type (scénario réaliste)
const studiedHouseholds = territories.reduce((t, c) => t + c.households, 0)
const newPoints = territories.reduce((t, c) => t + c.newPoints, 0)
export type ModuleKey = 'Points de collecte' | 'Territoires & zones' | 'Scénarios' | 'Tarification' | 'Investissements' | 'Valorisation' | 'Répartition des recettes' | 'Rapports' | 'Référentiels'
export type Metric = { label: string; value: string; note: string; trend?: 'up' | 'down' }
export type ModuleData = {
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
  /** Périmètre et unité des chiffres, affichés sous la description. */
  scope?: string[]
  /** Tableau complémentaire (ex. vue par commune). */
  secondary?: { title: string; subtitle: string; columns: string[]; rows: string[][]; totals?: string[] }
}

// Construit à la demande : refreshModules() recalcule les pages après un changement de la grille tarifaire.
const buildModules = (): Record<ModuleKey, ModuleData> => ({
  'Points de collecte': {
    eyebrow: 'OPÉRATIONS · RÉSEAU', title: 'Points de collecte', description: 'Suivez les sites opérationnels, leurs capacités et leur équilibre économique.', icon: MapPin, action: 'Ajouter un point',
    metrics: [{ label: 'Points renseignés', value: `${network.total} / ${network.target}`, note: `${pct(network.total / network.target * 100)} du réseau cible`, trend: 'up' }, { label: 'Opérationnels', value: `${network.operational}`, note: `${pct(network.operational / network.total * 100, 0)} des sites suivis` }, { label: 'En développement', value: `${network.development}`, note: `${network.readyToStart} prêts à démarrer` }],
    columns: ['Identifiant', 'Commune', 'Capacité / mois', 'Résultat mensuel', 'Statut'],
    rows: [['GOM-001', 'Gombe · Centre-ville', '220 t', '+2 300 USD', 'Opérationnel'], ['GOM-004', 'Gombe · Socimat', '190 t', '+1 900 USD', 'Opérationnel'], ['LEM-008', 'Lemba · Livulu', '140 t', '+420 USD', 'Opérationnel'], ['GOM-012', 'Gombe · Gare centrale', '160 t', 'En étude', 'À déployer'], ['LIM-003', 'Limete · Industriel', '200 t', 'En étude', 'À déployer']],
    insight: 'Les sites GOM-001 et GOM-004 affichent les excédents les plus élevés du réseau suivi.', categories: ['Tous les statuts', 'Opérationnel', 'À déployer'],
  },
  'Territoires & zones': {
    eyebrow: 'PILOTAGE · COUVERTURE', title: 'Territoires & zones', description: 'Comparez les communes desservies et repérez les secteurs prioritaires pour le déploiement.', icon: MapPin, action: 'Créer une zone',
    metrics: [{ label: 'Communes ciblées', value: '24', note: `Kinshasa · ${territories.length} déjà desservies` }, { label: 'Couverture estimée', value: pct(subscribedHouseholds / studiedHouseholds * 100), note: `ménages abonnés des ${territories.length} communes desservies`, trend: 'up' }, { label: 'Points à créer', value: `${newPoints}`, note: `+${usd(newPoints * point)} / mois en scénario réaliste` }],
    columns: ['Territoire', 'Ménages estimés', 'Points actifs', 'Couverture', 'Points à créer', 'Excédent potentiel / mois', 'Priorité'],
    // Couverture = ménages abonnés ÷ ménages ; excédent potentiel = points à créer × résultat d'un point type (simulation, scénario réaliste).
    rows: territories.map((t) => [t.name, formatNumber(t.households), `${t.activePoints}`, pct(t.subscribers / t.households * 100), `${t.newPoints}`, `+${usd(t.newPoints * point)}`, t.priority]),
    insight: `Gombe a la meilleure couverture (${pct(territories[0].subscribers / territories[0].households * 100)}) ; ses ${territories[0].newPoints} points à créer représentent +${usd(territories[0].newPoints * point)} d’excédent mensuel. Lemba et Limete ont plus de ménages mais une couverture plus faible.`, categories: ['Toutes les priorités', 'Élevée', 'À étudier'],
  },
  'Scénarios': {
    eyebrow: 'ANALYSE · HYPOTHÈSES', title: 'Scénarios', description: 'Comparez les hypothèses de croissance et leur effet sur l’équilibre d’un point de collecte type.', icon: BarChart3, action: 'Créer un scénario',
    metrics: [{ label: 'Scénarios disponibles', value: '3', note: `point type ${studySite.id}` }, { label: 'Résultat réaliste', value: signedUsd(realistic.balance), note: 'par mois et par point', trend: 'up' }, { label: 'Seuil de rentabilité', value: `${formatNumber(referenceStudy.breakEven)} abonnés`, note: `scénario réaliste · ${formatNumber(referenceStudy.coverage, 1)} % de couverture` }],
    columns: ['Scénario', 'Adhésion', 'Recouvrement', 'Recettes / mois', 'Résultat / mois'],
    // Calculé avec le moteur de la simulation (hypothèses par défaut) : les deux pages affichent les mêmes chiffres.
    rows: referenceStudy.scenarioSummaries.map((s) => [s.name, `${s.adoption} %`, `${s.recovery} %`, `${formatNumber(s.revenue)} USD`, signedUsd(s.balance)]),
    insight: `Pour un point type (${formatNumber(defaultStudy.households)} ménages, forfait de ${defaultStudy.fee} USD), le scénario réaliste dégage ${signedUsd(realistic.balance)} par mois ; le scénario pessimiste est déficitaire.`, categories: ['Tous les scénarios', 'Pessimiste', 'Réaliste', 'Optimiste'],
  },
  'Tarification': {
    eyebrow: 'ANALYSE · RECOUVREMENT', title: 'Tarification', description: 'Grille tarifaire unique de la REGEDEK : forfaits mensuels par ménage, identiques dans toutes les communes desservies, et leur contribution aux recettes du réseau.', icon: BarChart3, action: 'Simuler un tarif',
    scope: ['Montants mensuels', `Réseau actuel · ${territories.length} communes desservies`, 'Même grille dans toutes les communes'],
    metrics: [{ label: 'Forfait de référence', value: `${formatNumber(tariffs.find((t) => t.offer === 'Standard')!.fee, 2)} USD`, note: 'offre Standard, par ménage et par mois' }, { label: 'Recouvrement moyen', value: pct(averageRecovery), note: 'pondéré par le nombre de ménages de chaque offre' }, { label: 'Abonnements encaissés', value: usd(subscriptionRevenue), note: `par mois · ${formatNumber(subscribedHouseholds)} ménages abonnés` }],
    columns: ['Offre', 'Public', 'Forfait / mois', 'Ménages abonnés', 'Recouvrement', 'Recettes estimées / mois'],
    rows: tariffs.map((t) => [t.offer, tariffOffers.find((o) => o.offer === t.offer)!.audience, `${formatNumber(t.fee, 2)} USD`, formatNumber(t.households), pct(t.recovery, 0), usd(t.revenue)]),
    secondary: {
      title: 'Abonnements par commune',
      subtitle: 'Même grille partout : les recettes de chaque commune suivent son nombre d’abonnés',
      columns: ['Commune', 'Ménages', 'Ménages abonnés', 'Couverture', 'Part des abonnés', 'Recettes d’abonnements / mois'],
      rows: communeSubscriptions.map((c) => [c.name, formatNumber(c.households), formatNumber(c.subscribers), pct(c.coverage), pct(c.share), usd(c.revenue)]),
      totals: [`Total · ${territories.length} communes`, formatNumber(studiedHouseholds), formatNumber(subscribedHouseholds), pct(subscribedHouseholds / studiedHouseholds * 100), '100 %', usd(subscriptionRevenue)],
    },
    insight: `Abonnements (${usd(subscriptionRevenue)}) + valorisation (${usd(valorisationRevenue)}) = recettes mensuelles du réseau (${usd(monthlyIncome)}). Les ${24 - territories.length} autres communes de Kinshasa ne sont pas encore desservies. Toute modification du forfait doit être rapprochée du taux de recouvrement et de la capacité de paiement locale.`, categories: ['Toutes les offres', 'Essentiel', 'Standard', 'Professionnel'],
  },
  'Investissements': {
    eyebrow: 'FINANCES · CAPEX', title: 'Investissements', description: 'Planifiez les dépenses de lancement et suivez les besoins de financement du réseau.', icon: BarChart3, action: 'Ajouter un investissement',
    metrics: [{ label: 'Budget de référence', value: `${formatNumber(capexBudget / 1e6, 2)} M USD`, note: 'somme des postes ci-dessous' }, { label: 'Déploiement engagé', value: `${network.total} points`, note: `${formatNumber(network.total / network.target * 100, 1)} % de la cible` }, { label: 'Retour indicatif', value: monthlySurplus > 0 ? `${formatNumber(capexBudget / (monthlySurplus * 12), 1)} ans` : 'Non atteint', note: 'budget ÷ excédent annuel du réseau' }],
    columns: ['Poste', 'Unité', 'Coût indicatif', 'Quantité cible', 'Priorité'],
    rows: capexItems.map((c) => [c.item, c.unit, usd(c.cost), formatNumber(c.quantity), c.priority]),
    insight: 'Les coûts unitaires sont des hypothèses de travail à confirmer par devis et validation terrain.', categories: ['Toutes les priorités', 'Haute', 'Moyenne'],
  },
  'Valorisation': {
    eyebrow: 'OPÉRATIONS · FILIÈRES', title: 'Valorisation', description: 'Suivez les volumes valorisés et les recettes estimées par filière de traitement.', icon: BarChart3, action: 'Ajouter une filière',
    metrics: [{ label: 'Volume collecté', value: `${formatNumber(collectedTonnes)} t`, note: 'par mois', trend: 'up' }, { label: 'Volume valorisable', value: `${valorisableShare} %`, note: 'du flux estimé' }, { label: 'Recettes nettes', value: usd(valorisationRevenue), note: 'estimation mensuelle' }],
    columns: ['Filière', 'Part du flux', 'Volume estimé / mois', 'Recette nette', 'Débouché'],
    rows: streams.map((f) => [f.table, `${f.share} %`, `${formatNumber(collectedTonnes * f.share / 100)} t`, f.revenue ? usd(f.revenue) : '—', f.outlet]),
    insight: 'Sécuriser les débouchés PET et bio-makala est essentiel avant d’intégrer ces recettes dans un budget.', categories: ['Toutes les filières', 'Organiques', 'Plastiques PET', 'Bio-makala', 'Résiduels'],
  },
  'Répartition des recettes': {
    eyebrow: 'FINANCES · AFFECTATION', title: 'Répartition des recettes', description: 'Visualisez les flux entre collecte, valorisation et charges de fonctionnement.', icon: BarChart3, action: 'Modifier la répartition',
    metrics: [{ label: 'Recettes mensuelles', value: usd(monthlyIncome), note: 'estimation réseau' }, { label: 'Charges mensuelles', value: usd(monthlyCharges), note: 'exploitation' }, { label: 'Excédent estimé', value: signedUsd(monthlySurplus), note: `marge opérationnelle ${pct(operatingMargin)}`, trend: 'up' }],
    columns: ['Destination', 'Part des recettes', 'Montant estimé', 'Rythme', 'Statut'],
    // Charges (collecte, traitement, administration) + réserve + excédent disponible = 100 % des recettes.
    rows: [
      ...chargeItems.map((c) => [c.label, pct(c.amount / monthlyIncome * 100), usd(c.amount), 'Mensuel', 'Planifié']),
      ['Réserve de renouvellement', pct(renewalReserve / monthlyIncome * 100), usd(renewalReserve), 'Mensuel', 'Proposé'],
      ['Excédent disponible', pct(availableSurplus / monthlyIncome * 100), signedUsd(availableSurplus), 'Mensuel', 'Estimé'],
    ],
    insight: `Les trois premiers postes forment les charges (${usd(monthlyCharges)}) ; l’excédent (${usd(monthlySurplus)}) alimente la réserve de renouvellement puis l’excédent disponible. La réserve aide à anticiper l’entretien des véhicules et le remplacement des équipements.`, categories: ['Toutes les affectations', 'Planifié', 'Proposé', 'Estimé'],
  },
  'Rapports': {
    eyebrow: 'RESSOURCES · EXPORTS', title: 'Rapports', description: 'Consultez les synthèses de pilotage et exportez les indicateurs de démonstration.', icon: Download, action: 'Générer un rapport',
    metrics: [{ label: 'Rapports disponibles', value: '8', note: 'période de démonstration' }, { label: 'Dernière période', value: 'Jan. — Juin', note: '2026' }, { label: 'Formats', value: 'PDF · CSV', note: 'export local, sans serveur' }],
    columns: ['Rapport', 'Période', 'Contenu', 'Mis à jour', 'Disponibilité'],
    rows: [['Synthèse exécutive', 'Jan. — Juin 2026', 'Indicateurs réseau', '30 juin 2026', 'Disponible'], ['Performance des points', 'Juin 2026', 'Recettes et charges', '30 juin 2026', 'Disponible'], ['Couverture territoriale', 'S1 2026', 'Zones et ménages', '28 juin 2026', 'Disponible'], ['Valorisation matière', 'Juin 2026', 'Volumes par filière', '28 juin 2026', 'Disponible']],
    insight: 'Les rapports utilisent exclusivement les valeurs fictives affichées dans ce prototype.', categories: ['Tous les rapports', 'Disponible'],
  },
  'Référentiels': {
    eyebrow: 'RESSOURCES · DONNÉES DE BASE', title: 'Référentiels', description: 'Explorez les unités, catégories et hypothèses partagées par les modules.', icon: BarChart3, action: 'Ajouter une entrée',
    metrics: [{ label: 'Référentiels', value: '6', note: 'dont le taux USD/CDF' }, { label: 'Communes', value: '24', note: 'périmètre de travail' }, { label: 'Devise active', value: 'USD', note: 'taux USD/CDF réglable dans Paramètres' }],
    columns: ['Référentiel', 'Valeur', 'Unité', 'Source', 'État'],
    rows: [['Devise de référence', 'USD', 'Monétaire', 'Paramètre projet', 'Actif'], ['Période de projection', '12', 'Mois', 'Hypothèse projet', 'Actif'], ['Forfait ménages', `${defaultStudy.fee}`, 'USD / mois', 'Simulation réaliste', 'À valider'], ['Taux de recouvrement', `${defaultStudy.recovery}`, '%', 'Simulation réaliste', 'À valider'], ['Filières de valorisation', `${streams.length}`, 'Catégories', 'Analyse REGEDEK', 'Actif']],
    insight: 'Les paramètres marqués « À valider » sont des hypothèses et ne constituent pas des tarifs officiels.', categories: ['Toutes les entrées', 'Actif', 'À valider'],
  },
})

export let modules = buildModules()
export function refreshModules() { modules = buildModules() }

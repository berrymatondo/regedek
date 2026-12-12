import { BarChart3, Download, MapPin, type LucideIcon } from 'lucide-react'

// Données de démonstration des pages modules (valeurs fictives).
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
}

export const modules: Record<ModuleKey, ModuleData> = {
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
    metrics: [{ label: 'Catégories', value: '8', note: 'référentiels de démonstration' }, { label: 'Communes', value: '24', note: 'périmètre de travail' }, { label: 'Devise active', value: 'USD', note: 'taux USD/CDF réglable dans Paramètres' }],
    columns: ['Référentiel', 'Valeur', 'Unité', 'Source', 'État'],
    rows: [['Devise de référence', 'USD', 'Monétaire', 'Paramètre projet', 'Actif'], ['Période de projection', '12', 'Mois', 'Hypothèse projet', 'Actif'], ['Forfait ménages', '5', 'USD / mois', 'Simulation réaliste', 'À valider'], ['Taux de recouvrement', '80', '%', 'Simulation réaliste', 'À valider'], ['Filières de valorisation', '4', 'Catégories', 'Analyse REGEDEK', 'Actif']],
    insight: 'Les paramètres marqués « À valider » sont des hypothèses et ne constituent pas des tarifs officiels.', categories: ['Toutes les entrées', 'Actif', 'À valider'],
  },
}

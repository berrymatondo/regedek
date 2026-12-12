'use client'

import Link from 'next/link'
import { profiles } from '@/lib/profiles'
import { external, REGEDEK_SITE } from '@/lib/regedek'
import {
  ArrowRight, House, BookOpen, Calculator, ChartNoAxesCombined, CircleHelp, Compass, FileBarChart,
  Layers3, Lightbulb, Map, MapPin, MousePointerClick, Recycle, Route, SlidersHorizontal,
  Sparkles, TrendingUp, TriangleAlert, Wallet, Settings2, type LucideIcon,
} from 'lucide-react'

type JourneyStep = {
  step: string
  title: string
  goal: string
  pages: string[]
  actions: string[]
}

type PageDoc = {
  id: string
  page: string
  section: string
  icon: LucideIcon
  purpose: string
  audience: string
  zones: { name: string; detail: string }[]
  actions: { label: string; result: string }[]
  data?: string[]
  next: string[]
  tip: string
}

type Transition = { from: string; trigger: string; to: string }

const journey: JourneyStep[] = [
  {
    step: '0', title: 'Choisir son profil', goal: 'Entrer dans la plateforme par l’espace qui correspond à sa mission.',
    pages: [], actions: ['Ouvrir la page d’accueil (/)', 'Cliquer sur une carte de la section « Entrez avec un profil »', 'La plateforme s’ouvre sur l’espace de départ du profil'],
  },
  {
    step: '1', title: 'Prendre connaissance de la situation', goal: 'Comprendre en un coup d’œil la performance du réseau de collecte.',
    pages: ['Tableau de bord'], actions: ['Lire les 6 indicateurs clés', 'Choisir la devise (USD / CDF) dans la barre supérieure', 'Basculer le graphique financier entre Mensuel et Cumulé'],
  },
  {
    step: '2', title: 'Explorer le réseau et le territoire', goal: 'Identifier les points performants et les communes à fort potentiel.',
    pages: ['Points de collecte', 'Territoires & zones'], actions: ['Rechercher un point ou une commune', 'Filtrer par statut ou par priorité', 'Exporter la liste filtrée en CSV'],
  },
  {
    step: '3', title: 'Lancer une étude de rentabilité', goal: 'Simuler l’équilibre économique d’un point de collecte.',
    pages: ['Tableau de bord', 'Simulations & études'], actions: ['Cliquer sur « Nouvelle étude » puis « Créer l’étude »', 'Ou cliquer sur « Lancer une simulation » dans l’encadré À retenir'],
  },
  {
    step: '4', title: 'Ajuster les hypothèses et comparer', goal: 'Tester la sensibilité du résultat aux paramètres clés.',
    pages: ['Simulations & études'], actions: ['Choisir un scénario (Pessimiste, Réaliste, Optimiste)', 'Modifier ménages, adhésion, forfait, recouvrement, OPEX, CAPEX', 'Lire les résultats en direct et la recommandation', 'Enregistrer l’étude'],
  },
  {
    step: '5', title: 'Approfondir le modèle économique', goal: 'Valider les hypothèses de tarif, de croissance et d’investissement.',
    pages: ['Scénarios', 'Tarification', 'Investissements'], actions: ['Comparer les trois hypothèses de croissance', 'Examiner les forfaits ménages', 'Passer en revue les postes de CAPEX'],
  },
  {
    step: '6', title: 'Piloter les flux opérationnels', goal: 'Suivre la valorisation des déchets et l’affectation des recettes.',
    pages: ['Valorisation', 'Répartition des recettes'], actions: ['Contrôler les volumes par filière', 'Vérifier la part de chaque destination des recettes'],
  },
  {
    step: '7', title: 'Restituer et partager', goal: 'Produire les synthèses et vérifier les données de référence.',
    pages: ['Rapports', 'Référentiels'], actions: ['Télécharger les rapports en CSV', 'Contrôler les paramètres « À valider »'],
  },
]

const transitions: Transition[] = [
  { from: 'Page d’accueil', trigger: 'Clic sur une carte de profil', to: 'Espace de départ du profil' },
  { from: 'Page d’accueil', trigger: '« Commencer » (bas de page)', to: 'Simulations & études (profil analyste)' },
  { from: 'Barre supérieure', trigger: 'Menu du profil → « Changer de profil »', to: 'Page d’accueil, section Profils' },
  { from: 'Barre latérale', trigger: 'Clic sur une entrée du menu', to: 'Page correspondante' },
  { from: 'Barre supérieure', trigger: 'Bouton Aide (?)', to: 'Documentation' },
  { from: 'Barre supérieure', trigger: 'Pastille du taux « 1 USD = … CDF »', to: 'Paramètres' },
  { from: 'Tableau de bord', trigger: '« Nouvelle étude » → « Créer l’étude »', to: 'Simulations & études' },
  { from: 'Tableau de bord', trigger: '« Lancer une simulation » (encadré À retenir)', to: 'Fenêtre « Démarrer une étude »' },
  { from: 'Tableau de bord', trigger: '« Explorer », « Voir l’analyse », « Consulter tous les points »', to: 'Simulations & études' },
  { from: 'Simulations & études', trigger: 'Lien « ← Tableau de bord »', to: 'Tableau de bord' },
  { from: 'Pages modules', trigger: 'Bouton d’action principal (ex. « Ajouter un point »)', to: 'Fenêtre d’ajout d’une entrée' },
  { from: 'Pages modules', trigger: '« Exporter » / « Télécharger les lignes »', to: 'Fichier CSV téléchargé' },
]

const moduleCommon = [
  { label: 'CSV', result: 'Télécharge un fichier CSV (séparateur « ; », UTF-8) avec un en-tête descriptif et uniquement les lignes actuellement filtrées.' },
  { label: 'PDF / Rapport PDF des lignes', result: 'Génère un rapport PDF de la page : indicateurs, graphique, tableau des lignes filtrées et point de vigilance.' },
  { label: 'Action principale (bouton vert)', result: 'Ouvre une fenêtre demandant un nom. L’entrée est ajoutée en tête du tableau, les autres colonnes affichent « À renseigner ».' },
  { label: 'Recherche', result: 'Filtre les lignes contenant le texte saisi, dans n’importe quelle colonne (insensible à la casse).' },
  { label: 'Filtre par catégorie', result: 'Restreint le tableau aux lignes contenant la catégorie choisie (statut, priorité, filière…).' },
  { label: 'Détails (encadré À retenir)', result: 'Affiche un message rappelant que l’analyse repose sur les données de démonstration.' },
]

const pages: PageDoc[] = [
  {
    id: 'tableau-de-bord', page: 'Tableau de bord', section: 'PILOTAGE', icon: ChartNoAxesCombined,
    purpose: 'Page d’accueil. Elle donne une vue d’ensemble de la performance économique et opérationnelle du réseau de collecte à Kinshasa sur la période Jan. — Juin 2026.',
    audience: 'Direction générale, analystes financiers, responsables d’exploitation.',
    zones: [
      { name: 'Indicateurs clés (6 cartes)', detail: 'Points de collecte (34 / 400), ménages abonnés, recettes et charges mensuelles, excédent d’exploitation et marge, tonnage collecté. Les montants suivent la devise choisie ; en CDF ils sont convertis au taux défini dans Paramètres.' },
      { name: 'Évolution financière du réseau', detail: 'Courbes des recettes et des charges prévisionnelles sur 12 mois. Le sélecteur Mensuel / Cumulé change le mode de lecture.' },
      { name: 'Répartition des déchets', detail: 'Anneau des 3 480 t mensuelles par filière : organiques 40 %, PET 15 %, autres recyclables 10 %, résiduels 35 %.' },
      { name: 'Couverture territoriale', detail: 'Carte interactive (Leaflet / OpenStreetMap) de la Gombe : périmètre indicatif de la commune, points opérationnels (vert foncé) et en développement (vert clair). Cliquez sur un point pour voir son identifiant et son statut ; utilisez + / − pour zoomer et faites glisser pour vous déplacer. Le bouton ⤢ (ou « Ouvrir la carte ») l’affiche en plein écran, où la molette permet aussi de zoomer ; fermez avec ✕, Échap ou un clic à côté.' },
      { name: 'Performance des points', detail: 'Répartition des 34 points renseignés : excédentaires, à surveiller, déficitaires.' },
      { name: 'Meilleures performances', detail: 'Classement des points par excédent mensuel (recettes, charges, résultat).' },
      { name: 'À retenir', detail: 'Recommandation de déploiement, avec accès direct à la simulation.' },
    ],
    actions: [
      { label: 'Nouvelle étude', result: 'Ouvre la fenêtre « Démarrer une étude » (nom, territoire). « Créer l’étude » mène à Simulations & études.' },
      { label: 'Mensuel / Cumulé', result: 'Change l’affichage du graphique financier.' },
      { label: 'Ouvrir la carte / bouton ⤢', result: 'Affiche la carte en plein écran.' },
      { label: 'Explorer, Voir l’analyse, Consulter tous les points', result: 'Ouvrent directement la page Simulations & études.' },
      { label: 'Lancer une simulation', result: 'Ouvre la fenêtre « Démarrer une étude ».' },
      { label: 'Rapport PDF (en-tête) / Synthèse PDF (bas de page)', result: 'Télécharge la synthèse exécutive en PDF, avec graphiques et tableaux.' },
      { label: 'Indicateurs CSV (bas de page)', result: 'Télécharge les indicateurs, l’évolution financière et la répartition des déchets en CSV.' },
    ],
    next: ['Simulations & études', 'Points de collecte', 'Territoires & zones'],
    tip: 'Commencez toujours par choisir la devise : elle s’applique aux montants de toutes les pages. En CDF, vérifiez dans Paramètres que le taux correspond au cours du jour de la BCC.',
  },
  {
    id: 'points-de-collecte', page: 'Points de collecte', section: 'PILOTAGE', icon: MapPin,
    purpose: 'Suivre les sites du réseau, leur capacité mensuelle, leur résultat économique et leur statut de déploiement.',
    audience: 'Responsables d’exploitation et chefs de projet déploiement.',
    zones: [
      { name: 'Indicateurs', detail: 'Points renseignés (34 / 400), points opérationnels (20), points en développement (12).' },
      { name: 'Tableau détaillé', detail: 'Colonnes : identifiant, commune, capacité / mois, résultat mensuel, statut. Les résultats positifs sont en vert.' },
      { name: 'À retenir', detail: 'Met en avant les sites les plus excédentaires (GOM-001, GOM-004).' },
    ],
    actions: [{ label: 'Ajouter un point', result: 'Ajoute un nouveau point temporaire au tableau.' }],
    data: ['Filtres : Tous les statuts, Opérationnel, À déployer.'],
    next: ['Territoires & zones', 'Simulations & études'],
    tip: 'Filtrez sur « À déployer » pour repérer les sites à étudier en priorité dans une simulation.',
  },
  {
    id: 'territoires', page: 'Territoires & zones', section: 'PILOTAGE', icon: Map,
    purpose: 'Comparer les communes de Kinshasa et repérer les secteurs prioritaires pour étendre le réseau.',
    audience: 'Planification territoriale, direction.',
    zones: [
      { name: 'Indicateurs', detail: 'Communes ciblées (24), couverture estimée (18,6 %), zones prioritaires (7).' },
      { name: 'Tableau détaillé', detail: 'Colonnes : territoire, ménages estimés, couverture, potentiel mensuel, priorité.' },
      { name: 'À retenir', detail: 'Gombe combine la meilleure couverture et un fort potentiel de densification.' },
    ],
    actions: [{ label: 'Créer une zone', result: 'Ajoute une zone temporaire au tableau.' }],
    data: ['Filtres : Toutes les priorités, Élevée, À étudier.'],
    next: ['Simulations & études', 'Scénarios'],
    tip: 'Le nombre de ménages d’une commune sert de base au champ « Ménages accessibles » de la simulation.',
  },
  {
    id: 'simulations', page: 'Simulations & études', section: 'ANALYSE', icon: Calculator,
    purpose: 'Cœur analytique de la plateforme : une étude de rentabilité interactive pour un point de collecte (exemple : GOM-001, La Gombe). Tous les résultats sont recalculés en direct à chaque modification.',
    audience: 'Analystes financiers, porteurs de projet.',
    zones: [
      { name: 'Contexte de l’étude', detail: 'Commune, quartier, ménages accessibles, opérateur, date de mise en service.' },
      { name: 'Étapes', detail: 'Contexte → Potentiel → Investissement → Exploitation → Résultats (étape en cours) → Scénarios.' },
      { name: 'Hypothèses du scénario', detail: 'Ménages accessibles, taux d’adhésion (%), forfait mensuel, taux de recouvrement (%). L’icône ↺ réinitialise toutes les valeurs.' },
      { name: 'Structure des coûts', detail: 'Valorisation nette PET & bio-makala, charges d’exploitation (OPEX), investissement initial (CAPEX). Les OPEX sont décomposées en 70 % de charges fixes et 30 % de charges variables.' },
      { name: 'Résultats financiers', detail: 'Recettes, charges, résultat d’exploitation, taux de couverture, projection sur 12 mois, composition des recettes.' },
      { name: 'Indicateurs de viabilité', detail: 'Abonnés prévisionnels, seuil de rentabilité, tarif d’équilibre, retour sur investissement, statut d’équilibre.' },
      { name: 'Comparaison des scénarios', detail: 'Tableau des trois hypothèses ; la colonne du scénario actif reprend les valeurs saisies.' },
      { name: 'Recommandation', detail: 'Message automatique : « viable » si le résultat est positif, sinon invitation à réviser les hypothèses.' },
    ],
    actions: [
      { label: 'Sélecteur Scénario', result: 'Applique les valeurs prédéfinies d’adhésion, de recouvrement, de valorisation et d’OPEX.' },
      { label: 'Rapport PDF', result: 'Génère le rapport PDF de l’étude avec les hypothèses saisies : résultats, trésorerie cumulée sur 3 ans, composition des recettes, comparaison des scénarios et recommandation.' },
      { label: 'Enregistrer', result: 'Marque l’étude comme « Étude enregistrée » (dans la session uniquement).' },
      { label: 'Basculer de scénario', result: 'Passe du scénario Réaliste au Pessimiste, ou de tout autre scénario au Réaliste.' },
      { label: '← Tableau de bord', result: 'Retour à la page d’accueil.' },
    ],
    data: [
      'Abonnés prévisionnels = ménages accessibles × taux d’adhésion',
      'Abonnements encaissés = abonnés × forfait × taux de recouvrement',
      'Recettes mensuelles = abonnements encaissés + valorisation nette',
      'Résultat d’exploitation = recettes − OPEX',
      'Taux de couverture = recettes ÷ OPEX',
      'Seuil de rentabilité = (OPEX − valorisation) ÷ (forfait × recouvrement), arrondi au supérieur',
      'Tarif d’équilibre = (OPEX − valorisation) ÷ (abonnés × recouvrement)',
      'Retour sur investissement = CAPEX ÷ (résultat mensuel × 12), en années',
    ],
    next: ['Scénarios', 'Tarification', 'Investissements'],
    tip: 'Pour trouver le forfait minimal viable, lisez le « Tarif d’équilibre indicatif » puis reportez-le dans le champ Forfait mensuel.',
  },
  {
    id: 'scenarios', page: 'Scénarios', section: 'ANALYSE', icon: SlidersHorizontal,
    purpose: 'Comparer les hypothèses de croissance (adhésion, recouvrement) et leur effet sur l’équilibre du réseau.',
    audience: 'Analystes financiers, comité de direction.',
    zones: [
      { name: 'Indicateurs', detail: 'Scénarios disponibles (3), résultat réaliste mensuel, seuil de couverture.' },
      { name: 'Tableau détaillé', detail: 'Colonnes : scénario, adhésion, recouvrement, recettes / mois, résultat / mois. Les déficits sont en rouge.' },
    ],
    actions: [{ label: 'Créer un scénario', result: 'Ajoute un scénario temporaire au tableau.' }],
    data: ['Filtres : Pessimiste, Réaliste, Optimiste.'],
    next: ['Tarification', 'Simulations & études'],
    tip: 'Le scénario pessimiste est déficitaire : utilisez-le pour dimensionner la marge de sécurité.',
  },
  {
    id: 'tarification', page: 'Tarification', section: 'ANALYSE', icon: Wallet,
    purpose: 'Examiner les forfaits proposés aux ménages et aux professionnels, et leur contribution aux recettes.',
    audience: 'Direction commerciale, analystes financiers.',
    zones: [
      { name: 'Indicateurs', detail: 'Forfait de référence (5 / mois), taux de recouvrement (80 %), ménages abonnés.' },
      { name: 'Tableau détaillé', detail: 'Offres Essentiel, Standard et Professionnel : forfait, ménages concernés, recouvrement, recettes estimées.' },
    ],
    actions: [{ label: 'Simuler un tarif', result: 'Ajoute une offre tarifaire temporaire au tableau.' }],
    data: ['Filtres : Essentiel, Standard, Professionnel.'],
    next: ['Investissements', 'Simulations & études'],
    tip: 'Toute hausse de forfait doit être rapprochée du taux de recouvrement et de la capacité de paiement locale.',
  },
  {
    id: 'investissements', page: 'Investissements', section: 'ANALYSE', icon: Layers3,
    purpose: 'Planifier les dépenses de lancement (CAPEX) et suivre les besoins de financement du réseau.',
    audience: 'Direction financière, bailleurs.',
    zones: [
      { name: 'Indicateurs', detail: 'Budget de référence (1,42 M), déploiement engagé (34 points), retour indicatif (3,8 ans).' },
      { name: 'Tableau détaillé', detail: 'Postes : bacs, tricycles, centres de tri, sensibilisation — unité, coût indicatif, quantité cible, priorité.' },
    ],
    actions: [{ label: 'Ajouter un investissement', result: 'Ajoute un poste d’investissement temporaire.' }],
    data: ['Filtres : Haute, Moyenne.'],
    next: ['Valorisation', 'Simulations & études'],
    tip: 'Les coûts unitaires sont des hypothèses à confirmer par devis avant toute décision.',
  },
  {
    id: 'valorisation', page: 'Valorisation', section: 'OPÉRATIONS', icon: Recycle,
    purpose: 'Suivre les volumes valorisés et les recettes nettes par filière de traitement.',
    audience: 'Responsables d’exploitation, partenaires de recyclage.',
    zones: [
      { name: 'Indicateurs', detail: 'Volume collecté (3 480 t / mois), part valorisable (65 %), recettes nettes mensuelles.' },
      { name: 'Tableau détaillé', detail: 'Filières compost, PET, bio-makala, résiduels : part du flux, volume, recette nette, débouché.' },
    ],
    actions: [{ label: 'Ajouter une filière', result: 'Ajoute une filière temporaire au tableau.' }],
    data: ['Filtres : Organiques, Plastiques PET, Bio-makala, Résiduels.'],
    next: ['Répartition des recettes'],
    tip: 'Ces recettes alimentent le champ « Valorisation nette » de la simulation ; sécurisez les débouchés avant de les budgéter.',
  },
  {
    id: 'repartition', page: 'Répartition des recettes', section: 'OPÉRATIONS', icon: TrendingUp,
    purpose: 'Visualiser l’affectation des recettes entre collecte, valorisation, administration et réserves.',
    audience: 'Direction financière.',
    zones: [
      { name: 'Indicateurs', detail: 'Recettes mensuelles, charges mensuelles, excédent estimé (marge 17,1 %).' },
      { name: 'Tableau détaillé', detail: 'Destination, part des recettes, montant estimé, rythme, statut.' },
    ],
    actions: [{ label: 'Modifier la répartition', result: 'Ajoute une destination temporaire au tableau.' }],
    data: ['Filtres : Planifié, Proposé, Estimé.'],
    next: ['Rapports'],
    tip: 'La réserve de renouvellement (10 %) anticipe l’entretien des véhicules et le remplacement des équipements.',
  },
  {
    id: 'rapports', page: 'Rapports', section: 'RESSOURCES', icon: FileBarChart,
    purpose: 'Centre de rapports : produire des rapports PDF illustrés (couleurs, graphiques, tableaux) et des exports CSV prêts pour un tableur.',
    audience: 'Tous les profils, partenaires externes.',
    zones: [
      { name: 'Indicateurs', detail: 'Rapports disponibles (7), formats (PDF · CSV), nombre de rapports générés pendant la session.' },
      { name: 'Catalogue', detail: 'Une carte par rapport : période, sources, description, aperçu du graphique principal et contenu. Rapports : Synthèse exécutive, Performance des points, Couverture territoriale, Modèle économique, Valorisation matière, Répartition des recettes, Étude de rentabilité.' },
      { name: 'Historique de la session', detail: 'Liste des rapports et exports générés depuis toutes les pages (rapport, format, date, profil, devise). Il est vidé à la fermeture de l’onglet.' },
    ],
    actions: [
      { label: 'Télécharger le PDF', result: 'Génère dans le navigateur un PDF A4 : en-tête avec le logo REGEDEK, indicateurs en couleur, graphiques (courbes, barres, anneaux), tableaux colorés, encadré « À retenir » et pied de page numéroté.' },
      { label: 'CSV', result: 'Télécharge les données du rapport, précédées d’un en-tête (titre, date, profil, devise, taux de change appliqué, avertissement « données fictives »).' },
      { label: 'Synthèse PDF / CSV (en-tête)', result: 'Raccourcis vers la synthèse exécutive.' },
    ],
    next: ['Référentiels'],
    tip: 'Le rapport « Étude de rentabilité » reprend les valeurs par défaut ; pour exporter vos propres hypothèses, utilisez le bouton « Rapport PDF » de la page Simulations & études.',
  },
  {
    id: 'referentiels', page: 'Référentiels', section: 'RESSOURCES', icon: BookOpen,
    purpose: 'Explorer les unités, catégories et hypothèses partagées par tous les modules.',
    audience: 'Administrateurs de la plateforme, analystes.',
    zones: [
      { name: 'Indicateurs', detail: 'Catégories (8), communes (24), devise active.' },
      { name: 'Tableau détaillé', detail: 'Référentiel, valeur, unité, source, état (Actif / À valider).' },
    ],
    actions: [{ label: 'Ajouter une entrée', result: 'Ajoute un paramètre temporaire au référentiel.' }],
    data: ['Filtres : Actif, À valider.'],
    next: ['Paramètres'],
    tip: 'Les paramètres « À valider » sont des hypothèses et ne constituent pas des tarifs officiels. La première ligne reprend le taux USD/CDF appliqué.',
  },
  {
    id: 'parametres', page: 'Paramètres', section: 'RESSOURCES', icon: Settings2,
    purpose: 'Régler le taux de change USD/CDF utilisé pour convertir tous les montants, et la devise d’affichage.',
    audience: 'Administrateurs de la plateforme, équipe financière.',
    zones: [
      { name: 'Taux de change USD/CDF', detail: 'Taux appliqué (CDF pour 1 USD) et son origine : cours officiel de la Banque Centrale du Congo ou saisie manuelle. Valeur par défaut : 2 259,44 CDF, cours officiel BCC du 14 décembre 2026.' },
      { name: 'Devise d’affichage', detail: 'USD (devise des données de référence) ou CDF (montants convertis). Même réglage que le sélecteur de la barre supérieure.' },
      { name: 'Convertisseur', detail: 'Convertit un montant en USD avec le taux saisi, avant même de l’appliquer.' },
      { name: 'Aperçu des montants', detail: 'Exemples de montants de la plateforme (forfait, résultat d’un point, CAPEX, recettes du réseau, budget) en USD et en CDF.' },
      { name: 'Historique des taux', detail: 'Les dix dernières modifications du taux sur ce navigateur.' },
    ],
    actions: [
      { label: 'Appliquer le taux', result: 'Enregistre le nouveau taux (entre 100 et 100 000 CDF) ; tableau de bord, modules, simulation et rapports PDF/CSV l’utilisent aussitôt.' },
      { label: 'Rétablir le cours BCC', result: 'Revient au cours officiel de référence de la Banque Centrale du Congo.' },
      { label: 'Consulter les cours sur bcc.cd', result: 'Ouvre la page des cours de change de la BCC dans un nouvel onglet pour relever le cours du jour.' },
    ],
    data: ['Taux et devise conservés dans le navigateur (localStorage) ; ils sont conservés d’une visite à l’autre.'],
    next: ['Tableau de bord'],
    tip: 'La plateforme ne se connecte pas au site de la BCC : reportez le cours publié chaque jour pour que les montants en CDF restent à jour.',
  },
]

const limits = [
  'Les rapports sont générés dans le navigateur à partir des données fictives, saisies en USD ; en CDF, les montants sont convertis au taux défini dans Paramètres.',
  'Le profil choisi détermine la page de départ et l’identité affichée, mais ne restreint pas l’accès aux autres pages.',
  'Toutes les données sont fictives et servent uniquement à la démonstration.',
  'Rien n’est enregistré sur un serveur : un rechargement de la page réinitialise les ajouts, les études et les filtres.',
  'Changer de page réinitialise également les entrées ajoutées dans les pages modules.',
  'Le sélecteur de période, la recherche globale et les notifications de la barre supérieure ne sont pas encore actifs.',
  'Le taux USD/CDF n’est pas mis à jour automatiquement : il faut reporter le cours du jour de la BCC dans Paramètres.',
]

const glossary = [
  ['OPEX', 'Charges d’exploitation mensuelles (personnel, carburant, entretien…).'],
  ['CAPEX', 'Investissement initial nécessaire à la mise en service d’un point.'],
  ['Taux d’adhésion', 'Part des ménages accessibles qui souscrivent un abonnement.'],
  ['Taux de recouvrement', 'Part des forfaits effectivement encaissés.'],
  ['Taux de couverture', 'Recettes divisées par les charges ; au-delà de 100 %, le point est excédentaire.'],
  ['Seuil de rentabilité', 'Nombre minimal d’abonnés pour couvrir les charges.'],
  ['Bio-makala', 'Combustible alternatif au charbon de bois, fabriqué à partir de déchets organiques.'],
  ['PET', 'Plastique des bouteilles, recyclable localement.'],
]

const sectionIds = [
  { id: 'doc-accueil', label: 'Accueil & profils' },
  { id: 'doc-parcours', label: 'Parcours utilisateur' },
  { id: 'doc-navigation', label: 'Navigation & transitions' },
  { id: 'doc-interface', label: 'Structure de l’interface' },
  { id: 'doc-modules', label: 'Fonctions communes des modules' },
  { id: 'doc-pages', label: 'Pages en détail' },
  { id: 'doc-limites', label: 'Limites du prototype' },
  { id: 'doc-glossaire', label: 'Glossaire' },
]

export default function DocumentationPage({ onNavigate }: { onNavigate: (page: string) => void }) {
  const go = (page: string) => { onNavigate(page); window.scrollTo({ top: 0 }) }
  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  const PageLink = ({ page }: { page: string }) => <button className="doc-chip" onClick={() => go(page)}>{page} <ArrowRight size={11} /></button>

  return <>
    <div className="page-heading">
      <div><div className="eyebrow"><span className="eyebrow-dot" /> RESSOURCES · GUIDE <span className="eyebrow-sep">/</span> SMARTWASTE</div><h1>Documentation</h1><p className="page-description">Le rôle de chaque page et le parcours conseillé, de la vue d’ensemble à la restitution.</p></div>
      <div className="heading-actions"><button className="secondary-button" onClick={() => scrollTo('doc-pages')}><BookOpen size={15} /> Pages en détail</button><button className="primary-button" onClick={() => scrollTo('doc-parcours')}><Route size={15} /> Voir le parcours</button></div>
    </div>
    <div className="demo-banner"><Sparkles size={15} /><span><strong>Guide d’utilisation</strong> — Cette documentation décrit le prototype de démonstration. Cliquez sur le nom d’une page pour l’ouvrir.</span></div>

    <div className="doc-layout">
      <nav className="panel doc-toc" aria-label="Sommaire de la documentation">
        <p className="doc-toc-label">SOMMAIRE</p>
        {sectionIds.map((item) => <button key={item.id} onClick={() => scrollTo(item.id)}>{item.label}</button>)}
        <p className="doc-toc-label doc-toc-sub">PAGES</p>
        {pages.map((p) => <button key={p.id} className="doc-toc-page" onClick={() => scrollTo(`doc-page-${p.id}`)}><p.icon size={13} />{p.page}</button>)}
      </nav>

      <div className="doc-content">
        <section id="doc-accueil" className="panel doc-section">
          <div className="panel-heading"><div><span className="panel-icon"><House size={17} /></span><div><h2>Page d’accueil & profils</h2><p>Point d’entrée de la plateforme, à l’adresse /</p></div></div><Link className="text-action" href="/">Ouvrir l’accueil <ArrowRight size={13} /></Link></div>
          <p className="doc-lead">La page d’accueil présente la plateforme et permet de choisir un profil. Elle comprend : une accroche avec un aperçu d’étude, le fonctionnement en cinq étapes (cliquables), la sélection du profil, les modules, les engagements et un appel à l’action « Commencer ».</p>
          <p className="doc-muted">Elle présente aussi la REGEDEK (missions, chiffres clés, services aux citoyens, coordonnées), avec des liens vers le site officiel <a className="doc-link" href={REGEDEK_SITE} {...external}>www.regedek.cd</a>. Ce lien figure également dans le menu latéral et dans le menu du profil.</p>
          <p className="doc-muted">Chaque profil ouvre la plateforme sur un espace de départ différent. Le profil choisi est mémorisé dans le navigateur ; il s’affiche en haut à droite, avec un menu pour en changer ou revenir à l’accueil.</p>
          <div className="table-scroll"><table className="doc-table"><thead><tr><th>Profil</th><th>Fonction</th><th>Mission</th><th>Espace de départ</th></tr></thead><tbody>
            {profiles.map((p) => <tr key={p.id}><td><strong>{p.category}</strong></td><td>{p.name} — {p.role}</td><td>{p.mission}</td><td><PageLink page={p.startPage} /></td></tr>)}
          </tbody></table></div>
        </section>

        <section id="doc-parcours" className="panel doc-section">
          <div className="panel-heading"><div><span className="panel-icon"><Route size={17} /></span><div><h2>Parcours utilisateur</h2><p>Le choix du profil, puis 7 étapes pour une analyse complète</p></div></div></div>
          <ol className="doc-journey">
            {journey.map((s) => <li key={s.step} className="doc-journey-step">
              <span className="doc-step-number">{s.step}</span>
              <div className="doc-step-body">
                <h3>{s.title}</h3>
                <p className="doc-muted">{s.goal}</p>
                <ul className="doc-list">{s.actions.map((a) => <li key={a}>{a}</li>)}</ul>
                <div className="doc-chips">{s.pages.length ? s.pages.map((p) => <PageLink key={p} page={p} />) : <Link className="doc-chip" href="/#profils">Page d’accueil <ArrowRight size={11} /></Link>}</div>
              </div>
            </li>)}
          </ol>
        </section>

        <section id="doc-navigation" className="panel doc-section">
          <div className="panel-heading"><div><span className="panel-icon"><MousePointerClick size={17} /></span><div><h2>Navigation & transitions</h2><p>Quel clic mène à quelle page</p></div></div></div>
          <div className="doc-flow" aria-label="Schéma du parcours principal">
            {['Tableau de bord', 'Points de collecte', 'Simulations & études', 'Scénarios', 'Valorisation', 'Rapports'].map((p, i, all) => <div key={p} className="doc-flow-item"><button className="doc-flow-node" onClick={() => go(p)}>{p}</button>{i < all.length - 1 && <ArrowRight className="doc-flow-arrow" size={15} />}</div>)}
          </div>
          <div className="table-scroll"><table className="doc-table"><thead><tr><th>Depuis</th><th>Action</th><th>Destination</th></tr></thead><tbody>
            {transitions.map((t) => <tr key={`${t.from}-${t.trigger}`}><td><strong>{t.from}</strong></td><td>{t.trigger}</td><td>{t.to}</td></tr>)}
          </tbody></table></div>
        </section>

        <section id="doc-interface" className="panel doc-section">
          <div className="panel-heading"><div><span className="panel-icon"><Compass size={17} /></span><div><h2>Structure de l’interface</h2><p>Les éléments présents sur toutes les pages</p></div></div></div>
          <div className="doc-grid">
            <div className="doc-card"><h3>Barre latérale</h3><p>Menu principal organisé en quatre sections : <strong>Pilotage</strong>, <strong>Analyse</strong>, <strong>Opérations</strong> et <strong>Ressources</strong>. La page active est surlignée en vert clair. Le bouton <strong>Réduire le menu</strong>, en bas, ne garde que les icônes (le nom de la page s’affiche au survol) ; ce choix est mémorisé dans le navigateur. Sur mobile, le menu s’ouvre avec le bouton ☰.</p></div>
            <div className="doc-card"><h3>Barre supérieure</h3><p>Sélecteur de <strong>devise</strong> (USD / CDF) appliqué aux montants, pastille du <strong>taux de change</strong> (ouvre Paramètres), bouton <strong>Aide</strong> qui ouvre cette documentation, et profil de l’utilisateur connecté.</p></div>
            <div className="doc-card"><h3>Bandeau démonstration</h3><p>Rappelle en haut de chaque page que les données sont fictives. Sur le tableau de bord et la simulation, il peut être fermé avec ✕.</p></div>
            <div className="doc-card"><h3>Messages de confirmation</h3><p>Une notification apparaît en bas de l’écran après une action (création d’étude, export, ajout). Elle peut être fermée manuellement.</p></div>
          </div>
        </section>

        <section id="doc-modules" className="panel doc-section">
          <div className="panel-heading"><div><span className="panel-icon"><Layers3 size={17} /></span><div><h2>Fonctions communes des pages modules</h2><p>Points de collecte, Territoires, Scénarios, Tarification, Investissements, Valorisation, Répartition, Rapports, Référentiels</p></div></div></div>
          <p className="doc-muted">Ces neuf pages partagent la même structure : un en-tête, trois indicateurs, un tableau détaillé avec recherche et filtre, puis un encadré « À retenir ».</p>
          <div className="table-scroll"><table className="doc-table"><thead><tr><th>Élément</th><th>Effet</th></tr></thead><tbody>
            {moduleCommon.map((a) => <tr key={a.label}><td><strong>{a.label}</strong></td><td>{a.result}</td></tr>)}
          </tbody></table></div>
        </section>

        <section id="doc-pages" className="doc-pages">
          <div className="doc-pages-heading"><h2>Pages en détail</h2><p className="doc-muted">{pages.length} pages, dans l’ordre du menu.</p></div>
          {pages.map((p) => <article key={p.id} id={`doc-page-${p.id}`} className="panel doc-section doc-page">
            <div className="panel-heading"><div><span className="panel-icon"><p.icon size={17} /></span><div><h2>{p.page}</h2><p>{p.section}</p></div></div><button className="text-action" onClick={() => go(p.page)}>Ouvrir la page <ArrowRight size={13} /></button></div>
            <p className="doc-lead">{p.purpose}</p>
            <p className="doc-meta"><strong>Pour qui :</strong> {p.audience}</p>
            <div className="doc-page-grid">
              <div><h3>Contenu de la page</h3><dl className="doc-dl">{p.zones.map((z) => <div key={z.name}><dt>{z.name}</dt><dd>{z.detail}</dd></div>)}</dl></div>
              <div>
                <h3>Actions disponibles</h3>
                <dl className="doc-dl">{p.actions.map((a) => <div key={a.label}><dt>{a.label}</dt><dd>{a.result}</dd></div>)}</dl>
                {p.data && <><h3>{p.id === 'simulations' ? 'Règles de calcul' : 'Filtres'}</h3><ul className={p.id === 'simulations' ? 'doc-formulas' : 'doc-list'}>{p.data.map((d) => <li key={d}>{d}</li>)}</ul></>}
                {p.id === 'simulations' && <div className="table-scroll"><table className="doc-table doc-table-compact"><thead><tr><th>Scénario</th><th>Adhésion</th><th>Recouvrement</th><th>Valorisation</th><th>OPEX</th></tr></thead><tbody>
                  <tr><td><strong>Pessimiste</strong></td><td>40 %</td><td>60 %</td><td>300</td><td>3 500</td></tr>
                  <tr><td><strong>Réaliste</strong></td><td>60 %</td><td>80 %</td><td>800</td><td>3 000</td></tr>
                  <tr><td><strong>Optimiste</strong></td><td>80 %</td><td>95 %</td><td>1 200</td><td>3 200</td></tr>
                </tbody></table></div>}
              </div>
            </div>
            <div className="doc-page-foot">
              <div className="doc-tip"><Lightbulb size={15} /><span>{p.tip}</span></div>
              <div className="doc-next"><span>Étape suivante</span><div className="doc-chips">{p.next.map((n) => <PageLink key={n} page={n} />)}</div></div>
            </div>
          </article>)}
        </section>

        <section id="doc-limites" className="panel doc-section">
          <div className="panel-heading"><div><span className="panel-icon doc-warning-icon"><TriangleAlert size={17} /></span><div><h2>Limites du prototype</h2><p>À garder en tête pendant une démonstration</p></div></div></div>
          <ul className="doc-list">{limits.map((l) => <li key={l}>{l}</li>)}</ul>
        </section>

        <section id="doc-glossaire" className="panel doc-section">
          <div className="panel-heading"><div><span className="panel-icon"><CircleHelp size={17} /></span><div><h2>Glossaire</h2><p>Termes utilisés dans la plateforme</p></div></div></div>
          <dl className="doc-glossary">{glossary.map(([term, def]) => <div key={term}><dt>{term}</dt><dd>{def}</dd></div>)}</dl>
        </section>
      </div>
    </div>
    <div className="page-bottom"><span>© 2026 REGEDEK · SmartWaste</span><span>Documentation — prototype de démonstration</span><button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}><ArrowRight size={13} style={{ transform: 'rotate(-90deg)' }} /> Haut de page</button></div>
  </>
}

export type Profile = {
  id: string
  initials: string
  category: string
  name: string
  role: string
  mission: string
  startPage: string
}

// Profils de démonstration. La direction générale porte le nom fourni pour le projet ; les autres personnes sont fictives.
export const profiles: Profile[] = [
  { id: 'direction', initials: 'FS', category: 'Direction générale', name: 'Fanny Aude Salmon', role: 'Directeur général', mission: 'Suivre la performance du réseau et arbitrer les priorités de déploiement.', startPage: 'Tableau de bord' },
  { id: 'analyste', initials: 'MK', category: 'Analyse financière', name: 'Marie K.', role: 'Analyste financière', mission: 'Simuler la rentabilité des points et comparer les scénarios.', startPage: 'Simulations & études' },
  { id: 'exploitation', initials: 'DM', category: 'Exploitation', name: 'Didier Mbala', role: 'Responsable d’exploitation', mission: 'Piloter les points de collecte, leurs capacités et leur statut.', startPage: 'Points de collecte' },
  { id: 'territoire', initials: 'SL', category: 'Planification territoriale', name: 'Sarah Lukusa', role: 'Chargée de planification', mission: 'Repérer les communes prioritaires et étendre la couverture.', startPage: 'Territoires & zones' },
  { id: 'commercial', initials: 'PT', category: 'Tarification & abonnés', name: 'Patrick Tshimanga', role: 'Responsable commercial', mission: 'Ajuster les forfaits ménages et suivre le recouvrement.', startPage: 'Tarification' },
  { id: 'valorisation', initials: 'GB', category: 'Filières & valorisation', name: 'Grâce Bokele', role: 'Responsable valorisation', mission: 'Suivre les volumes par filière et sécuriser les débouchés.', startPage: 'Valorisation' },
  { id: 'finances', initials: 'AK', category: 'Finances', name: 'Alain Kabongo', role: 'Contrôleur de gestion', mission: 'Planifier les investissements et l’affectation des recettes.', startPage: 'Répartition des recettes' },
  { id: 'partenaire', initials: 'EM', category: 'Partenaire / bailleur', name: 'Esther Mwamba', role: 'Chargée de programme', mission: 'Consulter les synthèses et exporter les indicateurs.', startPage: 'Rapports' },
  { id: 'admin', initials: 'RL', category: 'Administration', name: 'Ruth Lelo', role: 'Administratrice de la plateforme', mission: 'Tenir à jour les référentiels et les hypothèses partagées.', startPage: 'Référentiels' },
]

export const defaultProfile = profiles[1]
export const PROFILE_KEY = 'regedek-profile'
export const START_PAGE_KEY = 'regedek-start-page'

export const findProfile = (id: string | null) => profiles.find((p) => p.id === id) ?? null

// Informations publiques de la REGEDEK, reprises du site officiel https://www.regedek.cd/ (décembre 2026).
// À tenir à jour si le site officiel évolue.

export const REGEDEK_SITE = 'https://www.regedek.cd'

export const regedek = {
  name: 'REGEDEK',
  fullName: 'Régie de Gestion des Déchets de Kinshasa',
  status: 'Autorité Provinciale de Régulation des Déchets de Kinshasa',
  tagline: 'Bâtissons ensemble une Kinshasa propre et durable.',
  intro: 'La REGEDEK, votre partenaire institutionnel pour la gestion, la régulation et la transformation des déchets dans la capitale.',
  role: 'La REGEDEK est l’autorité provinciale chargée de la régulation, de la coordination et du contrôle de la gestion des déchets sur l’ensemble du territoire de Kinshasa.',
  shared: 'La propreté de Kinshasa est une responsabilité partagée. Ensemble, rendons à notre capitale sa splendeur.',
  figures: [
    { value: '24', label: 'communes concernées' },
    { value: '150+', label: 'PME partenaires' },
    { value: 'Zéro', label: 'dépôt sauvage : l’objectif' },
  ],
  missions: [
    { title: 'Régulation du secteur', text: 'Établissement et application des normes et règlements pour la gestion des déchets à Kinshasa.', href: `${REGEDEK_SITE}/cadre-legal` },
    { title: 'Agrément des opérateurs', text: 'Délivrance des agréments aux PME de collecte, transport et traitement des déchets.', href: `${REGEDEK_SITE}/regulation` },
    { title: 'Police de la salubrité', text: 'Contrôle et sanctions pour garantir le respect des règlements de salubrité publique.', href: `${REGEDEK_SITE}/police-salubrite` },
    { title: 'Coordination institutionnelle', text: 'Coordination des acteurs publics et privés de la filière déchets pour une gestion intégrée.', href: `${REGEDEK_SITE}/a-propos` },
    { title: 'Promotion du recyclage', text: 'Développement des filières de recyclage et valorisation des déchets pour l’économie circulaire.', href: `${REGEDEK_SITE}/recyclage` },
    { title: 'Sensibilisation citoyenne', text: 'Programmes d’éducation et de sensibilisation pour promouvoir le tri à la source.', href: `${REGEDEK_SITE}/recyclage` },
  ],
  services: [
    { label: 'Signaler un problème', text: 'Dépôt sauvage, insalubrité : alertez la police de la salubrité.', href: `${REGEDEK_SITE}/police-salubrite` },
    { label: 'Trouver mon collecteur', text: 'Identifiez les PME de collecte agréées dans votre quartier.', href: `${REGEDEK_SITE}/pme-agreees` },
    { label: 'Payer ma redevance', text: 'Consultez les tarifs et réglez votre redevance d’assainissement.', href: `${REGEDEK_SITE}/tarification` },
  ],
  contact: {
    address: 'Hôtel de Ville de Kinshasa, Avenue de la Libération, Commune de la Gombe, Kinshasa, RDC',
    phone: '+243 86 06 51 444',
    whatsapp: 'https://wa.me/243860651444',
    email: 'contact@regedek.cd',
    hours: ['Lundi – Vendredi : 8h00 – 17h00', 'Samedi : 9h00 – 13h00'],
  },
  social: [
    { label: 'Facebook', href: 'https://www.facebook.com/share/16iSUyxUZz/' },
    { label: 'TikTok', href: 'https://www.tiktok.com/@regedek01' },
    { label: 'X', href: 'https://x.com/regedek4' },
  ],
  links: [
    { label: 'À propos de la REGEDEK', href: `${REGEDEK_SITE}/a-propos` },
    { label: 'Cadre légal & missions', href: `${REGEDEK_SITE}/cadre-legal` },
    { label: 'Services & collecte', href: `${REGEDEK_SITE}/services` },
    { label: 'Tarification & fiscalité', href: `${REGEDEK_SITE}/tarification` },
    { label: 'E-Services', href: `${REGEDEK_SITE}/e-services` },
    { label: 'Actualités', href: `${REGEDEK_SITE}/actualites` },
  ],
}

/** Attributs d'un lien sortant vers un site externe. */
export const external = { target: '_blank', rel: 'noopener noreferrer' } as const

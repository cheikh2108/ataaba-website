// Sessions de formation ATAABA Academy — reprises des affiches officielles.
// Les formations se gèrent désormais depuis l'espace admin (/admin/formations) : ces valeurs
// remplissent la base au premier lancement et servent de secours si la base est injoignable.

export interface Trainer {
  name: string
  role: string
}

export interface ProgrammeModule {
  title?: string
  items: string[]
}

/** ouverte : visible et inscriptions possibles · fermee : visible, inscriptions closes · masquee : invisible sur le site */
export const FORMATION_STATUTS = ['ouverte', 'fermee', 'masquee'] as const
export type FormationStatut = (typeof FORMATION_STATUTS)[number]
export const FORMATION_STATUT_LABELS: Record<FormationStatut, string> = {
  ouverte: 'Inscriptions ouvertes',
  fermee: 'Inscriptions closes',
  masquee: 'Masquée du site',
}

export interface Formation {
  slug: string
  title: string
  category: string
  /** Session à laquelle appartient la formation (sert à grouper la page Formations) */
  session: SessionId
  /** Ouverte par défaut */
  statut?: FormationStatut
  tagline: string
  /** Date de démarrage au format AAAA-MM-JJ, ou null si « inscriptions ouvertes » sans date fixée */
  startDate: string | null
  duration: string
  format?: string
  registrationFee: number
  monthlyFee: number
  /** Libellé si l'inscription est unique pour plusieurs modules */
  registrationLabel?: string
  programme: ProgrammeModule[]
  trainer?: Trainer
  bonus: string
  /** Lieu, si la formation a une partie en présentiel */
  location?: string
  /** Formule « double programme » proposée avec cette formation */
  doubleOffer?: { registrationFee: number; monthlyFee: number }
  limitedSeats?: boolean
  poster: string
  icon: string
}

export type SessionId = string

export interface FormationSession {
  id: SessionId
  title: string
  subtitle: string
  /** Affiche générale de la session (facultative) */
  poster?: string
  /** Session cachée du site */
  masquee?: boolean
}

// Valeurs de départ : elles remplissent la base au premier lancement, ensuite tout se gère
// depuis l'espace admin (/admin/formations). Sans base de données, le site les utilise telles quelles.
export const defaultSessions: FormationSession[] = [
  {
    id: 'janvier-2027',
    title: 'Rentrée professionnelle — janvier 2027',
    subtitle:
      "3 programmes d'excellence de 3 mois, en présentiel à Rufisque et en ligne. Programme simple ou double programme, attestation de réussite et anglais professionnel offert.",
    poster: '/formations/rentree-janvier-2027.jpg',
  },
  {
    id: 'decembre-2026',
    title: 'Sessions de décembre 2026',
    subtitle: "Formations courtes avec attestation de formation et cours d'anglais gratuit.",
  },
]

export const WHATSAPP_NUMBER = '221787517272'
export const WHATSAPP_DISPLAY = '78 751 72 72'

const GUEYE: Trainer = {
  name: 'Cheikh Ahmadou Bamba GUEYE',
  role: 'Consultant-formateur en communication et marketing digital',
}
const SOW_FALL: Trainer = {
  name: 'Ramatoulaye SOW FALL',
  role: "Juriste — 10 ans d'expérience professionnelle",
}
const BONUS = "Cours d'anglais gratuit"
const BONUS_PRO = 'Anglais professionnel offert'
const HYBRIDE = 'Hybride — présentiel et en ligne'
const RUFISQUE = 'Rufisque, Sénégal'
const DOUBLE = { registrationFee: 45000, monthlyFee: 45000 }

export const defaultFormations: Formation[] = [
  // ── Rentrée professionnelle — janvier 2027 ──────────────────────────────
  {
    slug: 'business-management',
    session: 'janvier-2027',
    title: 'Business Management',
    category: 'Management',
    tagline: 'Management, performance, finance, droit et communication : pilotez une organisation avec méthode.',
    startDate: '2027-01-12',
    duration: '3 mois',
    format: HYBRIDE,
    location: RUFISQUE,
    registrationFee: 35000,
    monthlyFee: 25000,
    doubleOffer: DOUBLE,
    programme: [
      {
        items: [
          'Management et gestion de la performance',
          'Gestion financière et budgétaire',
          'Droit des entreprises et organisations',
          'Marketing et communication',
          'Tableaux de bord et outils de pilotage',
        ],
      },
    ],
    bonus: BONUS_PRO,
    limitedSeats: true,
    poster: '/formations/business-management.jpg',
    icon: 'solar:case-minimalistic-linear',
  },
  {
    slug: 'digital-business',
    session: 'janvier-2027',
    title: 'Digital Business Program',
    category: 'Digital',
    tagline: 'Maîtrisez le digital et développez de nouvelles opportunités.',
    startDate: '2027-01-13',
    duration: '3 mois',
    format: HYBRIDE,
    location: RUFISQUE,
    registrationFee: 35000,
    monthlyFee: 25000,
    doubleOffer: DOUBLE,
    programme: [
      {
        items: [
          'Intelligence artificielle appliquée',
          'Marketing digital et réseaux sociaux',
          'Infographie et création vidéo',
          'E-commerce et vente en ligne',
          'Digitalisation des entreprises',
        ],
      },
    ],
    bonus: BONUS_PRO,
    limitedSeats: true,
    poster: '/formations/digital-business.jpg',
    icon: 'solar:laptop-minimalistic-linear',
  },
  {
    slug: 'data-project-management',
    session: 'janvier-2027',
    title: 'Data & Project Management Program',
    category: 'Data & Projets',
    tagline: 'Transformez les données en décisions et les projets en résultats.',
    startDate: '2027-01-15',
    duration: '3 mois',
    format: HYBRIDE,
    location: RUFISQUE,
    registrationFee: 35000,
    monthlyFee: 25000,
    doubleOffer: DOUBLE,
    programme: [
      {
        items: [
          'Planification et gestion de projets',
          'Excel avancé et Power BI',
          'Collecte de données avec KoboToolbox',
          'Analyse de données et tableaux de bord',
          'Suivi-évaluation et gestion axée sur les résultats',
        ],
      },
    ],
    bonus: BONUS_PRO,
    limitedSeats: true,
    poster: '/formations/data-project-management.jpg',
    icon: 'solar:chart-square-linear',
  },

  // ── Sessions de décembre 2026 ───────────────────────────────────────────
  {
    slug: 'marketing-digital-e-reputation',
    session: 'decembre-2026',
    title: "Marketing digital et gestion de l'e-réputation",
    category: 'Marketing',
    tagline: 'Développez votre visibilité, attirez des clients et boostez vos ventes grâce au digital !',
    startDate: '2026-12-08',
    duration: '50 heures — 3 mois',
    registrationFee: 25000,
    monthlyFee: 35000,
    programme: [
      {
        items: [
          'Fondamentaux du marketing digital',
          "Élaboration d'une stratégie digitale",
          'Gestion professionnelle des réseaux sociaux',
          'Facebook, Instagram, TikTok et LinkedIn',
          'Création de contenus et identité de marque',
          'Publicité digitale et référencement naturel (SEO)',
          "Gestion de l'e-réputation",
          'Mesure des performances digitales',
        ],
      },
    ],
    trainer: GUEYE,
    bonus: BONUS,
    limitedSeats: true,
    poster: '/formations/marketing-digital-e-reputation.jpg',
    icon: 'solar:graph-up-linear',
  },
  {
    slug: 'communication-entreprise',
    session: 'decembre-2026',
    title: "Communication d'entreprise et stratégie de communication",
    category: 'Communication',
    tagline: "Maîtrisez l'art de communiquer efficacement et de valoriser votre organisation !",
    startDate: '2026-12-10',
    duration: '2 mois',
    registrationFee: 25000,
    monthlyFee: 25000,
    programme: [
      {
        items: [
          "Fondamentaux de la communication d'entreprise",
          'Image de marque et identité professionnelle',
          'Communication interne et externe',
          'Choix des supports et canaux de communication',
          'Gestion de la communication de crise',
        ],
      },
    ],
    trainer: GUEYE,
    bonus: BONUS,
    poster: '/formations/communication-entreprise.jpg',
    icon: 'solar:chat-round-dots-linear',
  },
  {
    slug: 'droit-des-affaires',
    session: 'decembre-2026',
    title: 'Droit des affaires et gestion juridique des entreprises',
    category: 'Juridique',
    tagline: 'Transforme ton savoir en opportunité !',
    startDate: '2026-12-10',
    duration: '24 heures',
    format: '100 % en ligne',
    registrationFee: 25000,
    monthlyFee: 25000,
    programme: [
      {
        items: [
          "Création d'entreprise et droit des affaires",
          'Rédaction des contrats commerciaux',
          'Droit du travail et gestion RH',
          'Recouvrement des créances et impayés',
          'Prévention et gestion des litiges',
        ],
      },
    ],
    trainer: SOW_FALL,
    bonus: BONUS,
    poster: '/formations/droit-des-affaires.jpg',
    icon: 'solar:case-round-linear',
  },
  {
    slug: 'droit-affaires-conformite',
    session: 'decembre-2026',
    title: 'Double formation : Droit des affaires & Conformité réglementaire',
    category: 'Juridique',
    tagline: 'Deux modules complémentaires pour sécuriser juridiquement votre activité.',
    startDate: '2026-12-10',
    duration: '48 heures au total',
    format: '100 % en ligne',
    registrationFee: 25000,
    registrationLabel: 'Inscription unique',
    monthlyFee: 50000,
    programme: [
      {
        title: 'Module 1 : Droit des affaires',
        items: [
          'Création et gestion juridique des entreprises',
          'Contrats commerciaux et droit du travail',
          'Recouvrement et gestion des litiges',
        ],
      },
      {
        title: 'Module 2 : Conformité réglementaire',
        items: [
          'Audit et conformité réglementaire',
          'Gestion des risques et contentieux',
          'KYC / LCB-FT et marchés publics',
        ],
      },
    ],
    trainer: SOW_FALL,
    bonus: BONUS,
    poster: '/formations/droit-affaires-conformite.jpg',
    icon: 'solar:documents-linear',
  },
  {
    slug: 'art-oratoire-prise-de-parole',
    session: 'decembre-2026',
    title: 'Art oratoire et prise de parole en public',
    category: 'Communication',
    tagline: 'Osez prendre la parole, captivez votre auditoire et convainquez avec assurance !',
    startDate: '2026-12-12',
    duration: '2 mois',
    registrationFee: 25000,
    monthlyFee: 25000,
    programme: [
      {
        items: [
          'Techniques de prise de parole en public',
          'Gestion du stress et confiance en soi',
          'Communication verbale et non verbale',
          "Structuration d'un discours convaincant",
          "Techniques de persuasion et d'éloquence",
          'Animation de réunions et présentations',
          'Exercices pratiques et simulations',
        ],
      },
    ],
    trainer: GUEYE,
    bonus: BONUS,
    limitedSeats: true,
    poster: '/formations/art-oratoire-prise-de-parole.jpg',
    icon: 'solar:microphone-3-linear',
  },
  {
    slug: 'conformite-reglementaire',
    session: 'decembre-2026',
    title: 'Conformité réglementaire et gestion des risques juridiques',
    category: 'Juridique',
    tagline: 'Maîtrisez les obligations réglementaires et protégez votre organisation.',
    startDate: null,
    duration: '24 heures',
    format: '100 % en ligne',
    registrationFee: 25000,
    monthlyFee: 35000,
    programme: [
      {
        items: [
          'Audit et conformité réglementaire',
          'Gestion des risques juridiques et contentieux',
          'KYC et lutte contre le blanchiment (LCB-FT)',
          'Rédaction juridique et administrative',
          'Marchés publics et sécurisation des procédures',
        ],
      },
    ],
    trainer: SOW_FALL,
    bonus: BONUS,
    poster: '/formations/conformite-reglementaire.jpg',
    icon: 'solar:shield-check-linear',
  },
]

export const isOpen = (f: Formation) => (f.statut ?? 'ouverte') === 'ouverte'

/** Programmes pouvant être combinés dans un « double programme » (même session, avec offre double, inscriptions ouvertes). */
export function doublePartners(f: Formation, list: Formation[]) {
  return f.doubleOffer ? list.filter((x) => x.session === f.session && x.slug !== f.slug && x.doubleOffer && isOpen(x)) : []
}

export function findFormation(list: Formation[], slug: string) {
  return list.find((f) => f.slug === slug)
}

/** Icônes proposées dans l'admin pour une formation. */
export const FORMATION_ICONS: [icon: string, label: string][] = [
  ['solar:case-minimalistic-linear', 'Mallette'],
  ['solar:laptop-minimalistic-linear', 'Ordinateur'],
  ['solar:chart-square-linear', 'Graphique'],
  ['solar:graph-up-linear', 'Croissance'],
  ['solar:chat-round-dots-linear', 'Communication'],
  ['solar:case-round-linear', 'Juridique'],
  ['solar:documents-linear', 'Documents'],
  ['solar:microphone-3-linear', 'Micro'],
  ['solar:shield-check-linear', 'Conformité'],
  ['solar:book-2-linear', 'Livre'],
  ['solar:pen-new-square-linear', 'Rédaction'],
  ['solar:users-group-rounded-linear', 'Équipe'],
  ['solar:calculator-linear', 'Finance'],
  ['solar:global-linear', 'Langues'],
]

export function formatFcfa(amount: number) {
  return `${amount.toLocaleString('fr-FR').replace(/ | /g, ' ')} FCFA`
}

export function formatStartDate(date: string | null) {
  if (!date) return 'Inscriptions ouvertes'
  return new Date(`${date}T12:00:00Z`).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Africa/Dakar',
  })
}

export const PROFILS = ['Étudiant(e)', 'Salarié(e)', "Chef d'entreprise / entrepreneur", "En recherche d'emploi", 'Autre']

/** Lien WhatsApp avec le message d'inscription pré-rempli. */
export function whatsappSignupUrl(details: {
  formation?: Formation
  formation2?: Formation
  name?: string
  phone?: string
  email?: string
  profile?: string
  recorded?: boolean
}) {
  const { formation: f, formation2: f2 } = details
  const lines = [
    details.recorded
      ? "Bonjour ATAABA, je viens de m'inscrire sur le site."
      : "Bonjour ATAABA, je souhaite m'inscrire à une formation.",
    '',
    f2 ? `Double programme : ${f?.title} + ${f2.title}` : `Formation : ${f ? f.title : '(à préciser)'}`,
    f?.startDate ? `Démarrage : ${formatStartDate(f.startDate)}` : '',
    details.name ? `Nom : ${details.name}` : '',
    details.phone ? `Téléphone : ${details.phone}` : '',
    details.email ? `Email : ${details.email}` : '',
    details.profile ? `Profil : ${details.profile}` : '',
  ].filter((line, i) => line !== '' || i === 1)
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`
}

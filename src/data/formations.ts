// Sessions de formation ATAABA Academy — reprises des affiches officielles.
// Pour ajouter une session : copier un bloc, changer le slug (utilisé dans le lien
// d'inscription /formations/<slug>) et déposer l'affiche dans public/formations/.

export interface Trainer {
  name: string
  role: string
}

export interface ProgrammeModule {
  title?: string
  items: string[]
}

export interface Formation {
  slug: string
  title: string
  category: 'Communication' | 'Marketing' | 'Juridique'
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
  trainer: Trainer
  bonus: string
  limitedSeats?: boolean
  poster: string
  icon: string
}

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

export const formations: Formation[] = [
  {
    slug: 'marketing-digital-e-reputation',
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

export function getFormationBySlug(slug: string) {
  return formations.find((f) => f.slug === slug)
}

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

/** Lien WhatsApp avec le message d'inscription pré-rempli. */
export function whatsappSignupUrl(details: {
  formation?: Formation
  name?: string
  phone?: string
  email?: string
  profile?: string
}) {
  const lines = [
    "Bonjour ATAABA, je souhaite m'inscrire à une formation.",
    '',
    `Formation : ${details.formation ? details.formation.title : '(à préciser)'}`,
    details.formation?.startDate ? `Démarrage : ${formatStartDate(details.formation.startDate)}` : '',
    details.name ? `Nom : ${details.name}` : '',
    details.phone ? `Téléphone : ${details.phone}` : '',
    details.email ? `Email : ${details.email}` : '',
    details.profile ? `Profil : ${details.profile}` : '',
  ].filter((line, i) => line !== '' || i === 1)
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`
}

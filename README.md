# ATAABA EXPERTISE - Site Web Officiel

Site web moderne Next.js 14 pour ATAABA EXPERTISE, entreprise spécialisée en gestion de projets et solutions digitales.

## 🚀 Technologies

- **Next.js 14** (App Router)
- **React 18**
- **TypeScript**
- **Tailwind CSS**
- **GSAP** (animations)
- **Framer Motion**

## 📱 Features

- ✅ Design responsive (mobile-first)
- ✅ Navigation mobile avec burger menu
- ✅ 9 secteurs d'activité / 18 solutions digitales
- ✅ Page Formations avec 6 cours + formulaire d'inscription
- ✅ Blog / Ressources avec articles détaillés
- ✅ Section À propos avec fondateur
- ✅ Formulaires de contact fonctionnels
- ✅ Animations GSAP fluides
- ✅ Dark mode cyberpunk aesthetic

## 🎨 Design System

**ATAABA Design System:**
- Background: `#09090B` (zinc-950)
- Primary: `#22D3EE` (cyan-400)
- Palette: Zinc (zinc-100 → zinc-950)
- Typography: Inter (thin/light) + JetBrains Mono
- Style: Dark cyberpunk, spatial computing aesthetic

## 🏗️ Structure

```
src/
├── app/                 # Pages (App Router)
│   ├── page.tsx        # Homepage
│   ├── services/       # Services & secteurs
│   ├── formations/     # Formations ATAABA Academy
│   ├── ressources/     # Blog & insights
│   ├── about/          # À propos
│   └── contact/        # Contact
├── components/         # Composants React
├── data/              # Data structures (solutions, articles, formations)
└── styles/            # Global CSS

public/
├── logo-full.png      # Logo horizontal
├── logo-vertical.png  # Logo vertical
├── logo-symbol.png    # Symbole seul
└── founder.png        # Photo fondateur
```

## 🚦 Getting Started

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

Ouvrir [http://localhost:3000](http://localhost:3000)

## 📄 Pages

- **/** - Homepage (Hero, Stats, Approche, Secteurs, Projects, CTA)
- **/services** - 9 secteurs d'activité (cards cliquables)
- **/services/[slug]** - Détail secteur avec solutions
- **/formations** - ATAABA Academy (6 formations + inscription)
- **/ressources** - Blog (6 articles + newsletter)
- **/ressources/[id]** - Détail article
- **/about** - À propos (Mission, Vision, Fondateur, Stats)
- **/contact** - Formulaire de contact

## 📊 Données

### Solutions (19 total)
- Technologies: 5 solutions
- Expertise: 4 solutions  
- Entreprises & Projets: 4 solutions
- Agriculture: 1 solution
- Santé: 1 solution
- Éducation: 1 solution
- Environnement: 1 solution
- Immobilier: 1 solution
- Finances: 1 solution

### Formations
Le catalogue (sessions et formations) se gère depuis l'espace admin, onglet **Formations** : ajout, modification, affiche, ordre, inscriptions ouvertes / closes / formation masquée. Au premier lancement, la base est remplie avec les formations de `src/data/formations.ts` ; ce fichier ne sert ensuite que de secours si la base est injoignable. Les affiches envoyées depuis l'admin sont stockées en base (table `medias`) et servies par `/api/media/<id>`.

### Espace admin (`/admin`)
Accès par mot de passe (`ADMIN_PASSWORD`). Onglets :
- **Inscriptions** : chiffres clés, suivi (Nouveau → Contacté → Payé / Annulé), recherche, filtres, WhatsApp / appel, **export Excel** de la sélection
- **Messages** : messages de la page Contact (non lu, lu, répondu, archivé), réponse par e-mail ou WhatsApp
- **Demandes de démo** : demandes envoyées depuis le bouton « Demander une démo » des solutions (page `/demo`)
- **Formations** : gestion du catalogue (voir ci-dessus)
- **Paramètres** : état de la base et des notifications, e-mail de test

Toutes les tables (`inscriptions`, `messages`, `demandes_demo`, `catalogue_*`, `medias`) sont créées automatiquement.

### Variables d'environnement (hPanel → Node.js → Variables d'environnement)
- Base : hPanel → Bases de données → **Hostinger MySQL → Créer**. Le code accepte `DATABASE_URL=mysql://utilisateur:motdepasse@hote:3306/nom_base` ou des variables séparées `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` (préfixes `MYSQL_` / `DATABASE_` reconnus aussi)
- `ADMIN_PASSWORD` : mot de passe de l'espace admin (le changer déconnecte les sessions ouvertes)
- Notifications e-mail (facultatif) : `SMTP_HOST` (ex. `smtp.hostinger.com`), `SMTP_PORT` (465), `SMTP_USER`, `SMTP_PASSWORD`, `NOTIFY_EMAIL` (destinataires, séparés par des virgules), `SMTP_FROM` (facultatif)
- Sans base de données, le site fonctionne : formations d'origine affichées, inscription proposée par WhatsApp.

### Ressources (6 articles)
- S&E Bonnes Pratiques
- Systèmes d'Information
- Digitalisation
- Tableaux de Bord
- GAR
- Pilotage Stratégique

## 📱 Responsive

- Mobile: < 768px (burger menu, stack layouts)
- Tablet: 768px - 1024px (sidebar visible, adapted layouts)
- Desktop: > 1024px (full sidebar, GSAP animations)

## 🎯 Performance

- Images optimisées avec Next.js Image
- Lazy loading
- Priority loading (above fold)
- GSAP animations hardware-accelerated
- Code splitting automatique

## 📧 Contact

**ATAABA EXPERTISE**
- Email: contact@ataabaexpertise.com
- Téléphone: +221 78 751 72 72 / +221 76 806 88 87
- Adresse: Almadies 2, Rufisque, Dakar, Sénégal

## 👨‍💼 Fondateur

**Amadou Bamba CISS**
Fondateur & Expert Senior en Suivi-Évaluation et Systèmes d'Information
- 14+ années d'expérience
- 50+ projets complexes
- 100+ personnes formées
- 95% taux de satisfaction

---

**Développé avec ❤️ pour ATAABA EXPERTISE** 🚀

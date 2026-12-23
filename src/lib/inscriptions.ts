import 'server-only'
import type { RowDataPacket, ResultSetHeader } from 'mysql2/promise'
import { getPool } from './db'
import { loadPublicCatalogue } from './catalogue'
import { doublePartners, findFormation, isOpen, PROFILS, type Formation } from '@/data/formations'

export const STATUTS = ['nouveau', 'contacte', 'paye', 'annule'] as const
export type Statut = (typeof STATUTS)[number]
export const STATUT_LABELS: Record<Statut, string> = {
  nouveau: 'Nouveau',
  contacte: 'Contacté',
  paye: 'Payé',
  annule: 'Annulé',
}

export interface Inscription {
  id: number
  statut: Statut
  createdAt: Date
  nom: string
  prenoms: string
  telephone: string
  email: string | null
  formule: 'simple' | 'double'
  formation: string
  formationTitre: string
  formation2: string | null
  formation2Titre: string | null
  session: string
  profil: string | null
}

export interface InscriptionInput {
  nom: string
  prenoms: string
  telephone: string
  email?: string
  formule: 'simple' | 'double'
  formation: string
  formationTitre: string
  formation2?: string
  formation2Titre?: string
  session: string
  profil?: string
}

let tableReady: Promise<void> | null = null

/** Crée la table au premier usage : rien à faire à la main dans phpMyAdmin. */
function ensureTable() {
  tableReady ??= getPool()
    .query(
      `CREATE TABLE IF NOT EXISTS inscriptions (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        nom VARCHAR(100) NOT NULL,
        prenoms VARCHAR(150) NOT NULL,
        telephone VARCHAR(30) NOT NULL,
        email VARCHAR(160) NULL,
        formule ENUM('simple','double') NOT NULL DEFAULT 'simple',
        formation VARCHAR(80) NOT NULL,
        formation_titre VARCHAR(200) NOT NULL,
        formation2 VARCHAR(80) NULL,
        formation2_titre VARCHAR(200) NULL,
        session VARCHAR(30) NOT NULL,
        profil VARCHAR(80) NULL,
        statut ENUM('nouveau','contacte','paye','annule') NOT NULL DEFAULT 'nouveau',
        INDEX idx_formation (formation),
        INDEX idx_created (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
    )
    .then(async () => {
      // Base créée avant l'ajout du suivi : on ajoute la colonne « statut » si elle manque.
      const [cols] = await getPool().query<RowDataPacket[]>(
        `SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'inscriptions' AND COLUMN_NAME = 'statut'`
      )
      if (!cols.length) {
        await getPool().query(
          `ALTER TABLE inscriptions ADD COLUMN statut ENUM('nouveau','contacte','paye','annule') NOT NULL DEFAULT 'nouveau'`
        )
      }
      // Les sessions créées depuis l'admin peuvent avoir un identifiant plus long que 30 caractères.
      const [len] = await getPool().query<RowDataPacket[]>(
        `SELECT CHARACTER_MAXIMUM_LENGTH AS n FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'inscriptions' AND COLUMN_NAME = 'session'`
      )
      if (Number(len[0]?.n ?? 80) < 80) {
        await getPool().query(`ALTER TABLE inscriptions MODIFY session VARCHAR(80) NOT NULL`)
      }
    })
    .catch((err) => {
      tableReady = null
      throw err
    })
  return tableReady
}

const clean = (v: unknown, max: number) =>
  typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : ''

/** Valide et normalise les champs envoyés par le formulaire (formations du catalogue, inscriptions ouvertes). */
export async function validateInscription(body: Record<string, unknown>): Promise<{ data?: InscriptionInput; error?: string }> {
  const { formations } = await loadPublicCatalogue()
  const nom = clean(body.nom, 100)
  const prenoms = clean(body.prenoms, 150)
  const telephone = clean(body.telephone, 30)
  const email = clean(body.email, 160).toLowerCase()
  const formationSlug = clean(body.formation, 80)
  const formule = body.formule === 'double' ? 'double' : 'simple'
  const formation2Slug = clean(body.formation2, 80)
  const profil = clean(body.profil, 80)

  if (nom.length < 2) return { error: 'Indiquez votre nom.' }
  if (prenoms.length < 2) return { error: 'Indiquez votre ou vos prénom(s).' }
  if (telephone.replace(/\D/g, '').length < 7) return { error: 'Indiquez un numéro de téléphone valide.' }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "L'adresse email n'est pas valide." }
  const formation = findFormation(formations, formationSlug)
  if (!formation) return { error: 'Choisissez une formation.' }
  if (!isOpen(formation)) return { error: 'Les inscriptions à cette formation sont closes.' }
  if (profil && !PROFILS.includes(profil)) return { error: 'Profil invalide.' }

  let formation2: Formation | undefined
  if (formule === 'double') {
    const partners = doublePartners(formation, formations)
    if (!partners.length) return { error: "Le double programme n'est pas proposé pour cette formation." }
    formation2 = partners.find((p) => p.slug === formation2Slug)
    if (!formation2) return { error: 'Choisissez votre deuxième programme.' }
  }

  return {
    data: {
      nom,
      prenoms,
      telephone,
      email: email || undefined,
      formule,
      formation: formation.slug,
      formationTitre: formation.title,
      formation2: formation2?.slug,
      formation2Titre: formation2?.title,
      session: formation.session,
      profil: profil || undefined,
    },
  }
}

/** Enregistre une inscription. Une même personne (téléphone) inscrite au même choix n'est pas dupliquée. */
export async function createInscription(input: InscriptionInput): Promise<{ id: number; duplicate: boolean }> {
  await ensureTable()
  const pool = getPool()

  const [existing] = await pool.query<RowDataPacket[]>(
    `SELECT id FROM inscriptions WHERE telephone = ? AND formation = ? AND formule = ? AND (formation2 <=> ?) LIMIT 1`,
    [input.telephone, input.formation, input.formule, input.formation2 ?? null]
  )
  if (existing.length) return { id: existing[0].id as number, duplicate: true }

  const [res] = await pool.execute<ResultSetHeader>(
    `INSERT INTO inscriptions (nom, prenoms, telephone, email, formule, formation, formation_titre, formation2, formation2_titre, session, profil)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.nom,
      input.prenoms,
      input.telephone,
      input.email ?? null,
      input.formule,
      input.formation,
      input.formationTitre,
      input.formation2 ?? null,
      input.formation2Titre ?? null,
      input.session,
      input.profil ?? null,
    ]
  )
  return { id: res.insertId, duplicate: false }
}

export async function listInscriptions(filter?: { formation?: string }): Promise<Inscription[]> {
  await ensureTable()
  const where: string[] = []
  const params: unknown[] = []
  if (filter?.formation) {
    where.push('(formation = ? OR formation2 = ?)')
    params.push(filter.formation, filter.formation)
  }
  const [rows] = await getPool().query<RowDataPacket[]>(
    `SELECT * FROM inscriptions ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY created_at DESC, id DESC LIMIT 5000`,
    params
  )
  return rows.map((r) => ({
    id: r.id,
    statut: (STATUTS as readonly string[]).includes(r.statut) ? (r.statut as Statut) : 'nouveau',
    createdAt: new Date(r.created_at),
    nom: r.nom,
    prenoms: r.prenoms,
    telephone: r.telephone,
    email: r.email,
    formule: r.formule,
    formation: r.formation,
    formationTitre: r.formation_titre,
    formation2: r.formation2,
    formation2Titre: r.formation2_titre,
    session: r.session,
    profil: r.profil,
  }))
}

export async function setStatut(id: number, statut: Statut) {
  if (!STATUTS.includes(statut)) return
  await ensureTable()
  await getPool().execute('UPDATE inscriptions SET statut = ? WHERE id = ?', [statut, id])
}

/** Recherche et filtres de l'espace admin (appliqués aussi à l'export Excel). */
export interface AdminFilter {
  formation?: string
  formule?: 'simple' | 'double'
  statut?: Statut
  q?: string
}

export function parseAdminFilter(params: Record<string, string | string[] | undefined>, validSlugs: string[]): AdminFilter {
  const one = (k: string) => (Array.isArray(params[k]) ? params[k]![0] : (params[k] as string | undefined))
  const formation = one('formation')
  const formule = one('formule')
  const statut = one('statut')
  const q = one('q')?.trim().slice(0, 80)
  return {
    formation: formation && validSlugs.includes(formation) ? formation : undefined,
    formule: formule === 'simple' || formule === 'double' ? formule : undefined,
    statut: statut && (STATUTS as readonly string[]).includes(statut) ? (statut as Statut) : undefined,
    q: q || undefined,
  }
}

const fold = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export function applyAdminFilter(rows: Inscription[], f: AdminFilter) {
  const q = f.q ? fold(f.q) : ''
  const qDigits = f.q ? f.q.replace(/\D/g, '') : ''
  return rows.filter((r) => {
    if (f.formation && r.formation !== f.formation && r.formation2 !== f.formation) return false
    if (f.formule && r.formule !== f.formule) return false
    if (f.statut && r.statut !== f.statut) return false
    if (q) {
      const text = fold(`${r.nom} ${r.prenoms} ${r.email ?? ''}`)
      const phoneHit = qDigits.length >= 3 && r.telephone.replace(/\D/g, '').includes(qDigits)
      if (!text.includes(q) && !phoneHit) return false
    }
    return true
  })
}

export async function countNewInscriptions() {
  await ensureTable()
  const [rows] = await getPool().query<RowDataPacket[]>(`SELECT COUNT(*) AS n FROM inscriptions WHERE statut = 'nouveau'`)
  return Number(rows[0]?.n ?? 0)
}

/** Nombre d'inscrits (hors annulés) par formation, un double programme comptant dans ses deux formations. */
export async function countByFormation() {
  await ensureTable()
  const [rows] = await getPool().query<RowDataPacket[]>(
    `SELECT slug, COUNT(*) AS n FROM (
       SELECT formation AS slug FROM inscriptions WHERE statut <> 'annule'
       UNION ALL SELECT formation2 FROM inscriptions WHERE statut <> 'annule' AND formation2 IS NOT NULL
     ) t GROUP BY slug`
  )
  return new Map(rows.map((r) => [r.slug as string, Number(r.n)]))
}

export async function deleteInscription(id: number) {
  await ensureTable()
  await getPool().execute('DELETE FROM inscriptions WHERE id = ?', [id])
}

export function formatDateDakar(d: Date) {
  return d.toLocaleString('fr-FR', {
    timeZone: 'Africa/Dakar',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

import 'server-only'
import type { RowDataPacket, ResultSetHeader } from 'mysql2/promise'
import { getPool } from './db'
import { doublePartners, getFormationBySlug, PROFILS } from '@/data/formations'

export interface Inscription {
  id: number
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
  formation2?: string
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
        INDEX idx_formation (formation),
        INDEX idx_created (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
    )
    .then(() => undefined)
    .catch((err) => {
      tableReady = null
      throw err
    })
  return tableReady
}

const clean = (v: unknown, max: number) =>
  typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : ''

/** Valide et normalise les champs envoyés par le formulaire. */
export function validateInscription(body: Record<string, unknown>): { data?: InscriptionInput; error?: string } {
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
  const formation = getFormationBySlug(formationSlug)
  if (!formation) return { error: 'Choisissez une formation.' }
  if (profil && !PROFILS.includes(profil)) return { error: 'Profil invalide.' }

  if (formule === 'double') {
    const partners = doublePartners(formation)
    if (!partners.length) return { error: "Le double programme n'est pas proposé pour cette formation." }
    if (!partners.some((p) => p.slug === formation2Slug)) return { error: 'Choisissez votre deuxième programme.' }
  }

  return {
    data: {
      nom,
      prenoms,
      telephone,
      email: email || undefined,
      formule,
      formation: formation.slug,
      formation2: formule === 'double' ? formation2Slug : undefined,
      profil: profil || undefined,
    },
  }
}

/** Enregistre une inscription. Une même personne (téléphone) inscrite au même choix n'est pas dupliquée. */
export async function createInscription(input: InscriptionInput): Promise<{ id: number; duplicate: boolean }> {
  await ensureTable()
  const pool = getPool()
  const f = getFormationBySlug(input.formation)!
  const f2 = input.formation2 ? getFormationBySlug(input.formation2) : undefined

  const [existing] = await pool.query<RowDataPacket[]>(
    `SELECT id FROM inscriptions WHERE telephone = ? AND formation = ? AND formule = ? AND (formation2 <=> ?) LIMIT 1`,
    [input.telephone, f.slug, input.formule, f2?.slug ?? null]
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
      f.slug,
      f.title,
      f2?.slug ?? null,
      f2?.title ?? null,
      f.session,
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

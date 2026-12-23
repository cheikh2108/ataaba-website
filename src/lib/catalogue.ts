import 'server-only'
import { cache } from 'react'
import type { RowDataPacket } from 'mysql2'
import { getPool, isDatabaseConfigured } from './db'
import {
  defaultFormations,
  defaultSessions,
  FORMATION_ICONS,
  FORMATION_STATUTS,
  type Formation,
  type FormationSession,
  type FormationStatut,
  type ProgrammeModule,
} from '@/data/formations'

// Catalogue des formations, modifiable depuis l'espace admin (/admin/formations).
// Au premier lancement, la base est remplie avec les formations de src/data/formations.ts.
// Sans base de données (ou en cas de panne), le site affiche ces valeurs par défaut.

export interface Catalogue {
  sessions: FormationSession[]
  formations: Formation[]
  /** 'base' quand les données viennent de MySQL, 'defaut' sinon */
  source: 'base' | 'defaut'
}

const DEFAULT: Catalogue = { sessions: defaultSessions, formations: defaultFormations, source: 'defaut' }

let ready: Promise<void> | null = null
function ensureTables() {
  if (!ready) {
    ready = (async () => {
      const pool = getPool()
      await pool.query(
        `CREATE TABLE IF NOT EXISTS catalogue_sessions (
          id VARCHAR(80) PRIMARY KEY,
          position INT NOT NULL DEFAULT 0,
          data LONGTEXT NOT NULL,
          updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
      )
      await pool.query(
        `CREATE TABLE IF NOT EXISTS catalogue_formations (
          slug VARCHAR(80) PRIMARY KEY,
          position INT NOT NULL DEFAULT 0,
          data LONGTEXT NOT NULL,
          updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
      )
      await pool.query(
        `CREATE TABLE IF NOT EXISTS catalogue_meta (k VARCHAR(40) PRIMARY KEY, v VARCHAR(255) NOT NULL) DEFAULT CHARSET=utf8mb4`
      )
      const [seeded] = await pool.query<RowDataPacket[]>(`SELECT v FROM catalogue_meta WHERE k = 'seeded'`)
      if (!seeded.length) {
        const conn = await pool.getConnection()
        try {
          await conn.beginTransaction()
          for (const [i, s] of defaultSessions.entries()) {
            await conn.execute(`INSERT IGNORE INTO catalogue_sessions (id, position, data) VALUES (?, ?, ?)`, [s.id, i * 10, sessionJson(s)])
          }
          for (const [i, f] of defaultFormations.entries()) {
            await conn.execute(`INSERT IGNORE INTO catalogue_formations (slug, position, data) VALUES (?, ?, ?)`, [f.slug, i * 10, formationJson(f)])
          }
          await conn.execute(`INSERT IGNORE INTO catalogue_meta (k, v) VALUES ('seeded', ?)`, [new Date().toISOString()])
          await conn.commit()
        } catch (err) {
          await conn.rollback()
          throw err
        } finally {
          conn.release()
        }
      }
    })().catch((err) => {
      ready = null
      throw err
    })
  }
  return ready
}

const sessionJson = ({ id: _id, ...rest }: FormationSession) => JSON.stringify(rest)
const formationJson = ({ slug: _slug, ...rest }: Formation) => JSON.stringify(rest)

/** Catalogue complet (formations masquées comprises), mis en cache le temps d'une requête. */
export const loadCatalogue = cache(async (): Promise<Catalogue> => {
  if (!isDatabaseConfigured()) return DEFAULT
  try {
    await ensureTables()
    const pool = getPool()
    const [srows] = await pool.query<RowDataPacket[]>(`SELECT id, data FROM catalogue_sessions ORDER BY position, id`)
    const [frows] = await pool.query<RowDataPacket[]>(`SELECT slug, data FROM catalogue_formations ORDER BY position, slug`)
    return {
      sessions: srows.map((r) => ({ ...JSON.parse(r.data), id: r.id })),
      formations: frows.map((r) => ({ ...JSON.parse(r.data), slug: r.slug })),
      source: 'base',
    }
  } catch (err) {
    console.error('[catalogue] lecture impossible, formations par défaut utilisées', err)
    ready = null // nouvel essai de création des tables à la prochaine requête
    return DEFAULT
  }
})

/** Ce que voient les visiteurs : sans formations ni sessions masquées, sans sessions vides. */
export const loadPublicCatalogue = cache(async (): Promise<Catalogue> => {
  const c = await loadCatalogue()
  const visibleSessions = new Set(c.sessions.filter((s) => !s.masquee).map((s) => s.id))
  const formations = c.formations.filter((f) => f.statut !== 'masquee' && visibleSessions.has(f.session))
  const sessions = c.sessions.filter((s) => visibleSessions.has(s.id) && formations.some((f) => f.session === s.id))
  return { ...c, sessions, formations }
})

// ── Modifications (espace admin) ────────────────────────────────────────────

async function nextPosition(table: 'catalogue_sessions' | 'catalogue_formations') {
  const [rows] = await getPool().query<RowDataPacket[]>(`SELECT COALESCE(MAX(position), 0) AS p FROM ${table}`)
  return Number(rows[0]?.p ?? 0) + 10
}

export async function saveFormation(f: Formation, isNew: boolean) {
  await ensureTables()
  const pool = getPool()
  if (isNew) {
    const [exists] = await pool.query<RowDataPacket[]>(`SELECT slug FROM catalogue_formations WHERE slug = ?`, [f.slug])
    if (exists.length) throw new UserError(`Une formation utilise déjà l’adresse « ${f.slug} ». Changez le titre ou l’adresse.`)
    await pool.execute(`INSERT INTO catalogue_formations (slug, position, data) VALUES (?, ?, ?)`, [
      f.slug,
      await nextPosition('catalogue_formations'),
      formationJson(f),
    ])
  } else {
    await pool.execute(`UPDATE catalogue_formations SET data = ? WHERE slug = ?`, [formationJson(f), f.slug])
  }
}

export async function setFormationStatut(slug: string, statut: FormationStatut) {
  const c = await loadCatalogue()
  const f = c.formations.find((x) => x.slug === slug)
  if (!f || c.source !== 'base') return
  await saveFormation({ ...f, statut }, false)
}

export async function deleteFormation(slug: string) {
  await ensureTables()
  await getPool().execute(`DELETE FROM catalogue_formations WHERE slug = ?`, [slug])
}

/** Déplace une formation d'un cran dans sa session (dir = -1 vers le haut, 1 vers le bas). */
export async function moveFormation(slug: string, dir: -1 | 1) {
  await ensureTables()
  const pool = getPool()
  const [rows] = await pool.query<RowDataPacket[]>(`SELECT slug, data FROM catalogue_formations ORDER BY position, slug`)
  const order = rows.map((r) => ({ slug: r.slug as string, session: JSON.parse(r.data).session as string }))
  const i = order.findIndex((x) => x.slug === slug)
  if (i < 0) return
  let j = i + dir
  while (j >= 0 && j < order.length && order[j].session !== order[i].session) j += dir
  if (j < 0 || j >= order.length) return
  ;[order[i], order[j]] = [order[j], order[i]]
  for (const [k, x] of order.entries()) await pool.execute(`UPDATE catalogue_formations SET position = ? WHERE slug = ?`, [k * 10, x.slug])
}

export async function saveSession(s: FormationSession, isNew: boolean) {
  await ensureTables()
  const pool = getPool()
  if (isNew) {
    const [exists] = await pool.query<RowDataPacket[]>(`SELECT id FROM catalogue_sessions WHERE id = ?`, [s.id])
    if (exists.length) throw new UserError('Une session porte déjà ce nom.')
    await pool.execute(`INSERT INTO catalogue_sessions (id, position, data) VALUES (?, ?, ?)`, [s.id, await nextPosition('catalogue_sessions'), sessionJson(s)])
  } else {
    await pool.execute(`UPDATE catalogue_sessions SET data = ? WHERE id = ?`, [sessionJson(s), s.id])
  }
}

export async function deleteSession(id: string) {
  const c = await loadCatalogue()
  if (c.formations.some((f) => f.session === id)) throw new UserError('Déplacez ou supprimez d’abord les formations de cette session.')
  await getPool().execute(`DELETE FROM catalogue_sessions WHERE id = ?`, [id])
}

export async function moveSession(id: string, dir: -1 | 1) {
  await ensureTables()
  const pool = getPool()
  const [rows] = await pool.query<RowDataPacket[]>(`SELECT id FROM catalogue_sessions ORDER BY position, id`)
  const order = rows.map((r) => r.id as string)
  const i = order.indexOf(id)
  const j = i + dir
  if (i < 0 || j < 0 || j >= order.length) return
  ;[order[i], order[j]] = [order[j], order[i]]
  for (const [k, x] of order.entries()) await pool.execute(`UPDATE catalogue_sessions SET position = ? WHERE id = ?`, [k * 10, x])
}

// ── Lecture des formulaires de l'admin ──────────────────────────────────────

/** Erreur à afficher telle quelle à l'administrateur. */
export class UserError extends Error {}

export function slugify(text: string) {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' et ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70)
    .replace(/-+$/g, '')
}

const str = (fd: FormData, k: string, max = 300) => String(fd.get(k) ?? '').replace(/\s+/g, ' ').trim().slice(0, max)
const money = (fd: FormData, k: string) => {
  const digits = String(fd.get(k) ?? '').replace(/\D/g, '')
  return digits ? Number(digits) : NaN
}

/** Programme saisi en texte : une ligne par point, « # Titre » commence un module. */
export function programmeFromText(text: string): ProgrammeModule[] {
  const modules: ProgrammeModule[] = []
  let current: ProgrammeModule | null = null
  for (const raw of text.replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.trim()
    if (!line) continue
    if (line.startsWith('#')) {
      current = { title: line.replace(/^#+\s*/, '').slice(0, 160), items: [] }
      modules.push(current)
    } else {
      if (!current) {
        current = { items: [] }
        modules.push(current)
      }
      current.items.push(line.replace(/^[-•*–]\s*/, '').slice(0, 240))
    }
  }
  return modules.filter((m) => m.items.length || m.title)
}

export function programmeToText(modules: ProgrammeModule[]) {
  return modules.map((m) => [m.title ? `# ${m.title}` : '', ...m.items].filter(Boolean).join('\n')).join('\n\n')
}

export function formationFromForm(fd: FormData, ctx: { existing?: Formation; sessions: FormationSession[]; poster?: string }) {
  const title = str(fd, 'title', 160)
  if (title.length < 3) throw new UserError('Le titre est obligatoire.')
  const slug = ctx.existing?.slug ?? (slugify(str(fd, 'slug', 80) || title) || '')
  if (!slug) throw new UserError('Adresse de la page invalide.')
  const session = str(fd, 'session', 80)
  if (!ctx.sessions.some((s) => s.id === session)) throw new UserError('Choisissez une session.')
  const tagline = str(fd, 'tagline', 300)
  if (!tagline) throw new UserError('Ajoutez une phrase d’accroche.')
  const duration = str(fd, 'duration', 80)
  if (!duration) throw new UserError('Indiquez la durée.')
  const registrationFee = money(fd, 'registrationFee')
  const monthlyFee = money(fd, 'monthlyFee')
  if (Number.isNaN(registrationFee) || Number.isNaN(monthlyFee)) throw new UserError('Indiquez les frais d’inscription et la mensualité (en FCFA).')
  const startDate = str(fd, 'startDate', 10)
  if (startDate && !/^\d{4}-\d{2}-\d{2}$/.test(startDate)) throw new UserError('Date de démarrage invalide.')

  let doubleOffer: Formation['doubleOffer']
  if (fd.get('doubleEnabled')) {
    const r = money(fd, 'doubleRegistrationFee')
    const m = money(fd, 'doubleMonthlyFee')
    if (Number.isNaN(r) || Number.isNaN(m)) throw new UserError('Indiquez les tarifs du double programme.')
    doubleOffer = { registrationFee: r, monthlyFee: m }
  }

  const programme = programmeFromText(String(fd.get('programme') ?? '').slice(0, 8000))
  if (!programme.length) throw new UserError('Ajoutez au moins un point au programme.')

  const trainerName = str(fd, 'trainerName', 160)
  const statut = str(fd, 'statut', 20) as FormationStatut
  const icon = str(fd, 'icon', 80)
  const poster = ctx.poster ?? ctx.existing?.poster
  if (!poster) throw new UserError('Ajoutez l’affiche de la formation.')

  const f: Formation = {
    slug,
    title,
    category: str(fd, 'category', 60) || 'Formation',
    session,
    statut: FORMATION_STATUTS.includes(statut) ? statut : 'ouverte',
    tagline,
    startDate: startDate || null,
    duration,
    format: str(fd, 'format', 120) || undefined,
    registrationFee,
    monthlyFee,
    registrationLabel: str(fd, 'registrationLabel', 60) || undefined,
    programme,
    trainer: trainerName ? { name: trainerName, role: str(fd, 'trainerRole', 200) } : undefined,
    bonus: str(fd, 'bonus', 160),
    location: str(fd, 'location', 120) || undefined,
    doubleOffer,
    limitedSeats: Boolean(fd.get('limitedSeats')),
    poster,
    icon: FORMATION_ICONS.some(([i]) => i === icon) ? icon : ctx.existing?.icon ?? FORMATION_ICONS[0][0],
  }
  return f
}

export function sessionFromForm(fd: FormData, ctx: { existing?: FormationSession; poster?: string | null }) {
  const title = str(fd, 'title', 160)
  if (title.length < 3) throw new UserError('Le titre de la session est obligatoire.')
  const id = ctx.existing?.id ?? slugify(title)
  if (!id) throw new UserError('Titre de session invalide.')
  const s: FormationSession = {
    id,
    title,
    subtitle: str(fd, 'subtitle', 600),
    poster: ctx.poster === null ? undefined : ctx.poster ?? ctx.existing?.poster,
    masquee: Boolean(fd.get('masquee')) || undefined,
  }
  return s
}

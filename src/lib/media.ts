import 'server-only'
import type { ResultSetHeader, RowDataPacket } from 'mysql2'
import { getPool } from './db'
import { UserError } from './catalogue'

// Affiches envoyées depuis l'admin. Elles sont gardées en base (et non dans public/)
// car les fichiers ajoutés après le déploiement ne sont pas servis par Next.js et
// seraient effacés au prochain déploiement Hostinger.

const MAX_BYTES = 5 * 1024 * 1024
const TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }

let ready: Promise<void> | null = null
function ensureTable() {
  if (!ready) {
    ready = getPool()
      .query(
        `CREATE TABLE IF NOT EXISTS medias (
          id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
          created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          mime VARCHAR(40) NOT NULL,
          taille INT UNSIGNED NOT NULL,
          donnees MEDIUMBLOB NOT NULL
        )`
      )
      .then(() => undefined)
      .catch((err) => {
        ready = null
        throw err
      })
  }
  return ready
}

/** Fichier image valide envoyé dans le formulaire, ou null si le champ est vide. */
export function imageFromForm(fd: FormData, field: string): File | null {
  const file = fd.get(field)
  if (!file || typeof file === 'string' || file.size === 0) return null
  if (!TYPES[file.type]) throw new UserError('L’affiche doit être une image JPG, PNG ou WebP.')
  if (file.size > MAX_BYTES) throw new UserError('L’affiche est trop lourde (5 Mo maximum).')
  return file
}

/** Enregistre l'image et renvoie son adresse publique (/api/media/<id>). */
export async function saveImage(file: File) {
  await ensureTable()
  const data = Buffer.from(await file.arrayBuffer())
  const [res] = await getPool().execute<ResultSetHeader>(`INSERT INTO medias (mime, taille, donnees) VALUES (?, ?, ?)`, [file.type, data.length, data])
  return `/api/media/${res.insertId}`
}

export async function getMedia(id: number) {
  await ensureTable()
  const [rows] = await getPool().query<RowDataPacket[]>(`SELECT mime, donnees FROM medias WHERE id = ?`, [id])
  return rows[0] ? { mime: rows[0].mime as string, data: rows[0].donnees as Buffer } : null
}

/** Supprime une image envoyée depuis l'admin (les images d'origine dans public/ ne sont pas touchées). */
export async function deleteMediaByUrl(url: string | undefined) {
  const m = url?.match(/^\/api\/media\/(\d+)$/)
  if (!m) return
  await ensureTable()
  await getPool().execute(`DELETE FROM medias WHERE id = ?`, [Number(m[1])])
}

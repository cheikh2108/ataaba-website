import 'server-only'
import type { ResultSetHeader, RowDataPacket } from 'mysql2'
import { getPool } from './db'
import { cleanMultiline, cleanText, EMAIL_RE } from './rate-limit'

// Messages envoyés depuis la page Contact du site.

export const MESSAGE_STATUTS = ['nouveau', 'lu', 'repondu', 'archive'] as const
export type MessageStatut = (typeof MESSAGE_STATUTS)[number]
export const MESSAGE_STATUT_LABELS: Record<MessageStatut, string> = {
  nouveau: 'Non lu',
  lu: 'Lu',
  repondu: 'Répondu',
  archive: 'Archivé',
}

export interface ContactMessage {
  id: number
  createdAt: Date
  nom: string
  email: string
  telephone: string | null
  entreprise: string | null
  message: string
  statut: MessageStatut
}

export interface MessageInput {
  nom: string
  email: string
  telephone: string
  entreprise: string
  message: string
}

let ready: Promise<void> | null = null
function ensureTable() {
  if (!ready) {
    ready = getPool()
      .query(
        `CREATE TABLE IF NOT EXISTS messages (
          id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
          created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          nom VARCHAR(160) NOT NULL,
          email VARCHAR(160) NOT NULL,
          telephone VARCHAR(40) NULL,
          entreprise VARCHAR(160) NULL,
          message TEXT NOT NULL,
          statut ENUM('nouveau','lu','repondu','archive') NOT NULL DEFAULT 'nouveau',
          INDEX idx_statut (statut),
          INDEX idx_created (created_at)
        ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
      )
      .then(() => undefined)
      .catch((err) => {
        ready = null
        throw err
      })
  }
  return ready
}

export function validateMessage(body: Record<string, unknown>): { data?: MessageInput; error?: string } {
  const data: MessageInput = {
    nom: cleanText(body.nom ?? body.name, 160),
    email: cleanText(body.email, 160).toLowerCase(),
    telephone: cleanText(body.telephone ?? body.phone, 40),
    entreprise: cleanText(body.entreprise ?? body.company, 160),
    message: cleanMultiline(body.message, 5000),
  }
  if (data.nom.length < 2) return { error: 'Indiquez votre nom.' }
  if (!EMAIL_RE.test(data.email)) return { error: 'Adresse e-mail invalide.' }
  if (data.message.length < 5) return { error: 'Écrivez votre message.' }
  return { data }
}

export async function createMessage(input: MessageInput) {
  await ensureTable()
  const [res] = await getPool().execute<ResultSetHeader>(
    `INSERT INTO messages (nom, email, telephone, entreprise, message) VALUES (?, ?, ?, ?, ?)`,
    [input.nom, input.email, input.telephone || null, input.entreprise || null, input.message]
  )
  return res.insertId
}

export async function listMessages(): Promise<ContactMessage[]> {
  await ensureTable()
  const [rows] = await getPool().query<RowDataPacket[]>(`SELECT * FROM messages ORDER BY created_at DESC, id DESC LIMIT 2000`)
  return rows.map((r) => ({
    id: r.id,
    createdAt: new Date(r.created_at),
    nom: r.nom,
    email: r.email,
    telephone: r.telephone,
    entreprise: r.entreprise,
    message: r.message,
    statut: r.statut,
  }))
}

export async function setMessageStatut(id: number, statut: MessageStatut) {
  await ensureTable()
  await getPool().execute(`UPDATE messages SET statut = ? WHERE id = ?`, [statut, id])
}

export async function deleteMessage(id: number) {
  await ensureTable()
  await getPool().execute(`DELETE FROM messages WHERE id = ?`, [id])
}

export async function countNewMessages() {
  await ensureTable()
  const [rows] = await getPool().query<RowDataPacket[]>(`SELECT COUNT(*) AS n FROM messages WHERE statut = 'nouveau'`)
  return Number(rows[0]?.n ?? 0)
}

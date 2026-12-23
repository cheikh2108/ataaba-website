import 'server-only'
import type { ResultSetHeader, RowDataPacket } from 'mysql2'
import { getPool } from './db'
import { cleanMultiline, cleanText, EMAIL_RE, isPhone } from './rate-limit'
import { findSolution } from '@/data/solutions'

// Demandes de démonstration des solutions ATAABA (PLANORA 360, SatisClient, SALIHA HEALTH…).

export const DEMO_STATUTS = ['nouveau', 'planifie', 'fait', 'annule'] as const
export type DemoStatut = (typeof DEMO_STATUTS)[number]
export const DEMO_STATUT_LABELS: Record<DemoStatut, string> = {
  nouveau: 'Nouvelle',
  planifie: 'Démo planifiée',
  fait: 'Démo faite',
  annule: 'Annulée',
}

export interface DemoRequest {
  id: number
  createdAt: Date
  solution: string
  solutionNom: string
  nom: string
  fonction: string | null
  organisation: string
  email: string
  telephone: string
  message: string | null
  statut: DemoStatut
}

export interface DemoInput {
  solution: string
  solutionNom: string
  nom: string
  fonction: string
  organisation: string
  email: string
  telephone: string
  message: string
}

let ready: Promise<void> | null = null
function ensureTable() {
  if (!ready) {
    ready = getPool()
      .query(
        `CREATE TABLE IF NOT EXISTS demandes_demo (
          id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
          created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          solution VARCHAR(60) NOT NULL,
          solution_nom VARCHAR(120) NOT NULL,
          nom VARCHAR(160) NOT NULL,
          fonction VARCHAR(120) NULL,
          organisation VARCHAR(160) NOT NULL,
          email VARCHAR(160) NOT NULL,
          telephone VARCHAR(40) NOT NULL,
          message TEXT NULL,
          statut ENUM('nouveau','planifie','fait','annule') NOT NULL DEFAULT 'nouveau',
          INDEX idx_statut (statut),
          INDEX idx_solution (solution)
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

export function validateDemo(body: Record<string, unknown>): { data?: DemoInput; error?: string } {
  const solutionId = cleanText(body.solution, 60)
  const solution = solutionId ? findSolution(solutionId) : undefined
  if (solutionId && !solution) return { error: 'Solution inconnue.' }
  const data: DemoInput = {
    solution: solution?.id ?? 'autre',
    solutionNom: solution?.name ?? 'À définir',
    nom: cleanText(body.nom, 160),
    fonction: cleanText(body.fonction, 120),
    organisation: cleanText(body.organisation, 160),
    email: cleanText(body.email, 160).toLowerCase(),
    telephone: cleanText(body.telephone, 40),
    message: cleanMultiline(body.message, 3000),
  }
  if (data.nom.length < 2) return { error: 'Indiquez votre nom.' }
  if (data.organisation.length < 2) return { error: 'Indiquez votre structure.' }
  if (!EMAIL_RE.test(data.email)) return { error: 'Adresse e-mail invalide.' }
  if (!isPhone(data.telephone)) return { error: 'Numéro de téléphone invalide.' }
  return { data }
}

export async function createDemo(input: DemoInput) {
  await ensureTable()
  const [res] = await getPool().execute<ResultSetHeader>(
    `INSERT INTO demandes_demo (solution, solution_nom, nom, fonction, organisation, email, telephone, message) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [input.solution, input.solutionNom, input.nom, input.fonction || null, input.organisation, input.email, input.telephone, input.message || null]
  )
  return res.insertId
}

export async function listDemos(): Promise<DemoRequest[]> {
  await ensureTable()
  const [rows] = await getPool().query<RowDataPacket[]>(`SELECT * FROM demandes_demo ORDER BY created_at DESC, id DESC LIMIT 2000`)
  return rows.map((r) => ({
    id: r.id,
    createdAt: new Date(r.created_at),
    solution: r.solution,
    solutionNom: r.solution_nom,
    nom: r.nom,
    fonction: r.fonction,
    organisation: r.organisation,
    email: r.email,
    telephone: r.telephone,
    message: r.message,
    statut: r.statut,
  }))
}

export async function setDemoStatut(id: number, statut: DemoStatut) {
  await ensureTable()
  await getPool().execute(`UPDATE demandes_demo SET statut = ? WHERE id = ?`, [statut, id])
}

export async function deleteDemo(id: number) {
  await ensureTable()
  await getPool().execute(`DELETE FROM demandes_demo WHERE id = ?`, [id])
}

export async function countNewDemos() {
  await ensureTable()
  const [rows] = await getPool().query<RowDataPacket[]>(`SELECT COUNT(*) AS n FROM demandes_demo WHERE statut = 'nouveau'`)
  return Number(rows[0]?.n ?? 0)
}

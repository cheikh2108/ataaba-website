import 'server-only'
import mysql from 'mysql2/promise'

// Connexion MySQL (base « Hostinger MySQL » créée dans hPanel).
// Deux formats acceptés, selon les variables d'environnement que Hostinger ajoute :
//   - une URL : DATABASE_URL (ou MYSQL_URL) = mysql://utilisateur:motdepasse@hote:3306/nom_base
//   - des variables séparées : DB_HOST, DB_PORT, DB_USER (ou DB_USERNAME), DB_PASSWORD, DB_NAME (ou DB_DATABASE)
//     (les préfixes MYSQL_ et DATABASE_ sont aussi reconnus : MYSQL_HOST, DATABASE_HOST, etc.)
let pool: mysql.Pool | null = null

const env = (...names: string[]) => names.map((n) => process.env[n]).find((v) => v !== undefined && v !== '')
const PREFIXES = ['DB_', 'MYSQL_', 'DATABASE_']
const pick = (...suffixes: string[]) => env(...PREFIXES.flatMap((p) => suffixes.map((s) => p + s)))

function connectionUrl() {
  return env('DATABASE_URL', 'MYSQL_URL', 'DB_URL')
}

function connectionParts() {
  const host = pick('HOST')
  const user = pick('USER', 'USERNAME')
  const database = pick('NAME', 'DATABASE')
  if (!host || !user || !database) return null
  return { host, user, database, password: pick('PASSWORD', 'PASS') ?? '', port: Number(pick('PORT') ?? 3306) }
}

export function isDatabaseConfigured() {
  return Boolean(connectionUrl() || connectionParts())
}

export function getPool() {
  if (pool) return pool
  const common = { connectionLimit: 5, charset: 'utf8mb4', timezone: 'Z' } as const
  const url = connectionUrl()
  const parts = url ? null : connectionParts()
  if (!url && !parts) throw new Error('Base de données non configurée (DATABASE_URL ou DB_HOST/DB_USER/DB_NAME)')
  pool = url ? mysql.createPool({ uri: url, ...common }) : mysql.createPool({ ...parts!, ...common })
  return pool
}

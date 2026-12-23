import 'server-only'
import mysql from 'mysql2/promise'

// Connexion MySQL (base créée dans hPanel Hostinger).
// Variable d'environnement : DATABASE_URL=mysql://utilisateur:motdepasse@hote:3306/nom_base
let pool: mysql.Pool | null = null

export function isDatabaseConfigured() {
  return Boolean(process.env.DATABASE_URL)
}

export function getPool() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL manquante')
  if (!pool) {
    pool = mysql.createPool({
      uri: process.env.DATABASE_URL,
      connectionLimit: 5,
      charset: 'utf8mb4',
      timezone: 'Z',
    })
  }
  return pool
}

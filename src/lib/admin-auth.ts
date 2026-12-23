import 'server-only'
import { createHash, createHmac, timingSafeEqual } from 'crypto'
import { cookies } from 'next/headers'

// Espace admin protégé par un mot de passe unique.
// Variable d'environnement : ADMIN_PASSWORD (changer le mot de passe déconnecte toutes les sessions).
export const ADMIN_COOKIE = 'ataaba_admin'
const SESSION_HOURS = 12

function secretKey() {
  const pwd = process.env.ADMIN_PASSWORD
  if (!pwd) return null
  return createHash('sha256').update(`ataaba-admin|${pwd}`).digest()
}

function sign(payload: string, key: Buffer) {
  return createHmac('sha256', key).update(payload).digest('base64url')
}

function safeEqual(a: string, b: string) {
  const ba = Buffer.from(a)
  const bb = Buffer.from(b)
  return ba.length === bb.length && timingSafeEqual(ba, bb)
}

export function isAdminConfigured() {
  return Boolean(process.env.ADMIN_PASSWORD)
}

export function checkPassword(candidate: string) {
  const pwd = process.env.ADMIN_PASSWORD
  if (!pwd || !candidate) return false
  const a = createHash('sha256').update(candidate).digest()
  const b = createHash('sha256').update(pwd).digest()
  return timingSafeEqual(a, b)
}

export function createSessionToken() {
  const key = secretKey()
  if (!key) throw new Error('ADMIN_PASSWORD manquant')
  const exp = String(Date.now() + SESSION_HOURS * 3600 * 1000)
  return { value: `${exp}.${sign(exp, key)}`, maxAge: SESSION_HOURS * 3600 }
}

export function isValidSession(token: string | undefined) {
  const key = secretKey()
  if (!key || !token) return false
  const [exp, sig] = token.split('.')
  if (!exp || !sig || !/^\d+$/.test(exp) || Number(exp) < Date.now()) return false
  return safeEqual(sig, sign(exp, key))
}

export function isAdmin() {
  return isValidSession(cookies().get(ADMIN_COOKIE)?.value)
}

// Limite les essais de mot de passe : 10 par quart d'heure et par adresse IP.
const attempts = new Map<string, number[]>()
export function tooManyLoginAttempts(ip: string) {
  const now = Date.now()
  const recent = (attempts.get(ip) ?? []).filter((t) => now - t < 15 * 60 * 1000)
  recent.push(now)
  attempts.set(ip, recent)
  if (attempts.size > 2000) attempts.clear()
  return recent.length > 10
}

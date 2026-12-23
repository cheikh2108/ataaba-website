import 'server-only'

// Limite simple en mémoire, par adresse IP et par formulaire (inscriptions, contact, démo).
const buckets = new Map<string, Map<string, number[]>>()

export function clientIp(req: Request) {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'inconnu'
}

/** Renvoie true si l'IP a dépassé `max` envois sur la fenêtre `windowMs` pour ce formulaire. */
export function tooManyRequests(bucket: string, ip: string, max = 8, windowMs = 10 * 60 * 1000) {
  let hits = buckets.get(bucket)
  if (!hits) buckets.set(bucket, (hits = new Map()))
  const now = Date.now()
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < windowMs)
  recent.push(now)
  hits.set(ip, recent)
  if (hits.size > 5000) hits.clear()
  return recent.length > max
}

/** Nettoie un champ texte venant d'un formulaire public. */
export function cleanText(value: unknown, max: number) {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : ''
}

/** Comme cleanText mais garde les retours à la ligne (messages). */
export function cleanMultiline(value: unknown, max: number) {
  return typeof value === 'string'
    ? value.replace(/\r\n?/g, '\n').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, max)
    : ''
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
export const isPhone = (v: string) => v.replace(/\D/g, '').length >= 8

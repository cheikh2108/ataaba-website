import { NextResponse } from 'next/server'
import { createInscription, validateInscription } from '@/lib/inscriptions'
import { isDatabaseConfigured } from '@/lib/db'

export const dynamic = 'force-dynamic'

// Limite simple par adresse IP : 8 envois toutes les 10 minutes.
const WINDOW_MS = 10 * 60 * 1000
const MAX_PER_WINDOW = 8
const hits = new Map<string, number[]>()

function clientIp(req: Request) {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'inconnu'
}

function tooMany(ip: string) {
  const now = Date.now()
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS)
  recent.push(now)
  hits.set(ip, recent)
  if (hits.size > 5000) hits.clear()
  return recent.length > MAX_PER_WINDOW
}

export async function POST(req: Request) {
  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Requête invalide.' }, { status: 400 })
  }

  // Champ piège invisible : rempli seulement par les robots.
  if (typeof body.site_web === 'string' && body.site_web.trim()) {
    return NextResponse.json({ ok: true })
  }
  if (tooMany(clientIp(req))) {
    return NextResponse.json({ error: 'Trop de tentatives. Réessayez dans quelques minutes.' }, { status: 429 })
  }

  const { data, error } = validateInscription(body)
  if (!data) return NextResponse.json({ error }, { status: 400 })

  if (!isDatabaseConfigured()) {
    console.error('[inscriptions] DATABASE_URL non configurée : inscription non enregistrée')
    return NextResponse.json({ error: "L'enregistrement en ligne est momentanément indisponible." }, { status: 503 })
  }

  try {
    const { duplicate } = await createInscription(data)
    return NextResponse.json({ ok: true, duplicate })
  } catch (err) {
    console.error('[inscriptions] échec enregistrement', err)
    return NextResponse.json({ error: "L'enregistrement en ligne est momentanément indisponible." }, { status: 503 })
  }
}

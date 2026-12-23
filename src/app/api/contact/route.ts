import { NextResponse } from 'next/server'
import { isDatabaseConfigured } from '@/lib/db'
import { createMessage, validateMessage } from '@/lib/messages'
import { notify } from '@/lib/notify'
import { clientIp, tooManyRequests } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Requête invalide.' }, { status: 400 })
  }

  // Champ piège invisible : rempli seulement par les robots.
  if (typeof body.site_web === 'string' && body.site_web.trim()) return NextResponse.json({ ok: true })
  if (tooManyRequests('contact', clientIp(req), 5)) {
    return NextResponse.json({ error: 'Trop de messages envoyés. Réessayez dans quelques minutes.' }, { status: 429 })
  }

  const { data, error } = validateMessage(body)
  if (!data) return NextResponse.json({ error }, { status: 400 })

  if (!isDatabaseConfigured()) {
    console.error('[contact] base de données non configurée : message non enregistré')
    return NextResponse.json({ error: "L'envoi est momentanément indisponible." }, { status: 503 })
  }

  try {
    await createMessage(data)
  } catch (err) {
    console.error('[contact] échec enregistrement', err)
    return NextResponse.json({ error: "L'envoi est momentanément indisponible." }, { status: 503 })
  }

  void notify({
    subject: `Nouveau message de ${data.nom}${data.entreprise ? ` (${data.entreprise})` : ''}`,
    intro: 'Un nouveau message a été envoyé depuis la page Contact du site.',
    fields: [
      ['Nom', data.nom],
      ['E-mail', data.email],
      ['Téléphone', data.telephone],
      ['Structure', data.entreprise],
      ['Message', data.message],
    ],
    adminPath: '/admin/messages',
    replyTo: data.email,
  })

  return NextResponse.json({ ok: true })
}

import { NextResponse } from 'next/server'
import { isDatabaseConfigured } from '@/lib/db'
import { createDemo, validateDemo } from '@/lib/demos'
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

  if (typeof body.site_web === 'string' && body.site_web.trim()) return NextResponse.json({ ok: true })
  if (tooManyRequests('demo', clientIp(req), 5)) {
    return NextResponse.json({ error: 'Trop de demandes envoyées. Réessayez dans quelques minutes.' }, { status: 429 })
  }

  const { data, error } = validateDemo(body)
  if (!data) return NextResponse.json({ error }, { status: 400 })

  if (!isDatabaseConfigured()) {
    console.error('[demo] base de données non configurée : demande non enregistrée')
    return NextResponse.json({ error: "L'envoi est momentanément indisponible." }, { status: 503 })
  }

  try {
    await createDemo(data)
  } catch (err) {
    console.error('[demo] échec enregistrement', err)
    return NextResponse.json({ error: "L'envoi est momentanément indisponible." }, { status: 503 })
  }

  void notify({
    subject: `Demande de démo ${data.solutionNom} — ${data.organisation}`,
    intro: `Nouvelle demande de démonstration pour ${data.solutionNom}.`,
    fields: [
      ['Solution', data.solutionNom],
      ['Nom', data.nom],
      ['Fonction', data.fonction],
      ['Structure', data.organisation],
      ['Téléphone', data.telephone],
      ['E-mail', data.email],
      ['Besoin', data.message],
    ],
    adminPath: '/admin/demos',
    replyTo: data.email,
  })

  return NextResponse.json({ ok: true })
}

import { NextResponse } from 'next/server'
import { createInscription, validateInscription } from '@/lib/inscriptions'
import { isDatabaseConfigured } from '@/lib/db'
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
  if (typeof body.site_web === 'string' && body.site_web.trim()) {
    return NextResponse.json({ ok: true })
  }
  // 8 envois toutes les 10 minutes par adresse IP.
  if (tooManyRequests('inscriptions', clientIp(req))) {
    return NextResponse.json({ error: 'Trop de tentatives. Réessayez dans quelques minutes.' }, { status: 429 })
  }

  const { data, error } = await validateInscription(body)
  if (!data) return NextResponse.json({ error }, { status: 400 })

  if (!isDatabaseConfigured()) {
    console.error('[inscriptions] DATABASE_URL non configurée : inscription non enregistrée')
    return NextResponse.json({ error: "L'enregistrement en ligne est momentanément indisponible." }, { status: 503 })
  }

  let duplicate = false
  try {
    ;({ duplicate } = await createInscription(data))
  } catch (err) {
    console.error('[inscriptions] échec enregistrement', err)
    return NextResponse.json({ error: "L'enregistrement en ligne est momentanément indisponible." }, { status: 503 })
  }

  if (!duplicate) {
    const choix = data.formation2Titre ? `${data.formationTitre} + ${data.formation2Titre}` : data.formationTitre
    void notify({
      subject: `Nouvelle inscription : ${data.prenoms} ${data.nom.toUpperCase()} — ${data.formationTitre}`,
      intro: `Nouvelle inscription à ${data.formule === 'double' ? 'un double programme' : 'une formation'} sur le site.`,
      fields: [
        ['Nom', `${data.nom.toUpperCase()} ${data.prenoms}`],
        ['Téléphone', data.telephone],
        ['E-mail', data.email],
        ['Formation', choix],
        ['Formule', data.formule === 'double' ? 'Double programme' : 'Programme simple'],
        ['Profil', data.profil],
      ],
      adminPath: '/admin/inscriptions',
      replyTo: data.email,
    })
  }

  return NextResponse.json({ ok: true, duplicate })
}

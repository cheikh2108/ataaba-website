import { isDatabaseConfigured } from '@/lib/db'
import { getMedia } from '@/lib/media'

export const dynamic = 'force-dynamic'

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const id = Number(params.id)
  if (!Number.isInteger(id) || id <= 0 || !isDatabaseConfigured()) return new Response('Introuvable', { status: 404 })
  try {
    const media = await getMedia(id)
    if (!media) return new Response('Introuvable', { status: 404 })
    return new Response(new Uint8Array(media.data), {
      headers: {
        'Content-Type': media.mime,
        // Une image n'est jamais modifiée : une nouvelle affiche reçoit une nouvelle adresse.
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  } catch (err) {
    console.error('[media] lecture impossible', err)
    return new Response('Erreur', { status: 500 })
  }
}

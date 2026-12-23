import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import IconifyIcon from '@/components/IconifyIcon'
import AdminShell from '@/components/admin/AdminShell'
import AdminForm, { type FormResult } from '@/components/admin/AdminForm'
import PosterField from '@/components/admin/PosterField'
import { card, control } from '@/components/admin/ui'
import { isAdmin } from '@/lib/admin-auth'
import { loadCatalogue, saveSession, sessionFromForm, UserError } from '@/lib/catalogue'
import { deleteMediaByUrl, imageFromForm, saveImage } from '@/lib/media'
import type { FormationSession } from '@/data/formations'

export const dynamic = 'force-dynamic'

async function save(_prev: FormResult, fd: FormData): Promise<FormResult> {
  'use server'
  if (!isAdmin()) redirect('/admin/login')
  const { sessions, source } = await loadCatalogue()
  if (source !== 'base') return { error: 'La base de données n’est pas joignable : enregistrement impossible.' }

  const original = String(fd.get('original') ?? '')
  const isNew = original === ''
  const existing = isNew ? undefined : sessions.find((s) => s.id === original)
  if (!isNew && !existing) return { error: 'Cette session n’existe plus.' }

  let saved: FormationSession
  try {
    const file = imageFromForm(fd, 'posterFile')
    const remove = !file && Boolean(fd.get('removePoster'))
    const draft = sessionFromForm(fd, { existing, poster: remove ? null : file ? '/en-attente' : undefined })
    if (isNew && draft.id === 'nouvelle') throw new UserError('Choisissez un autre titre.')
    saved = file ? { ...draft, poster: await saveImage(file) } : draft
    await saveSession(saved, isNew)
    if ((file || remove) && existing?.poster && existing.poster !== saved.poster) await deleteMediaByUrl(existing.poster)
  } catch (err) {
    if (err instanceof UserError) return { error: err.message }
    console.error('[admin] enregistrement de session', err)
    return { error: 'Enregistrement impossible. Réessayez dans un instant.' }
  }

  revalidatePath('/formations', 'layout')
  revalidatePath('/admin/formations')
  redirect(`/admin/formations?ok=${encodeURIComponent(`Session « ${saved.title} » ${isNew ? 'créée' : 'mise à jour'}.`)}`)
}

const label = 'mb-2 block text-sm font-medium text-zinc-200'

export default async function EditSessionPage({ params }: { params: { id: string } }) {
  if (!isAdmin()) redirect('/admin/login')
  const { sessions, source } = await loadCatalogue()
  const isNew = params.id === 'nouvelle'
  const s = isNew ? undefined : sessions.find((x) => x.id === params.id)
  if (!isNew && !s) notFound()

  return (
    <AdminShell active="formations">
      <Link href="/admin/formations" className="mb-6 inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-cyan-400 transition-colors">
        <IconifyIcon icon="solar:arrow-left-linear" /> Toutes les formations
      </Link>
      <h1 className="mb-2 text-3xl md:text-[2.6rem] font-light tracking-tight text-zinc-100 leading-tight">{s ? s.title : 'Nouvelle session'}</h1>
      <p className="mb-8 max-w-2xl text-sm text-zinc-500">
        Une session regroupe des formations sur la page Formations (ex. « Rentrée professionnelle — janvier 2027 »). La première session de la liste est
        mise en avant en haut de la page.
      </p>

      {source !== 'base' ? (
        <p role="alert" className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5 text-sm text-zinc-200">
          La base de données n’est pas joignable : les modifications sont désactivées.
        </p>
      ) : (
        <AdminForm action={save} submitLabel={isNew ? 'Créer la session' : 'Enregistrer'} cancelHref="/admin/formations">
          <input type="hidden" name="original" value={s?.id ?? ''} />
          <div className={`${card} space-y-5 p-5 sm:p-6`}>
            <div>
              <label htmlFor="title" className={label}>
                Titre <span className="text-cyan-400">*</span>
              </label>
              <input id="title" name="title" required minLength={3} maxLength={160} defaultValue={s?.title} className={`${control} w-full`} placeholder="Ex. Session de mars 2027" />
            </div>
            <div>
              <label htmlFor="subtitle" className={label}>
                Présentation
              </label>
              <textarea
                id="subtitle"
                name="subtitle"
                rows={3}
                maxLength={600}
                defaultValue={s?.subtitle}
                className={`${control} w-full`}
                placeholder="Ex. 3 programmes de 3 mois, en présentiel à Rufisque et en ligne."
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-zinc-200">
              <input type="checkbox" name="masquee" defaultChecked={Boolean(s?.masquee)} className="h-4 w-4 accent-cyan-400" />
              Masquer cette session du site (ses formations aussi)
            </label>
          </div>
          <div className={`${card} p-5 sm:p-6`}>
            <PosterField current={s?.poster} label="Affiche générale de la session (facultatif)" allowRemove />
          </div>
        </AdminForm>
      )}
    </AdminShell>
  )
}

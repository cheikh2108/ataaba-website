import Image from 'next/image'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import IconifyIcon from '@/components/IconifyIcon'
import AdminShell from '@/components/admin/AdminShell'
import ConfirmSubmitButton from '@/components/admin/ConfirmSubmitButton'
import StatusSelect from '@/components/admin/StatusSelect'
import { card, ghostButton, iconButton, primaryButton } from '@/components/admin/ui'
import { isAdmin } from '@/lib/admin-auth'
import { deleteFormation, deleteSession, loadCatalogue, moveFormation, moveSession, setFormationStatut, UserError } from '@/lib/catalogue'
import { countByFormation } from '@/lib/inscriptions'
import { deleteMediaByUrl } from '@/lib/media'
import { FORMATION_STATUT_LABELS, FORMATION_STATUTS, formatFcfa, formatStartDate, type FormationStatut } from '@/data/formations'

export const dynamic = 'force-dynamic'

function refresh() {
  revalidatePath('/formations', 'layout')
  revalidatePath('/admin/formations')
}

async function changeStatut(formData: FormData) {
  'use server'
  if (!isAdmin()) redirect('/admin/login')
  const statut = String(formData.get('statut')) as FormationStatut
  if (FORMATION_STATUTS.includes(statut)) await setFormationStatut(String(formData.get('id')), statut)
  refresh()
}

async function move(formData: FormData) {
  'use server'
  if (!isAdmin()) redirect('/admin/login')
  const dir = formData.get('dir') === 'up' ? -1 : 1
  if (formData.get('kind') === 'session') await moveSession(String(formData.get('id')), dir)
  else await moveFormation(String(formData.get('id')), dir)
  refresh()
}

async function removeFormation(formData: FormData) {
  'use server'
  if (!isAdmin()) redirect('/admin/login')
  const slug = String(formData.get('id'))
  const { formations } = await loadCatalogue()
  const f = formations.find((x) => x.slug === slug)
  if (f) {
    await deleteFormation(slug)
    await deleteMediaByUrl(f.poster)
  }
  refresh()
  redirect(`/admin/formations?ok=${encodeURIComponent(`« ${f?.title ?? slug} » a été supprimée.`)}`)
}

async function removeSession(formData: FormData) {
  'use server'
  if (!isAdmin()) redirect('/admin/login')
  const id = String(formData.get('id'))
  let message: string
  try {
    const { sessions } = await loadCatalogue()
    const s = sessions.find((x) => x.id === id)
    await deleteSession(id)
    await deleteMediaByUrl(s?.poster)
    message = `ok=${encodeURIComponent('Session supprimée.')}`
  } catch (err) {
    if (!(err instanceof UserError)) console.error('[admin] suppression de session', err)
    message = `erreur=${encodeURIComponent(err instanceof UserError ? err.message : 'Suppression impossible.')}`
  }
  refresh()
  redirect(`/admin/formations?${message}`)
}

const TONE = { ouverte: 'paye', fermee: 'contacte', masquee: 'annule' } as const

function MoveButtons({ id, kind, first, last, label }: { id: string; kind: 'session' | 'formation'; first: boolean; last: boolean; label: string }) {
  return (
    <div className="flex flex-col">
      {(['up', 'down'] as const).map((dir) => (
        <form key={dir} action={move}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="kind" value={kind} />
          <input type="hidden" name="dir" value={dir} />
          <button
            type="submit"
            disabled={dir === 'up' ? first : last}
            aria-label={`${dir === 'up' ? 'Monter' : 'Descendre'} ${label}`}
            title={dir === 'up' ? 'Monter' : 'Descendre'}
            className="rounded p-0.5 text-zinc-500 hover:text-cyan-400 disabled:opacity-25 disabled:hover:text-zinc-500 transition-colors"
          >
            <IconifyIcon icon={dir === 'up' ? 'solar:alt-arrow-up-linear' : 'solar:alt-arrow-down-linear'} />
          </button>
        </form>
      ))}
    </div>
  )
}

export default async function AdminFormationsPage({ searchParams }: { searchParams: Record<string, string | undefined> }) {
  if (!isAdmin()) redirect('/admin/login')

  const { sessions, formations, source } = await loadCatalogue()
  const editable = source === 'base'
  const counts = editable ? await countByFormation().catch(() => new Map<string, number>()) : new Map<string, number>()
  const orphans = formations.filter((f) => !sessions.some((s) => s.id === f.session))
  const groups = [
    ...sessions.map((s) => ({ session: s, real: true, list: formations.filter((f) => f.session === s.id) })),
    ...(orphans.length ? [{ session: { id: '__sans-session', title: 'Sans session', subtitle: '' }, real: false, list: orphans }] : []),
  ]

  return (
    <AdminShell active="formations">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-[2.6rem] font-light tracking-tight text-zinc-100 leading-none">Formations</h1>
          <p className="mt-3 max-w-2xl text-sm text-zinc-500">
            Ajoutez, modifiez, ouvrez ou fermez les inscriptions. Les changements apparaissent tout de suite sur la page Formations du site.
          </p>
        </div>
        {editable && (
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/formations/sessions/nouvelle" className={ghostButton}>
              <IconifyIcon icon="solar:calendar-add-linear" className="text-base" /> Nouvelle session
            </Link>
            <Link href="/admin/formations/nouvelle" className={primaryButton}>
              <IconifyIcon icon="solar:add-circle-linear" className="text-lg" /> Nouvelle formation
            </Link>
          </div>
        )}
      </div>

      {searchParams.ok && (
        <p role="status" className="mb-6 flex items-center gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-zinc-100">
          <IconifyIcon icon="solar:check-circle-linear" className="text-lg text-emerald-500" /> {searchParams.ok}
        </p>
      )}
      {searchParams.erreur && (
        <p role="alert" className="mb-6 flex items-center gap-2 rounded-2xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-zinc-100">
          <IconifyIcon icon="solar:danger-triangle-linear" className="text-lg text-red-500" /> {searchParams.erreur}
        </p>
      )}
      {!editable && (
        <p role="alert" className="mb-6 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5 text-sm text-zinc-200">
          La base de données n’est pas joignable : le site affiche les formations d’origine et les modifications sont désactivées.
          Vérifiez DATABASE_URL dans hPanel.
        </p>
      )}

      <div className="space-y-10">
        {groups.map(({ session: s, real, list }, si) => (
          <section key={s.id} aria-labelledby={`session-${s.id}`}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                {real && editable && <MoveButtons id={s.id} kind="session" first={si === 0} last={si === sessions.length - 1} label={`la session ${s.title}`} />}
                <div className="min-w-0">
                  <h2 id={`session-${s.id}`} className="flex flex-wrap items-center gap-2 text-xl text-zinc-100">
                    {s.title}
                    {'masquee' in s && s.masquee && (
                      <span className="rounded-full border border-zinc-700 px-2 py-0.5 text-[11px] uppercase tracking-wider text-zinc-500">Masquée</span>
                    )}
                  </h2>
                  <p className="text-sm text-zinc-500">
                    {list.length} formation{list.length > 1 ? 's' : ''}
                  </p>
                </div>
              </div>
              {real && editable && (
                <div className="flex items-center gap-1">
                  <Link href={`/admin/formations/sessions/${s.id}`} className={`${ghostButton} py-2`}>
                    <IconifyIcon icon="solar:pen-linear" /> Modifier la session
                  </Link>
                  {list.length === 0 && (
                    <form action={removeSession}>
                      <input type="hidden" name="id" value={s.id} />
                      <ConfirmSubmitButton
                        message={`Supprimer la session « ${s.title} » ?`}
                        label={`Supprimer la session ${s.title}`}
                        className={`${iconButton} hover:bg-red-500/10 hover:text-red-500`}
                      >
                        <IconifyIcon icon="solar:trash-bin-minimalistic-linear" className="text-lg" />
                      </ConfirmSubmitButton>
                    </form>
                  )}
                </div>
              )}
            </div>

            {list.length === 0 ? (
              <div className={`${card} flex flex-wrap items-center justify-between gap-3 p-5 text-sm text-zinc-400`}>
                Aucune formation dans cette session.
                {editable && (
                  <Link href={`/admin/formations/nouvelle?session=${s.id}`} className="font-medium text-cyan-400 hover:text-cyan-300">
                    Ajouter une formation
                  </Link>
                )}
              </div>
            ) : (
              <ul className={`${card} divide-y divide-zinc-800/80`}>
                {list.map((f, fi) => {
                  const n = counts.get(f.slug) ?? 0
                  return (
                    <li key={f.slug} className={`flex flex-wrap items-center gap-4 p-4 ${f.statut === 'masquee' ? 'opacity-60' : ''}`}>
                      {editable && <MoveButtons id={f.slug} kind="formation" first={fi === 0} last={fi === list.length - 1} label={f.title} />}
                      <div className="relative h-16 w-[3.2rem] shrink-0 overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900">
                        <Image src={f.poster} alt="" fill sizes="52px" className="object-cover" />
                      </div>
                      <div className="min-w-0 flex-1 basis-60">
                        <Link href={`/admin/formations/${f.slug}`} className="text-base text-zinc-100 hover:text-cyan-400 transition-colors">
                          {f.title}
                        </Link>
                        <p className="mt-0.5 text-sm text-zinc-500">
                          {formatStartDate(f.startDate)} · {f.duration} · {formatFcfa(f.registrationFee)} + {formatFcfa(f.monthlyFee)}/mois
                          {f.doubleOffer ? ' · double programme' : ''}
                        </p>
                      </div>
                      <Link
                        href={`/admin/inscriptions?formation=${f.slug}`}
                        className="w-24 text-right text-sm text-zinc-400 hover:text-cyan-400 transition-colors"
                        title="Voir les inscrits"
                      >
                        <span className="text-lg font-semibold text-zinc-100 tabular-nums">{n}</span> inscrit{n > 1 ? 's' : ''}
                      </Link>
                      {editable && (
                        <StatusSelect
                          id={f.slug}
                          value={f.statut ?? 'ouverte'}
                          name={f.title}
                          action={changeStatut}
                          tone={TONE}
                          options={FORMATION_STATUTS.map((st) => ({ value: st, label: FORMATION_STATUT_LABELS[st] }))}
                        />
                      )}
                      <div className="flex items-center gap-1">
                        {f.statut !== 'masquee' && (
                          <a
                            href={`/formations/${f.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`${iconButton} hover:text-cyan-400`}
                            aria-label={`Voir ${f.title} sur le site`}
                            title="Voir sur le site"
                          >
                            <IconifyIcon icon="solar:eye-linear" className="text-lg" />
                          </a>
                        )}
                        {editable && (
                          <>
                            <Link href={`/admin/formations/${f.slug}`} className={`${iconButton} hover:text-cyan-400`} aria-label={`Modifier ${f.title}`} title="Modifier">
                              <IconifyIcon icon="solar:pen-linear" className="text-lg" />
                            </Link>
                            <form action={removeFormation}>
                              <input type="hidden" name="id" value={f.slug} />
                              <ConfirmSubmitButton
                                message={`Supprimer « ${f.title} » du site ?${n ? ` Les ${n} inscription(s) déjà reçues restent dans la liste des inscrits.` : ''} Pour la cacher sans la supprimer, choisissez plutôt « Masquée du site ».`}
                                label={`Supprimer ${f.title}`}
                                className={`${iconButton} hover:bg-red-500/10 hover:text-red-500`}
                              >
                                <IconifyIcon icon="solar:trash-bin-minimalistic-linear" className="text-lg" />
                              </ConfirmSubmitButton>
                            </form>
                          </>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        ))}
      </div>

      <p className="mt-10 text-sm text-zinc-500">
        « Inscriptions closes » garde la formation visible sans permettre de s’inscrire. « Masquée du site » la retire de la page Formations.
      </p>
    </AdminShell>
  )
}

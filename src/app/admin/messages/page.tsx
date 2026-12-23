import Link from 'next/link'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import IconifyIcon from '@/components/IconifyIcon'
import AdminShell from '@/components/admin/AdminShell'
import ConfirmSubmitButton from '@/components/admin/ConfirmSubmitButton'
import StatusSelect from '@/components/admin/StatusSelect'
import { card, control, iconButton, kicker, pill, whatsappLink } from '@/components/admin/ui'
import { isAdmin } from '@/lib/admin-auth'
import { isDatabaseConfigured } from '@/lib/db'
import { formatDateDakar } from '@/lib/inscriptions'
import {
  deleteMessage,
  listMessages,
  MESSAGE_STATUT_LABELS,
  MESSAGE_STATUTS,
  setMessageStatut,
  type ContactMessage,
  type MessageStatut,
} from '@/lib/messages'

export const dynamic = 'force-dynamic'

async function changeStatut(formData: FormData) {
  'use server'
  if (!isAdmin()) redirect('/admin/login')
  const id = Number(formData.get('id'))
  const statut = String(formData.get('statut')) as MessageStatut
  if (Number.isInteger(id) && id > 0 && MESSAGE_STATUTS.includes(statut)) await setMessageStatut(id, statut)
  revalidatePath('/admin', 'layout')
}

async function remove(formData: FormData) {
  'use server'
  if (!isAdmin()) redirect('/admin/login')
  const id = Number(formData.get('id'))
  if (Number.isInteger(id) && id > 0) await deleteMessage(id)
  revalidatePath('/admin', 'layout')
}

const TONE = { nouveau: 'nouveau', lu: 'annule', repondu: 'paye', archive: 'annule' } as const
const fold = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export default async function AdminMessagesPage({ searchParams }: { searchParams: Record<string, string | undefined> }) {
  if (!isAdmin()) redirect('/admin/login')

  const vue = (['nouveau', 'repondu', 'archive', 'tous'] as const).find((v) => v === searchParams.vue) ?? 'actifs'
  const q = searchParams.q?.trim().slice(0, 80) ?? ''

  let all: ContactMessage[] = []
  let dbError: string | null = null
  if (!isDatabaseConfigured()) dbError = 'La base de données n’est pas configurée : vérifiez DATABASE_URL dans hPanel.'
  else {
    try {
      all = await listMessages()
    } catch (err) {
      console.error('[admin] lecture des messages impossible', err)
      dbError = 'Connexion à la base de données impossible.'
    }
  }

  const count = (s: MessageStatut) => all.filter((m) => m.statut === s).length
  const weekAgo = Date.now() - 7 * 86400000
  const views: { id: typeof vue; label: string; n: number }[] = [
    { id: 'actifs', label: 'À traiter', n: all.filter((m) => m.statut === 'nouveau' || m.statut === 'lu').length },
    { id: 'nouveau', label: 'Non lus', n: count('nouveau') },
    { id: 'repondu', label: 'Répondus', n: count('repondu') },
    { id: 'archive', label: 'Archivés', n: count('archive') },
    { id: 'tous', label: 'Tous', n: all.length },
  ]
  const fq = fold(q)
  const rows = all.filter((m) => {
    if (vue === 'actifs' && m.statut !== 'nouveau' && m.statut !== 'lu') return false
    if (vue !== 'actifs' && vue !== 'tous' && m.statut !== vue) return false
    if (fq && !fold(`${m.nom} ${m.email} ${m.entreprise ?? ''} ${m.message} ${m.telephone ?? ''}`).includes(fq)) return false
    return true
  })

  return (
    <AdminShell active="messages">
      <div className="mb-8">
        <h1 className="text-3xl md:text-[2.6rem] font-light tracking-tight text-zinc-100 leading-none">Messages reçus</h1>
        <p className="mt-3 text-sm text-zinc-500">Messages envoyés depuis la page Contact du site.</p>
      </div>

      {dbError ? (
        <p role="alert" className="rounded-2xl border border-red-500/40 bg-red-500/10 p-5 text-sm text-zinc-200">
          {dbError}
        </p>
      ) : (
        <>
          <section aria-label="Chiffres clés" className="mb-6 grid grid-cols-3 gap-3">
            {[
              ['Non lus', count('nouveau')],
              ['Reçus sur 7 jours', all.filter((m) => m.createdAt.getTime() >= weekAgo).length],
              ['Total', all.length],
            ].map(([label, n]) => (
              <div key={label} className={`${card} p-5`}>
                <p className={kicker}>{label}</p>
                <p className="mt-3 text-3xl md:text-4xl font-light text-zinc-100 tabular-nums">{n}</p>
              </div>
            ))}
          </section>

          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5" aria-label="Filtrer les messages">
              {views.map((v) => (
                <Link
                  key={v.id}
                  href={v.id === 'actifs' ? '/admin/messages' : `/admin/messages?vue=${v.id}`}
                  aria-current={vue === v.id ? 'page' : undefined}
                  className={`rounded-full border px-3.5 py-2 text-sm transition-colors ${
                    vue === v.id ? 'border-cyan-400/60 bg-cyan-400/10 text-zinc-100' : 'border-zinc-800 text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  {v.label} <span className="ml-1 tabular-nums text-zinc-500">{v.n}</span>
                </Link>
              ))}
            </div>
            <form method="get" className="relative w-full sm:w-72">
              {vue !== 'actifs' && <input type="hidden" name="vue" value={vue} />}
              <label className="sr-only" htmlFor="q">
                Rechercher dans les messages
              </label>
              <IconifyIcon icon="solar:magnifer-linear" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input id="q" name="q" defaultValue={q} placeholder="Rechercher…" className={`${control} w-full pl-9`} />
            </form>
          </div>

          {rows.length === 0 ? (
            <div className={`${card} flex flex-col items-center px-6 py-14 text-center`}>
              <IconifyIcon icon="solar:inbox-linear" className="mb-3 text-4xl text-zinc-500" />
              <p className="text-base text-zinc-200">{all.length ? 'Aucun message dans cette vue.' : 'Aucun message pour l’instant.'}</p>
              <p className="mt-1 max-w-md text-sm text-zinc-500">
                {all.length ? 'Changez de filtre ou de recherche.' : 'Les messages envoyés depuis la page Contact apparaîtront ici.'}
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {rows.map((m) => {
                const subject = `Re : votre message à ATAABA`
                const quoted = `\n\n---\nVotre message du ${formatDateDakar(m.createdAt)} :\n${m.message}`
                return (
                  <li key={m.id} className={`${card} p-5 ${m.statut === 'nouveau' ? 'border-cyan-400/40' : ''} ${m.statut === 'archive' ? 'opacity-70' : ''}`}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="flex items-center gap-2 text-base text-zinc-100">
                          {m.statut === 'nouveau' && <span className="h-2 w-2 shrink-0 rounded-full bg-cyan-400" aria-label="Non lu" />}
                          <span className={m.statut === 'nouveau' ? 'font-semibold' : ''}>{m.nom}</span>
                          {m.entreprise && <span className="truncate text-sm text-zinc-500">· {m.entreprise}</span>}
                        </p>
                        <p className="mt-1 text-sm text-zinc-400">
                          {m.email}
                          {m.telephone && <span className="tabular-nums"> · {m.telephone}</span>}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm tabular-nums text-zinc-500">{formatDateDakar(m.createdAt)}</span>
                        <StatusSelect
                          id={m.id}
                          value={m.statut}
                          name={m.nom}
                          action={changeStatut}
                          tone={TONE}
                          options={MESSAGE_STATUTS.map((s) => ({ value: s, label: MESSAGE_STATUT_LABELS[s] }))}
                        />
                      </div>
                    </div>
                    <p className="mt-4 whitespace-pre-wrap text-[15px] leading-relaxed text-zinc-200">{m.message}</p>
                    <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-zinc-800/80 pt-4">
                      <a
                        href={`mailto:${m.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(`Bonjour ${m.nom},\n\n${quoted}`)}`}
                        className={`${pill} hover:border-cyan-400/60 hover:text-cyan-400`}
                      >
                        <IconifyIcon icon="solar:letter-linear" /> Répondre par e-mail
                      </a>
                      {m.telephone && (
                        <>
                          <a
                            href={whatsappLink(m.telephone, `Bonjour ${m.nom}, ici ATAABA suite à votre message envoyé sur notre site.`)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`${pill} hover:border-emerald-500/60 hover:text-emerald-500`}
                          >
                            <IconifyIcon icon="ic:baseline-whatsapp" /> WhatsApp
                          </a>
                          <a href={`tel:${m.telephone.replace(/\s/g, '')}`} className={`${pill} hover:border-cyan-400/60 hover:text-cyan-400`}>
                            <IconifyIcon icon="solar:phone-linear" /> Appeler
                          </a>
                        </>
                      )}
                      <form action={remove} className="ml-auto">
                        <input type="hidden" name="id" value={m.id} />
                        <ConfirmSubmitButton
                          message={`Supprimer le message de ${m.nom} ? Cette action est définitive.`}
                          label={`Supprimer le message de ${m.nom}`}
                          className={`${iconButton} hover:bg-red-500/10 hover:text-red-500`}
                        >
                          <IconifyIcon icon="solar:trash-bin-minimalistic-linear" className="text-lg" />
                        </ConfirmSubmitButton>
                      </form>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}
    </AdminShell>
  )
}

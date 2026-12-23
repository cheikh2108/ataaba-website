import Link from 'next/link'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import IconifyIcon from '@/components/IconifyIcon'
import AdminShell from '@/components/admin/AdminShell'
import ConfirmSubmitButton from '@/components/admin/ConfirmSubmitButton'
import StatusSelect from '@/components/admin/StatusSelect'
import { card, iconButton, kicker, pill, whatsappLink } from '@/components/admin/ui'
import { isAdmin } from '@/lib/admin-auth'
import { isDatabaseConfigured } from '@/lib/db'
import { formatDateDakar } from '@/lib/inscriptions'
import { deleteDemo, DEMO_STATUT_LABELS, DEMO_STATUTS, listDemos, setDemoStatut, type DemoRequest, type DemoStatut } from '@/lib/demos'

export const dynamic = 'force-dynamic'

async function changeStatut(formData: FormData) {
  'use server'
  if (!isAdmin()) redirect('/admin/login')
  const id = Number(formData.get('id'))
  const statut = String(formData.get('statut')) as DemoStatut
  if (Number.isInteger(id) && id > 0 && DEMO_STATUTS.includes(statut)) await setDemoStatut(id, statut)
  revalidatePath('/admin', 'layout')
}

async function remove(formData: FormData) {
  'use server'
  if (!isAdmin()) redirect('/admin/login')
  const id = Number(formData.get('id'))
  if (Number.isInteger(id) && id > 0) await deleteDemo(id)
  revalidatePath('/admin', 'layout')
}

const TONE = { nouveau: 'nouveau', planifie: 'contacte', fait: 'paye', annule: 'annule' } as const

export default async function AdminDemosPage({ searchParams }: { searchParams: Record<string, string | undefined> }) {
  if (!isAdmin()) redirect('/admin/login')

  let all: DemoRequest[] = []
  let dbError: string | null = null
  if (!isDatabaseConfigured()) dbError = 'La base de données n’est pas configurée : vérifiez DATABASE_URL dans hPanel.'
  else {
    try {
      all = await listDemos()
    } catch (err) {
      console.error('[admin] lecture des demandes de démo impossible', err)
      dbError = 'Connexion à la base de données impossible.'
    }
  }

  const statut = DEMO_STATUTS.find((s) => s === searchParams.statut)
  const solution = searchParams.solution && all.some((d) => d.solution === searchParams.solution) ? searchParams.solution : undefined
  const rows = all.filter((d) => (!statut || d.statut === statut) && (!solution || d.solution === solution))

  const bySolution = new Map<string, { nom: string; n: number }>()
  for (const d of all) {
    if (d.statut === 'annule') continue
    const e = bySolution.get(d.solution) ?? { nom: d.solutionNom, n: 0 }
    e.n++
    bySolution.set(d.solution, e)
  }
  const ranking = [...bySolution.entries()].sort((a, b) => b[1].n - a[1].n)
  const max = Math.max(1, ...ranking.map(([, e]) => e.n))
  const link = (params: Record<string, string | undefined>) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]).toString()
    return `/admin/demos${qs ? `?${qs}` : ''}`
  }

  return (
    <AdminShell active="demos">
      <div className="mb-8">
        <h1 className="text-3xl md:text-[2.6rem] font-light tracking-tight text-zinc-100 leading-none">Demandes de démo</h1>
        <p className="mt-3 text-sm text-zinc-500">Structures qui veulent voir une solution ATAABA en action.</p>
      </div>

      {dbError ? (
        <p role="alert" className="rounded-2xl border border-red-500/40 bg-red-500/10 p-5 text-sm text-zinc-200">
          {dbError}
        </p>
      ) : (
        <>
          <section className="mb-6 grid grid-cols-1 lg:grid-cols-[1fr_1.1fr] gap-3">
            <div className="grid grid-cols-2 gap-3">
              {DEMO_STATUTS.map((s) => (
                <Link
                  key={s}
                  href={statut === s ? link({ solution }) : link({ statut: s, solution })}
                  className={`${card} p-5 transition-colors ${statut === s ? 'border-cyan-400/60' : 'hover:border-zinc-700'}`}
                >
                  <p className={kicker}>{DEMO_STATUT_LABELS[s]}</p>
                  <p className="mt-3 text-3xl font-light text-zinc-100 tabular-nums">{all.filter((d) => d.statut === s).length}</p>
                </Link>
              ))}
            </div>
            <div className={`${card} p-5`}>
              <p className={`${kicker} mb-4`}>Solutions les plus demandées</p>
              {ranking.length === 0 ? (
                <p className="text-sm text-zinc-500">Pas encore de demande.</p>
              ) : (
                <ul className="space-y-3">
                  {ranking.map(([id, e]) => (
                    <li key={id}>
                      <Link href={solution === id ? link({ statut }) : link({ statut, solution: id })} className="group block">
                        <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                          <span className={`truncate group-hover:text-cyan-400 transition-colors ${solution === id ? 'text-cyan-400' : 'text-zinc-200'}`}>{e.nom}</span>
                          <span className="font-semibold tabular-nums text-zinc-100">{e.n}</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-zinc-900">
                          <div className="h-full rounded-full bg-cyan-400" style={{ width: `${(e.n / max) * 100}%` }} />
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
            <p className="text-sm text-zinc-400">
              <span className="font-semibold text-zinc-100">{rows.length}</span> demande{rows.length > 1 ? 's' : ''}
              {statut || solution ? ' correspondant à la sélection' : ' au total'}
            </p>
            {(statut || solution) && (
              <Link href="/admin/demos" className="text-sm text-cyan-400 hover:text-cyan-300">
                Effacer les filtres
              </Link>
            )}
          </div>

          {rows.length === 0 ? (
            <div className={`${card} flex flex-col items-center px-6 py-14 text-center`}>
              <IconifyIcon icon="solar:monitor-smartphone-linear" className="mb-3 text-4xl text-zinc-500" />
              <p className="text-base text-zinc-200">{all.length ? 'Aucune demande dans cette sélection.' : 'Aucune demande de démo pour l’instant.'}</p>
              <p className="mt-1 max-w-md text-sm text-zinc-500">
                Les demandes envoyées depuis le bouton « Demander une démo » des pages Solutions apparaîtront ici.
              </p>
            </div>
          ) : (
            <ul className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {rows.map((d) => (
                <li key={d.id} className={`${card} flex flex-col p-5 ${d.statut === 'nouveau' ? 'border-cyan-400/40' : ''} ${d.statut === 'annule' ? 'opacity-60' : ''}`}>
                  <div className="flex items-start justify-between gap-3">
                    <span className="rounded-full bg-cyan-400/10 px-2.5 py-1 text-xs font-semibold uppercase tracking-wider text-cyan-400">{d.solutionNom}</span>
                    <StatusSelect
                      id={d.id}
                      value={d.statut}
                      name={d.nom}
                      action={changeStatut}
                      tone={TONE}
                      options={DEMO_STATUTS.map((s) => ({ value: s, label: DEMO_STATUT_LABELS[s] }))}
                    />
                  </div>
                  <p className="mt-4 text-lg text-zinc-100">{d.organisation}</p>
                  <p className="text-sm text-zinc-400">
                    {d.nom}
                    {d.fonction ? ` · ${d.fonction}` : ''}
                  </p>
                  <p className="mt-2 text-sm tabular-nums text-zinc-300">
                    {d.telephone} · {d.email}
                  </p>
                  {d.message && <p className="mt-3 whitespace-pre-wrap rounded-xl bg-zinc-900/60 p-3 text-sm leading-relaxed text-zinc-200">{d.message}</p>}
                  <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-4">
                    <a
                      href={whatsappLink(d.telephone, `Bonjour ${d.nom}, ici ATAABA au sujet de votre demande de démonstration de ${d.solutionNom}.`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${pill} hover:border-emerald-500/60 hover:text-emerald-500`}
                    >
                      <IconifyIcon icon="ic:baseline-whatsapp" /> WhatsApp
                    </a>
                    <a href={`tel:${d.telephone.replace(/\s/g, '')}`} className={`${pill} hover:border-cyan-400/60 hover:text-cyan-400`}>
                      <IconifyIcon icon="solar:phone-linear" /> Appeler
                    </a>
                    <a
                      href={`mailto:${d.email}?subject=${encodeURIComponent(`Démonstration ${d.solutionNom} — ATAABA`)}&body=${encodeURIComponent(`Bonjour ${d.nom},\n\n`)}`}
                      className={`${pill} hover:border-cyan-400/60 hover:text-cyan-400`}
                    >
                      <IconifyIcon icon="solar:letter-linear" /> E-mail
                    </a>
                    <span className="ml-auto text-xs tabular-nums text-zinc-500">{formatDateDakar(d.createdAt)}</span>
                    <form action={remove}>
                      <input type="hidden" name="id" value={d.id} />
                      <ConfirmSubmitButton
                        message={`Supprimer la demande de ${d.organisation} ? Cette action est définitive.`}
                        label={`Supprimer la demande de ${d.organisation}`}
                        className={`${iconButton} hover:bg-red-500/10 hover:text-red-500`}
                      >
                        <IconifyIcon icon="solar:trash-bin-minimalistic-linear" className="text-lg" />
                      </ConfirmSubmitButton>
                    </form>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </AdminShell>
  )
}

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import IconifyIcon from '@/components/IconifyIcon'
import ConfirmSubmitButton from '@/components/admin/ConfirmSubmitButton'
import { ADMIN_COOKIE, isAdmin } from '@/lib/admin-auth'
import { isDatabaseConfigured } from '@/lib/db'
import { deleteInscription, formatDateDakar, listInscriptions, type Inscription } from '@/lib/inscriptions'
import { formations, sessions } from '@/data/formations'

export const dynamic = 'force-dynamic'

async function logout() {
  'use server'
  cookies().delete(ADMIN_COOKIE)
  redirect('/admin/login')
}

async function remove(formData: FormData) {
  'use server'
  if (!isAdmin()) redirect('/admin/login')
  const id = Number(formData.get('id'))
  if (Number.isInteger(id) && id > 0) await deleteInscription(id)
  revalidatePath('/admin/inscriptions')
}

export default async function AdminInscriptionsPage({ searchParams }: { searchParams: { formation?: string } }) {
  if (!isAdmin()) redirect('/admin/login')

  const filter = formations.some((f) => f.slug === searchParams.formation) ? searchParams.formation : undefined
  let rows: Inscription[] = []
  let all: Inscription[] = []
  let dbError: string | null = null
  if (!isDatabaseConfigured()) {
    dbError = 'La base de données n’est pas configurée : ajoutez DATABASE_URL dans hPanel puis redémarrez l’application.'
  } else {
    try {
      all = await listInscriptions()
      rows = filter ? all.filter((r) => r.formation === filter || r.formation2 === filter) : all
    } catch (err) {
      console.error('[admin] lecture des inscriptions impossible', err)
      dbError = 'Connexion à la base de données impossible. Vérifiez DATABASE_URL dans hPanel.'
    }
  }

  // Nombre d'inscrits par formation (un double programme compte dans ses deux formations)
  const counts = new Map<string, number>()
  for (const r of all) {
    counts.set(r.formation, (counts.get(r.formation) ?? 0) + 1)
    if (r.formation2) counts.set(r.formation2, (counts.get(r.formation2) ?? 0) + 1)
  }
  const exportHref = `/api/admin/inscriptions/export${filter ? `?formation=${filter}` : ''}`
  const filterTitle = formations.find((f) => f.slug === filter)?.title

  return (
    <div className="mx-auto max-w-7xl">
      <header className="mb-8 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs tracking-widest text-cyan-400 uppercase font-light mb-2">ATAABA · Espace admin</p>
          <h1 className="text-3xl md:text-4xl font-light text-zinc-100 tracking-tight">Inscrits aux formations</h1>
          <p className="mt-2 text-sm text-zinc-500 font-light">
            {rows.length} inscription{rows.length > 1 ? 's' : ''}
            {filterTitle ? ` · ${filterTitle}` : ' au total'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <a
            href={exportHref}
            className="inline-flex items-center gap-2 rounded-lg bg-cyan-400 px-5 py-3 text-sm font-semibold uppercase tracking-widest text-on-accent hover:bg-cyan-500 transition-colors"
          >
            <IconifyIcon icon="solar:download-minimalistic-linear" className="text-lg" />
            Télécharger (Excel)
          </a>
          <form action={logout}>
            <button type="submit" className="rounded-lg border border-zinc-800 px-5 py-3 text-sm uppercase tracking-widest text-zinc-400 hover:text-zinc-100 hover:border-zinc-700 transition-colors">
              Déconnexion
            </button>
          </form>
        </div>
      </header>

      {dbError ? (
        <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-sm text-zinc-300">
          {dbError}
        </p>
      ) : (
        <>
          {/* Filtre par formation, avec le nombre d'inscrits */}
          <nav aria-label="Filtrer par formation" className="mb-6">
            <div className="flex flex-wrap gap-2">
              <a
                href="/admin/inscriptions"
                className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${!filter ? 'border-cyan-400/60 bg-cyan-400/10 text-zinc-100' : 'border-zinc-800 text-zinc-400 hover:border-zinc-700'}`}
              >
                Toutes <span className="text-zinc-500">({all.length})</span>
              </a>
              {sessions.map((s) =>
                formations
                  .filter((f) => f.session === s.id)
                  .map((f) => (
                    <a
                      key={f.slug}
                      href={`/admin/inscriptions?formation=${f.slug}`}
                      title={s.title}
                      className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
                        filter === f.slug ? 'border-cyan-400/60 bg-cyan-400/10 text-zinc-100' : 'border-zinc-800 text-zinc-400 hover:border-zinc-700'
                      }`}
                    >
                      {f.title} <span className="text-zinc-500">({counts.get(f.slug) ?? 0})</span>
                    </a>
                  ))
              )}
            </div>
          </nav>

          {rows.length === 0 ? (
            <p className="rounded-xl border border-zinc-800/80 bg-zinc-950/40 p-8 text-center text-sm font-light text-zinc-500">
              Aucune inscription pour l’instant.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-zinc-800/80 bg-zinc-950/40">
              <table className="w-full min-w-[960px] text-left text-sm">
                <thead>
                  <tr className="border-b border-zinc-800 text-[11px] font-mono uppercase tracking-wider text-zinc-500">
                    <th className="px-4 py-3 font-normal">Date</th>
                    <th className="px-4 py-3 font-normal">Nom</th>
                    <th className="px-4 py-3 font-normal">Prénom(s)</th>
                    <th className="px-4 py-3 font-normal">Téléphone</th>
                    <th className="px-4 py-3 font-normal">Formation choisie</th>
                    <th className="px-4 py-3 font-normal">Formule</th>
                    <th className="px-4 py-3 font-normal">Email</th>
                    <th className="px-4 py-3 font-normal">Profil</th>
                    <th className="px-4 py-3 font-normal">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {rows.map((r) => (
                    <tr key={r.id} className="text-zinc-300 font-light align-top">
                      <td className="px-4 py-3 whitespace-nowrap text-zinc-500 tabular-nums">{formatDateDakar(r.createdAt)}</td>
                      <td className="px-4 py-3 font-normal text-zinc-100 uppercase">{r.nom}</td>
                      <td className="px-4 py-3 text-zinc-100">{r.prenoms}</td>
                      <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                        <a href={`tel:${r.telephone.replace(/\s/g, '')}`} className="hover:text-cyan-400">
                          {r.telephone}
                        </a>
                      </td>
                      <td className="px-4 py-3">
                        {r.formationTitre}
                        {r.formation2Titre && <span className="block text-zinc-500">+ {r.formation2Titre}</span>}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">{r.formule === 'double' ? 'Double' : 'Simple'}</td>
                      <td className="px-4 py-3 text-zinc-400">{r.email ?? '—'}</td>
                      <td className="px-4 py-3 text-zinc-400">{r.profil ?? '—'}</td>
                      <td className="px-4 py-3 text-right">
                        <form action={remove}>
                          <input type="hidden" name="id" value={r.id} />
                          <ConfirmSubmitButton
                            message={`Supprimer l’inscription de ${r.prenoms} ${r.nom} ? Cette action est définitive.`}
                            label={`Supprimer l’inscription de ${r.prenoms} ${r.nom}`}
                            className="rounded-md p-1.5 text-zinc-600 hover:bg-red-500/10 hover:text-red-400 transition-colors"
                          >
                            <IconifyIcon icon="solar:trash-bin-minimalistic-linear" className="text-lg" />
                          </ConfirmSubmitButton>
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  )
}

import Image from 'next/image'
import Link from 'next/link'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import IconifyIcon from '@/components/IconifyIcon'
import ThemeToggle from '@/components/ThemeToggle'
import ConfirmSubmitButton from '@/components/admin/ConfirmSubmitButton'
import StatusSelect from '@/components/admin/StatusSelect'
import { ADMIN_COOKIE, isAdmin } from '@/lib/admin-auth'
import { isDatabaseConfigured } from '@/lib/db'
import {
  applyAdminFilter,
  deleteInscription,
  formatDateDakar,
  listInscriptions,
  parseAdminFilter,
  setStatut,
  STATUT_LABELS,
  STATUTS,
  type Inscription,
  type Statut,
} from '@/lib/inscriptions'
import { formatFcfa, formations, getFormationBySlug, sessions } from '@/data/formations'

export const dynamic = 'force-dynamic'

// ── Actions serveur ─────────────────────────────────────────────────────────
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

async function changeStatut(formData: FormData) {
  'use server'
  if (!isAdmin()) redirect('/admin/login')
  const id = Number(formData.get('id'))
  const statut = String(formData.get('statut')) as Statut
  if (Number.isInteger(id) && id > 0 && STATUTS.includes(statut)) await setStatut(id, statut)
  revalidatePath('/admin/inscriptions')
}

// ── Calculs ─────────────────────────────────────────────────────────────────
const dayKey = (d: Date) => d.toLocaleDateString('fr-CA', { timeZone: 'Africa/Dakar' })
const shortDay = (key: string) => new Date(`${key}T12:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })

/** Frais d'inscription correspondant au choix de la personne (simple ou double programme). */
function registrationFee(r: Inscription) {
  const f = getFormationBySlug(r.formation)
  if (!f) return 0
  return r.formule === 'double' && f.doubleOffer ? f.doubleOffer.registrationFee : f.registrationFee
}

/** Lien WhatsApp vers l'inscrit (numéros sénégalais à 9 chiffres complétés par 221). */
function whatsappTo(r: Inscription) {
  let digits = r.telephone.replace(/\D/g, '')
  if (digits.startsWith('00')) digits = digits.slice(2)
  if (digits.length === 9) digits = `221${digits}`
  const formation = r.formation2Titre ? `${r.formationTitre} + ${r.formation2Titre}` : r.formationTitre
  const text = `Bonjour ${r.prenoms}, ici ATAABA au sujet de votre inscription à la formation « ${formation} ».`
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
}

const STATUT_DOT: Record<Statut, string> = {
  nouveau: 'bg-cyan-400',
  contacte: 'bg-amber-500',
  paye: 'bg-emerald-500',
  annule: 'bg-zinc-600',
}

const card = 'rounded-2xl border border-zinc-800 bg-zinc-950/70 backdrop-blur-sm'
const kicker = 'text-[11px] font-mono font-medium uppercase tracking-[0.16em] text-zinc-500'
const control = 'rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-100 outline-none focus:border-cyan-400/60'

export default async function AdminInscriptionsPage({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  if (!isAdmin()) redirect('/admin/login')

  const filter = parseAdminFilter(searchParams, formations.map((f) => f.slug))
  const filtering = Boolean(filter.formation || filter.formule || filter.statut || filter.q)

  let all: Inscription[] = []
  let dbError: string | null = null
  if (!isDatabaseConfigured()) {
    dbError = 'La base de données n’est pas configurée : vérifiez DATABASE_URL dans hPanel puis redémarrez l’application.'
  } else {
    try {
      all = await listInscriptions()
    } catch (err) {
      console.error('[admin] lecture des inscriptions impossible', err)
      dbError = 'Connexion à la base de données impossible. Vérifiez DATABASE_URL dans hPanel.'
    }
  }
  const rows = applyAdminFilter(all, filter)

  // Chiffres clés
  const now = new Date()
  const today = dayKey(now)
  const weekAgo = now.getTime() - 7 * 86400000
  const active = all.filter((r) => r.statut !== 'annule')
  const thisWeek = active.filter((r) => r.createdAt.getTime() >= weekAgo).length
  const todayCount = active.filter((r) => dayKey(r.createdAt) === today).length
  const doubles = active.filter((r) => r.formule === 'double').length
  const paid = all.filter((r) => r.statut === 'paye')
  const cashed = paid.reduce((s, r) => s + registrationFee(r), 0)
  const pending = active.filter((r) => r.statut !== 'paye').reduce((s, r) => s + registrationFee(r), 0)
  const byStatut = Object.fromEntries(STATUTS.map((s) => [s, all.filter((r) => r.statut === s).length])) as Record<Statut, number>

  // Inscriptions par jour, 30 derniers jours
  const days = Array.from({ length: 30 }, (_, i) => dayKey(new Date(now.getTime() - (29 - i) * 86400000)))
  const perDay = new Map(days.map((d) => [d, 0]))
  for (const r of active) {
    const k = dayKey(r.createdAt)
    if (perDay.has(k)) perDay.set(k, perDay.get(k)! + 1)
  }
  const maxDay = Math.max(1, ...perDay.values())

  // Répartition par formation (un double programme compte dans ses deux formations)
  const perFormation = new Map<string, number>()
  for (const r of active) {
    perFormation.set(r.formation, (perFormation.get(r.formation) ?? 0) + 1)
    if (r.formation2) perFormation.set(r.formation2, (perFormation.get(r.formation2) ?? 0) + 1)
  }
  const maxFormation = Math.max(1, ...perFormation.values())

  const qs = new URLSearchParams(
    Object.entries({ formation: filter.formation, formule: filter.formule, statut: filter.statut, q: filter.q }).filter(([, v]) => v) as [string, string][]
  ).toString()
  const exportHref = `/api/admin/inscriptions/export${qs ? `?${qs}` : ''}`
  const updatedAt = now.toLocaleTimeString('fr-FR', { timeZone: 'Africa/Dakar', hour: '2-digit', minute: '2-digit' })

  return (
    <div className="mx-auto max-w-7xl font-normal text-zinc-300">
      {/* En-tête */}
      <header className="mb-10 flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-6">
        <Link href="/" className="flex items-center gap-4" aria-label="ATAABA — accueil du site">
          <span className="relative block h-9 w-32">
            <Image src="/logo-full.png" alt="ATAABA" fill className="object-contain object-left theme-dark-only" sizes="128px" />
            <Image src="/logo-full-dark.png" alt="ATAABA" fill className="object-contain object-left theme-light-only" sizes="128px" />
          </span>
          <span className="hidden sm:inline-block h-6 w-px bg-zinc-800" />
          <span className={`${kicker} hidden sm:inline`}>Espace admin</span>
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <ThemeToggle />
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-zinc-800 px-4 py-2.5 text-sm font-medium text-zinc-200 hover:border-cyan-400/50 hover:text-cyan-400 transition-colors"
          >
            <IconifyIcon icon="solar:arrow-left-linear" className="text-base" />
            Retour au site
          </Link>
          <form action={logout}>
            <button type="submit" className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium text-zinc-500 hover:text-zinc-100 transition-colors">
              <IconifyIcon icon="solar:logout-2-linear" className="text-base" />
              Déconnexion
            </button>
          </form>
        </div>
      </header>

      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-[2.6rem] font-light tracking-tight text-zinc-100 leading-none">Inscriptions aux formations</h1>
          <p className="mt-3 text-sm text-zinc-500">Données à jour à {updatedAt} · rechargez la page pour actualiser</p>
        </div>
        <a
          href={exportHref}
          className="inline-flex items-center gap-2 rounded-full bg-cyan-400 px-5 py-3 text-sm font-semibold text-on-accent hover:bg-cyan-500 transition-colors"
        >
          <IconifyIcon icon="solar:file-download-linear" className="text-lg" />
          Exporter en Excel{filtering ? ' (sélection)' : ''}
        </a>
      </div>

      {dbError ? (
        <p role="alert" className="rounded-2xl border border-red-500/40 bg-red-500/10 p-5 text-sm text-zinc-200">
          {dbError}
        </p>
      ) : (
        <>
          {/* Chiffres clés */}
          <section aria-label="Chiffres clés" className="mb-3 grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className={`${card} p-5`}>
              <p className={kicker}>Inscrits</p>
              <p className="mt-3 text-4xl font-light text-zinc-100 tabular-nums">{active.length}</p>
              <p className="mt-1 text-sm text-zinc-500">
                <span className="font-semibold text-cyan-400">+{thisWeek}</span> sur 7 jours · {todayCount} aujourd’hui
              </p>
            </div>
            <div className={`${card} p-5`}>
              <p className={kicker}>Double programme</p>
              <p className="mt-3 text-4xl font-light text-zinc-100 tabular-nums">{doubles}</p>
              <p className="mt-1 text-sm text-zinc-500">{active.length ? Math.round((doubles / active.length) * 100) : 0} % des inscrits</p>
            </div>
            <div className={`${card} p-5`}>
              <p className={kicker}>Inscriptions encaissées</p>
              <p className="mt-3 text-2xl md:text-3xl font-light text-zinc-100 tabular-nums">{formatFcfa(cashed)}</p>
              <p className="mt-1 text-sm text-zinc-500">
                {paid.length} inscrit{paid.length > 1 ? 's' : ''} au statut « Payé »
              </p>
            </div>
            <div className={`${card} p-5`}>
              <p className={kicker}>Reste à encaisser</p>
              <p className="mt-3 text-2xl md:text-3xl font-light text-zinc-100 tabular-nums">{formatFcfa(pending)}</p>
              <p className="mt-1 text-sm text-zinc-500">Frais d’inscription, hors annulés</p>
            </div>
          </section>

          {/* Suivi : répartition par statut, cliquable */}
          <section aria-label="Suivi des inscrits" className={`${card} mb-3 p-5`}>
            <div className="mb-3 flex items-center justify-between">
              <p className={kicker}>Suivi des inscrits</p>
              <p className="text-xs text-zinc-500">Cliquez pour filtrer</p>
            </div>
            <div className="flex h-2.5 overflow-hidden rounded-full bg-zinc-900">
              {all.length > 0 &&
                STATUTS.map((s) => (byStatut[s] ? <div key={s} className={STATUT_DOT[s]} style={{ width: `${(byStatut[s] / all.length) * 100}%` }} /> : null))}
            </div>
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2">
              {STATUTS.map((s) => (
                <Link
                  key={s}
                  href={filter.statut === s ? '/admin/inscriptions' : `/admin/inscriptions?statut=${s}`}
                  className={`flex items-center justify-between rounded-xl border px-3 py-2.5 transition-colors ${
                    filter.statut === s ? 'border-cyan-400/60 bg-cyan-400/10' : 'border-zinc-800 hover:border-zinc-700'
                  }`}
                >
                  <span className="flex items-center gap-2 text-sm text-zinc-200">
                    <span className={`h-2 w-2 rounded-full ${STATUT_DOT[s]}`} />
                    {STATUT_LABELS[s]}
                  </span>
                  <span className="text-sm font-semibold tabular-nums text-zinc-100">{byStatut[s]}</span>
                </Link>
              ))}
            </div>
          </section>

          {/* Graphiques */}
          <section className="mb-10 grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-3">
            <div className={`${card} p-5`}>
              <div className="mb-4 flex items-baseline justify-between">
                <p className={kicker}>Inscriptions par jour</p>
                <p className="text-xs text-zinc-500">30 derniers jours · max {maxDay}/jour</p>
              </div>
              <div className="flex h-36 items-end gap-[3px]" role="img" aria-label={`Inscriptions par jour sur 30 jours, maximum ${maxDay} par jour`}>
                {days.map((d) => {
                  const v = perDay.get(d) ?? 0
                  return (
                    <div key={d} className="group flex h-full flex-1 items-end" title={`${shortDay(d)} : ${v} inscription${v > 1 ? 's' : ''}`}>
                      <div
                        className={`w-full rounded-t-[3px] transition-colors ${v ? 'bg-cyan-400/80 group-hover:bg-cyan-400' : 'bg-zinc-800'}`}
                        style={{ height: v ? `${Math.max(8, (v / maxDay) * 100)}%` : '3px' }}
                      />
                    </div>
                  )
                })}
              </div>
              <div className="mt-2 flex justify-between text-[11px] font-mono text-zinc-500">
                <span>{shortDay(days[0])}</span>
                <span>aujourd’hui</span>
              </div>
            </div>

            <div className={`${card} p-5`}>
              <p className={`${kicker} mb-4`}>Par formation</p>
              <ul className="space-y-3">
                {sessions.flatMap((s) =>
                  formations
                    .filter((f) => f.session === s.id && (s.id === 'janvier-2027' || perFormation.get(f.slug)))
                    .map((f) => {
                      const v = perFormation.get(f.slug) ?? 0
                      return (
                        <li key={f.slug}>
                          <Link href={`/admin/inscriptions?formation=${f.slug}`} className="group block">
                            <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                              <span className="truncate text-zinc-200 group-hover:text-cyan-400 transition-colors">{f.title}</span>
                              <span className="font-semibold tabular-nums text-zinc-100">{v}</span>
                            </div>
                            <div className="h-1.5 rounded-full bg-zinc-900">
                              <div
                                className={`h-full rounded-full ${s.id === 'janvier-2027' ? 'bg-cyan-400' : 'bg-zinc-500'}`}
                                style={{ width: `${(v / maxFormation) * 100}%` }}
                              />
                            </div>
                          </Link>
                        </li>
                      )
                    })
                )}
              </ul>
            </div>
          </section>

          {/* Recherche et filtres (GET : l'adresse garde la sélection, l'export aussi) */}
          <form method="get" className={`${card} mb-3 grid grid-cols-1 md:grid-cols-[1.4fr_1.2fr_0.8fr_0.8fr_auto] gap-2 p-3`}>
            <label className="relative">
              <span className="sr-only">Rechercher un nom, un téléphone ou un email</span>
              <IconifyIcon icon="solar:magnifer-linear" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input name="q" defaultValue={filter.q} placeholder="Nom, téléphone, email…" className={`${control} w-full pl-9 placeholder-zinc-500`} />
            </label>
            <select name="formation" defaultValue={filter.formation ?? ''} aria-label="Formation" className={control}>
              <option value="">Toutes les formations</option>
              {sessions.map((s) => (
                <optgroup key={s.id} label={s.title}>
                  {formations
                    .filter((f) => f.session === s.id)
                    .map((f) => (
                      <option key={f.slug} value={f.slug}>
                        {f.title}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
            <select name="formule" defaultValue={filter.formule ?? ''} aria-label="Formule" className={control}>
              <option value="">Toutes formules</option>
              <option value="simple">Simple</option>
              <option value="double">Double</option>
            </select>
            <select name="statut" defaultValue={filter.statut ?? ''} aria-label="Statut" className={control}>
              <option value="">Tous statuts</option>
              {STATUTS.map((s) => (
                <option key={s} value={s}>
                  {STATUT_LABELS[s]}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <button type="submit" className="rounded-xl bg-zinc-100 px-4 py-2.5 text-sm font-semibold text-background hover:bg-zinc-300 transition-colors">
                Filtrer
              </button>
              {filtering && (
                <Link href="/admin/inscriptions" className="rounded-xl border border-zinc-800 px-4 py-2.5 text-sm text-zinc-300 hover:border-zinc-700">
                  Effacer
                </Link>
              )}
            </div>
          </form>

          <p className="mb-3 px-1 text-sm text-zinc-400">
            <span className="font-semibold text-zinc-100">{rows.length}</span> inscription{rows.length > 1 ? 's' : ''}
            {filtering ? ' correspondant à la sélection' : ' au total'}
          </p>

          {rows.length === 0 ? (
            <div className={`${card} flex flex-col items-center px-6 py-14 text-center`}>
              <IconifyIcon icon="solar:users-group-rounded-linear" className="mb-3 text-4xl text-zinc-500" />
              <p className="text-base text-zinc-200">{filtering ? 'Aucun inscrit ne correspond à cette sélection.' : 'Aucune inscription pour l’instant.'}</p>
              <p className="mt-1 max-w-md text-sm text-zinc-500">
                {filtering ? 'Modifiez la recherche ou effacez les filtres.' : 'Les inscriptions faites sur la page Formations du site apparaîtront ici automatiquement.'}
              </p>
              {!filtering && (
                <Link href="/formations" className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-cyan-400 hover:text-cyan-300">
                  Voir la page Formations <IconifyIcon icon="solar:arrow-right-linear" />
                </Link>
              )}
            </div>
          ) : (
            <div className={`${card} overflow-x-auto`}>
              <table className="w-full min-w-[1000px] text-left text-sm">
                <thead>
                  <tr className="border-b border-zinc-800">
                    {['Inscrit', 'Contact', 'Formation choisie', 'Formule', 'Date', 'Statut'].map((h) => (
                      <th key={h} className={`px-4 py-3 ${kicker}`}>
                        {h}
                      </th>
                    ))}
                    <th className="px-4 py-3">
                      <span className="sr-only">Supprimer</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/80">
                  {rows.map((r) => (
                    <tr key={r.id} className={`align-top transition-colors hover:bg-zinc-900/50 ${r.statut === 'annule' ? 'opacity-60' : ''}`}>
                      <td className="px-4 py-3.5">
                        <p className="text-[15px] text-zinc-100">
                          <span className="font-semibold uppercase">{r.nom}</span> {r.prenoms}
                        </p>
                        <p className="mt-0.5 text-xs text-zinc-500">{[r.profil, r.email].filter(Boolean).join(' · ') || '—'}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="whitespace-nowrap tabular-nums text-zinc-200">{r.telephone}</p>
                        <div className="mt-1.5 flex gap-1.5">
                          <a
                            href={whatsappTo(r)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-full border border-zinc-800 px-2.5 py-1 text-xs text-zinc-300 hover:border-emerald-500/60 hover:text-emerald-500 transition-colors"
                          >
                            <IconifyIcon icon="ic:baseline-whatsapp" /> WhatsApp
                          </a>
                          <a
                            href={`tel:${r.telephone.replace(/\s/g, '')}`}
                            className="inline-flex items-center gap-1 rounded-full border border-zinc-800 px-2.5 py-1 text-xs text-zinc-300 hover:border-cyan-400/60 hover:text-cyan-400 transition-colors"
                          >
                            <IconifyIcon icon="solar:phone-linear" /> Appeler
                          </a>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-zinc-200">
                        {r.formationTitre}
                        {r.formation2Titre && <span className="block text-zinc-400">+ {r.formation2Titre}</span>}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${
                            r.formule === 'double' ? 'bg-cyan-400/10 text-cyan-400' : 'bg-zinc-900 text-zinc-300'
                          }`}
                        >
                          {r.formule === 'double' ? 'Double' : 'Simple'}
                        </span>
                        <p className="mt-1 text-xs tabular-nums text-zinc-500">{formatFcfa(registrationFee(r))}</p>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap tabular-nums text-zinc-400">{formatDateDakar(r.createdAt)}</td>
                      <td className="px-4 py-3.5">
                        <StatusSelect
                          id={r.id}
                          value={r.statut}
                          name={`${r.prenoms} ${r.nom}`}
                          action={changeStatut}
                          options={STATUTS.map((s) => ({ value: s, label: STATUT_LABELS[s] }))}
                        />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <form action={remove}>
                          <input type="hidden" name="id" value={r.id} />
                          <ConfirmSubmitButton
                            message={`Supprimer l’inscription de ${r.prenoms} ${r.nom} ? Cette action est définitive.`}
                            label={`Supprimer l’inscription de ${r.prenoms} ${r.nom}`}
                            className="rounded-lg p-1.5 text-zinc-500 hover:bg-red-500/10 hover:text-red-500 transition-colors"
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

import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import IconifyIcon from '@/components/IconifyIcon'
import AdminShell from '@/components/admin/AdminShell'
import AdminForm, { type FormResult } from '@/components/admin/AdminForm'
import PosterField from '@/components/admin/PosterField'
import { card, control, kicker } from '@/components/admin/ui'
import { isAdmin } from '@/lib/admin-auth'
import { formationFromForm, loadCatalogue, programmeToText, saveFormation, UserError } from '@/lib/catalogue'
import { deleteMediaByUrl, imageFromForm, saveImage } from '@/lib/media'
import { FORMATION_ICONS, FORMATION_STATUT_LABELS, FORMATION_STATUTS, type Formation } from '@/data/formations'

export const dynamic = 'force-dynamic'

const NEW = 'nouvelle'

async function save(_prev: FormResult, fd: FormData): Promise<FormResult> {
  'use server'
  if (!isAdmin()) redirect('/admin/login')
  const { formations, sessions, source } = await loadCatalogue()
  if (source !== 'base') return { error: 'La base de données n’est pas joignable : enregistrement impossible.' }

  const original = String(fd.get('original') ?? '')
  const isNew = original === ''
  const existing = isNew ? undefined : formations.find((f) => f.slug === original)
  if (!isNew && !existing) return { error: 'Cette formation n’existe plus.' }

  let saved: Formation
  try {
    const file = imageFromForm(fd, 'posterFile')
    // Validation complète avant d'enregistrer l'image, pour ne pas garder d'affiche orpheline.
    const draft = formationFromForm(fd, { existing, sessions, poster: file ? '/en-attente' : undefined })
    if (isNew && (draft.slug === NEW || draft.slug === 'sessions')) throw new UserError('Choisissez un autre titre ou une autre adresse.')
    saved = file ? { ...draft, poster: await saveImage(file) } : draft
    await saveFormation(saved, isNew)
    if (file && existing?.poster && existing.poster !== saved.poster) await deleteMediaByUrl(existing.poster)
  } catch (err) {
    if (err instanceof UserError) return { error: err.message }
    console.error('[admin] enregistrement de formation', err)
    return { error: 'Enregistrement impossible. Réessayez dans un instant.' }
  }

  revalidatePath('/formations', 'layout')
  revalidatePath('/admin/formations')
  redirect(`/admin/formations?ok=${encodeURIComponent(`« ${saved.title} » ${isNew ? 'a été ajoutée' : 'a été mise à jour'}.`)}`)
}

const label = 'mb-2 block text-sm font-medium text-zinc-200'
const hint = 'mt-1.5 text-xs text-zinc-500'
const input = `${control} w-full`

function Field({ name, title, hintText, required, children }: { name: string; title: string; hintText?: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={name} className={label}>
        {title} {required && <span className="text-cyan-400">*</span>}
      </label>
      {children}
      {hintText && <p className={hint}>{hintText}</p>}
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className={`${card} p-5 sm:p-6`}>
      <legend className="sr-only">{title}</legend>
      <p className={`${kicker} mb-5`}>{title}</p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">{children}</div>
    </fieldset>
  )
}

export default async function EditFormationPage({ params, searchParams }: { params: { slug: string }; searchParams: Record<string, string | undefined> }) {
  if (!isAdmin()) redirect('/admin/login')
  const { formations, sessions, source } = await loadCatalogue()
  const isNew = params.slug === NEW
  const f = isNew ? undefined : formations.find((x) => x.slug === params.slug)
  if (!isNew && !f) notFound()

  const categories = [...new Set(formations.map((x) => x.category))]
  const defaultSession = f?.session ?? (sessions.some((s) => s.id === searchParams.session) ? searchParams.session : sessions[0]?.id)

  return (
    <AdminShell active="formations">
      <Link href="/admin/formations" className="mb-6 inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-cyan-400 transition-colors">
        <IconifyIcon icon="solar:arrow-left-linear" /> Toutes les formations
      </Link>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl md:text-[2.6rem] font-light tracking-tight text-zinc-100 leading-tight">{f ? f.title : 'Nouvelle formation'}</h1>
        {f && f.statut !== 'masquee' && (
          <a href={`/formations/${f.slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm text-cyan-400 hover:text-cyan-300">
            Voir sur le site <IconifyIcon icon="solar:arrow-right-up-linear" />
          </a>
        )}
      </div>

      {source !== 'base' ? (
        <p role="alert" className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5 text-sm text-zinc-200">
          La base de données n’est pas joignable : les modifications sont désactivées.
        </p>
      ) : sessions.length === 0 ? (
        <p className="rounded-2xl border border-zinc-800 p-5 text-sm text-zinc-300">
          Créez d’abord une session.{' '}
          <Link href="/admin/formations/sessions/nouvelle" className="text-cyan-400 hover:underline">
            Nouvelle session
          </Link>
        </p>
      ) : (
        <AdminForm action={save} submitLabel={isNew ? 'Ajouter la formation' : 'Enregistrer les modifications'} cancelHref="/admin/formations">
          <input type="hidden" name="original" value={f?.slug ?? ''} />

          <Section title="L’essentiel">
            <div className="md:col-span-2">
              <Field name="title" title="Titre de la formation" required>
                <input id="title" name="title" required minLength={3} maxLength={160} defaultValue={f?.title} className={input} placeholder="Ex. Data & Project Management Program" />
              </Field>
            </div>
            {isNew && (
              <div className="md:col-span-2">
                <Field name="slug" title="Adresse de la page (facultatif)" hintText="Laissez vide pour la créer à partir du titre. Elle ne pourra plus être changée ensuite.">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-zinc-500">/formations/</span>
                    <input id="slug" name="slug" maxLength={70} pattern="[a-z0-9-]*" className={input} placeholder="data-project-management" />
                  </div>
                </Field>
              </div>
            )}
            <Field name="session" title="Session" required>
              <select id="session" name="session" required defaultValue={defaultSession} className={input}>
                {sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </Field>
            <Field name="statut" title="Inscriptions">
              <select id="statut" name="statut" defaultValue={f?.statut ?? 'ouverte'} className={input}>
                {FORMATION_STATUTS.map((st) => (
                  <option key={st} value={st}>
                    {FORMATION_STATUT_LABELS[st]}
                  </option>
                ))}
              </select>
            </Field>
            <Field name="category" title="Catégorie">
              <input id="category" name="category" list="categories" maxLength={60} defaultValue={f?.category} className={input} placeholder="Ex. Management" />
              <datalist id="categories">
                {categories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </Field>
            <Field name="icon" title="Icône">
              <select id="icon" name="icon" defaultValue={f?.icon ?? FORMATION_ICONS[0][0]} className={input}>
                {FORMATION_ICONS.map(([icon, name]) => (
                  <option key={icon} value={icon}>
                    {name}
                  </option>
                ))}
              </select>
            </Field>
            <div className="md:col-span-2">
              <Field name="tagline" title="Phrase d’accroche" required>
                <input id="tagline" name="tagline" required maxLength={300} defaultValue={f?.tagline} className={input} placeholder="Ex. Transformez les données en décisions et les projets en résultats." />
              </Field>
            </div>
          </Section>

          <Section title="Dates et format">
            <Field name="startDate" title="Date de démarrage" hintText="Laissez vide pour afficher « Inscriptions ouvertes ».">
              <input id="startDate" name="startDate" type="date" defaultValue={f?.startDate ?? ''} className={input} />
            </Field>
            <Field name="duration" title="Durée" required>
              <input id="duration" name="duration" required maxLength={80} defaultValue={f?.duration} className={input} placeholder="Ex. 3 mois" />
            </Field>
            <Field name="format" title="Format">
              <input id="format" name="format" maxLength={120} defaultValue={f?.format} className={input} placeholder="Ex. Hybride — présentiel et en ligne" />
            </Field>
            <Field name="location" title="Lieu">
              <input id="location" name="location" maxLength={120} defaultValue={f?.location} className={input} placeholder="Ex. Rufisque, Sénégal" />
            </Field>
            <label className="flex items-center gap-2 text-sm text-zinc-200 md:col-span-2">
              <input type="checkbox" name="limitedSeats" defaultChecked={f ? Boolean(f.limitedSeats) : true} className="h-4 w-4 accent-cyan-400" />
              Afficher « Places limitées »
            </label>
          </Section>

          <Section title="Tarifs (FCFA)">
            <Field name="registrationFee" title="Frais d’inscription" required>
              <input id="registrationFee" name="registrationFee" required inputMode="numeric" defaultValue={f?.registrationFee} className={input} placeholder="35000" />
            </Field>
            <Field name="monthlyFee" title="Mensualité" required>
              <input id="monthlyFee" name="monthlyFee" required inputMode="numeric" defaultValue={f?.monthlyFee} className={input} placeholder="25000" />
            </Field>
            <Field name="registrationLabel" title="Libellé de l’inscription" hintText="Facultatif, ex. « Inscription unique » pour une double formation.">
              <input id="registrationLabel" name="registrationLabel" maxLength={60} defaultValue={f?.registrationLabel} className={input} />
            </Field>
            <Field name="bonus" title="Bonus">
              <input id="bonus" name="bonus" maxLength={160} defaultValue={f?.bonus} className={input} placeholder="Ex. Anglais professionnel offert" />
            </Field>
            <div className="md:col-span-2 rounded-xl border border-zinc-800 p-4">
              <label className="flex items-center gap-2 text-sm font-medium text-zinc-200">
                <input type="checkbox" name="doubleEnabled" defaultChecked={Boolean(f?.doubleOffer)} className="h-4 w-4 accent-cyan-400" />
                Proposer le double programme
              </label>
              <p className={hint}>La personne choisit un 2ᵉ programme parmi ceux de la même session qui proposent aussi le double programme.</p>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field name="doubleRegistrationFee" title="Inscription (double)">
                  <input id="doubleRegistrationFee" name="doubleRegistrationFee" inputMode="numeric" defaultValue={f?.doubleOffer?.registrationFee} className={input} placeholder="45000" />
                </Field>
                <Field name="doubleMonthlyFee" title="Mensualité (double)">
                  <input id="doubleMonthlyFee" name="doubleMonthlyFee" inputMode="numeric" defaultValue={f?.doubleOffer?.monthlyFee} className={input} placeholder="45000" />
                </Field>
              </div>
            </div>
          </Section>

          <Section title="Programme et formateur">
            <div className="md:col-span-2">
              <Field
                name="programme"
                title="Programme"
                required
                hintText="Un point par ligne. Pour séparer en modules, commencez une ligne par # suivi du titre du module (ex. « # Module 1 : Droit des affaires »)."
              >
                <textarea
                  id="programme"
                  name="programme"
                  required
                  rows={9}
                  defaultValue={f ? programmeToText(f.programme) : ''}
                  className={`${input} font-mono text-[13px] leading-relaxed`}
                  placeholder={'Management et gestion de la performance\nGestion financière et budgétaire\n…'}
                />
              </Field>
            </div>
            <Field name="trainerName" title="Formateur ou formatrice" hintText="Facultatif.">
              <input id="trainerName" name="trainerName" maxLength={160} defaultValue={f?.trainer?.name} className={input} />
            </Field>
            <Field name="trainerRole" title="Fonction">
              <input id="trainerRole" name="trainerRole" maxLength={200} defaultValue={f?.trainer?.role} className={input} placeholder="Ex. Juriste — 10 ans d’expérience" />
            </Field>
          </Section>

          <fieldset className={`${card} p-5 sm:p-6`}>
            <legend className="sr-only">Affiche</legend>
            <p className={`${kicker} mb-5`}>Affiche</p>
            <PosterField current={f?.poster} required />
          </fieldset>
        </AdminForm>
      )}
    </AdminShell>
  )
}

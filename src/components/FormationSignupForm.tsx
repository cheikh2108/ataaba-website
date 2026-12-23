'use client'

import { useMemo, useState } from 'react'
import IconifyIcon from './IconifyIcon'
import {
  doublePartners,
  findFormation,
  formatFcfa,
  isOpen,
  PROFILS,
  whatsappSignupUrl,
  WHATSAPP_DISPLAY,
  type Formation,
  type FormationSession,
} from '@/data/formations'

const field =
  'w-full px-4 py-3.5 bg-zinc-950/50 border border-zinc-800 rounded-lg text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-cyan-400/50 focus:ring-1 focus:ring-cyan-400/50 transition-all duration-300 font-light'
const label = 'block text-xs tracking-widest text-zinc-500 uppercase mb-3 font-light'

type Status = { kind: 'idle' } | { kind: 'sending' } | { kind: 'saved'; duplicate: boolean } | { kind: 'error'; message: string }

/**
 * Inscription aux formations : la demande est enregistrée sur le site (liste des inscrits
 * dans l'espace admin), puis la personne peut confirmer sur WhatsApp (78 751 72 72).
 */
export default function FormationSignupForm({
  defaultSlug = '',
  formations: catalogue,
  sessions,
}: {
  defaultSlug?: string
  /** Formations visibles sur le site (catalogue géré depuis l'admin) */
  formations: Formation[]
  sessions: FormationSession[]
}) {
  // Seules les formations aux inscriptions ouvertes sont proposées.
  const formations = useMemo(() => catalogue.filter(isOpen), [catalogue])
  const getFormationBySlug = (slug: string) => findFormation(formations, slug)
  const [form, setForm] = useState({
    formation: findFormation(formations, defaultSlug) ? defaultSlug : '',
    formule: 'simple' as 'simple' | 'double',
    formation2: '',
    nom: '',
    prenoms: '',
    telephone: '',
    email: '',
    profil: '',
    site_web: '',
  })
  const [status, setStatus] = useState<Status>({ kind: 'idle' })

  const selected = getFormationBySlug(form.formation)
  const partners = useMemo(() => (selected ? doublePartners(selected, formations) : []), [selected, formations])
  const isDouble = form.formule === 'double' && partners.length > 0
  const second = isDouble ? getFormationBySlug(form.formation2) : undefined

  const set = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setForm((prev) => {
      const next = { ...prev, [name]: value }
      if (name === 'formation') {
        const f = getFormationBySlug(value)
        if (!f?.doubleOffer) next.formule = 'simple'
        next.formation2 = ''
      }
      return next
    })
    if (status.kind === 'error') setStatus({ kind: 'idle' })
  }

  const whatsappUrl = whatsappSignupUrl({
    formation: selected,
    formation2: second,
    name: `${form.prenoms} ${form.nom}`.trim(),
    phone: form.telephone.trim(),
    email: form.email.trim(),
    profile: form.profil,
    recorded: status.kind === 'saved',
  })

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setStatus({ kind: 'sending' })
    try {
      const res = await fetch('/api/inscriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, formule: isDouble ? 'double' : 'simple', formation2: isDouble ? form.formation2 : '' }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data.ok) setStatus({ kind: 'saved', duplicate: Boolean(data.duplicate) })
      else setStatus({ kind: 'error', message: data.error || "L'inscription n'a pas pu être enregistrée." })
    } catch {
      setStatus({ kind: 'error', message: 'Connexion impossible. Vérifiez votre réseau et réessayez.' })
    }
  }

  if (status.kind === 'saved') {
    return (
      <div className="space-y-6" role="status">
        <div className="flex items-start gap-4 rounded-xl border border-cyan-400/30 bg-cyan-400/10 p-5">
          <IconifyIcon icon="solar:check-circle-bold" className="mt-0.5 shrink-0 text-2xl text-cyan-400" />
          <div>
            <p className="text-lg font-light text-zinc-100">
              {status.duplicate ? 'Vous êtes déjà inscrit(e)' : 'Inscription enregistrée'}
            </p>
            <p className="mt-1 text-sm font-light leading-relaxed text-zinc-400">
              {form.prenoms} {form.nom} — {second ? `${selected?.title} + ${second.title}` : selected?.title}. Notre équipe vous
              contacte au {form.telephone} pour confirmer les modalités de paiement.
            </p>
          </div>
        </div>
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="group w-full inline-flex items-center justify-between px-8 py-4 rounded-lg border border-zinc-800 text-zinc-100 hover:border-cyan-400/40 transition-all duration-300"
        >
          <span className="flex items-center gap-3">
            <IconifyIcon icon="logos:whatsapp-icon" className="text-xl" />
            <span className="text-sm tracking-widest font-semibold uppercase">Confirmer aussi sur WhatsApp</span>
          </span>
          <IconifyIcon icon="solar:arrow-right-linear" className="text-2xl group-hover:translate-x-1 transition-transform duration-300" />
        </a>
        <button
          type="button"
          onClick={() => {
            setForm((p) => ({ ...p, nom: '', prenoms: '', telephone: '', email: '', profil: '' }))
            setStatus({ kind: 'idle' })
          }}
          className="text-xs uppercase tracking-widest text-zinc-500 hover:text-cyan-400 transition-colors"
        >
          Inscrire une autre personne
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="relative space-y-6">
      <div>
        <label htmlFor="formation" className={label}>
          Formation choisie <span className="text-cyan-400">*</span>
        </label>
        <select id="formation" name="formation" required value={form.formation} onChange={set} className={field}>
          <option value="">Sélectionnez une formation</option>
          {sessions.filter((s) => formations.some((f) => f.session === s.id)).map((s) => (
            <optgroup key={s.id} label={s.title} className="bg-zinc-950">
              {formations
                .filter((f) => f.session === s.id)
                .map((f) => (
                  <option key={f.slug} value={f.slug} className="bg-zinc-950">
                    {f.title}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </div>

      {partners.length > 0 && selected?.doubleOffer && (
        <fieldset>
          <legend className={label}>Formule</legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(
              [
                ['simple', 'Programme simple', selected.registrationFee, selected.monthlyFee],
                ['double', 'Double programme', selected.doubleOffer.registrationFee, selected.doubleOffer.monthlyFee],
              ] as const
            ).map(([value, title, reg, month]) => (
              <label
                key={value}
                className={`cursor-pointer rounded-lg border px-4 py-3 transition-colors ${
                  form.formule === value ? 'border-cyan-400/60 bg-cyan-400/10' : 'border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <input type="radio" name="formule" value={value} checked={form.formule === value} onChange={set} className="sr-only" />
                <span className="block text-sm text-zinc-100">{title}</span>
                <span className="block text-xs font-light text-zinc-500">
                  Inscription {formatFcfa(reg)} · {formatFcfa(month)} / mois
                </span>
              </label>
            ))}
          </div>
          {isDouble && (
            <div className="mt-4">
              <label htmlFor="formation2" className={label}>
                Deuxième programme <span className="text-cyan-400">*</span>
              </label>
              <select id="formation2" name="formation2" required value={form.formation2} onChange={set} className={field}>
                <option value="">Sélectionnez le deuxième programme</option>
                {partners.map((p) => (
                  <option key={p.slug} value={p.slug} className="bg-zinc-950">
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
          )}
        </fieldset>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label htmlFor="nom" className={label}>
            Nom <span className="text-cyan-400">*</span>
          </label>
          <input id="nom" name="nom" required minLength={2} maxLength={100} value={form.nom} onChange={set} className={field} placeholder="Diop" autoComplete="family-name" />
        </div>
        <div>
          <label htmlFor="prenoms" className={label}>
            Prénom(s) <span className="text-cyan-400">*</span>
          </label>
          <input id="prenoms" name="prenoms" required minLength={2} maxLength={150} value={form.prenoms} onChange={set} className={field} placeholder="Awa Marie" autoComplete="given-name" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label htmlFor="telephone" className={label}>
            Téléphone <span className="text-cyan-400">*</span>
          </label>
          <input id="telephone" name="telephone" type="tel" required value={form.telephone} onChange={set} className={field} placeholder="77 000 00 00" autoComplete="tel" />
        </div>
        <div>
          <label htmlFor="email" className={label}>
            Email
          </label>
          <input id="email" name="email" type="email" value={form.email} onChange={set} className={field} placeholder="vous@exemple.com" autoComplete="email" />
        </div>
      </div>

      <div>
        <label htmlFor="profil" className={label}>
          Vous êtes
        </label>
        <select id="profil" name="profil" value={form.profil} onChange={set} className={field}>
          <option value="">Sélectionnez (facultatif)</option>
          {PROFILS.map((p) => (
            <option key={p} value={p} className="bg-zinc-950">
              {p}
            </option>
          ))}
        </select>
      </div>

      {/* Champ piège pour les robots : invisible pour les visiteurs */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="site_web">Ne pas remplir</label>
        <input id="site_web" name="site_web" tabIndex={-1} autoComplete="off" value={form.site_web} onChange={set} />
      </div>

      <button
        type="submit"
        disabled={status.kind === 'sending'}
        className="group w-full inline-flex items-center justify-between px-8 py-4 rounded-lg bg-cyan-400 text-on-accent hover:bg-cyan-500 disabled:opacity-60 transition-all duration-300"
      >
        <span className="text-sm tracking-widest font-semibold uppercase">
          {status.kind === 'sending' ? 'Enregistrement…' : 'Valider mon inscription'}
        </span>
        <IconifyIcon icon="solar:arrow-right-linear" className="text-2xl group-hover:translate-x-1 transition-transform duration-300" />
      </button>

      {status.kind === 'error' ? (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm font-light text-zinc-300" role="alert">
          <p>{status.message}</p>
          {selected && (
            <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-2 text-cyan-400 hover:text-cyan-300">
              <IconifyIcon icon="logos:whatsapp-icon" /> Envoyer plutôt mon inscription sur WhatsApp
            </a>
          )}
        </div>
      ) : (
        <p className="text-xs text-zinc-500 font-light leading-relaxed">
          Votre inscription est enregistrée par ATAABA, qui vous recontacte pour confirmer la place et les modalités de
          paiement. Questions : {WHATSAPP_DISPLAY}.
        </p>
      )}
    </form>
  )
}

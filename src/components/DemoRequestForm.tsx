'use client'

import { useState } from 'react'
import IconifyIcon from './IconifyIcon'
import WhatsAppRelayButton from './WhatsAppRelayButton'

const field =
  'w-full px-4 py-3.5 bg-zinc-950/50 border border-zinc-800 rounded-lg text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-cyan-400/50 focus:ring-1 focus:ring-cyan-400/50 transition-all duration-300 font-normal'
const label = 'block text-xs tracking-widest text-zinc-500 uppercase mb-3 font-normal'

export interface DemoSolutionOption {
  id: string
  name: string
  sectorName: string
  ready: boolean
}

type Status = { kind: 'idle' } | { kind: 'sending' } | { kind: 'sent' } | { kind: 'error'; message: string }

/** Demande de démonstration d'une solution ATAABA, enregistrée dans l'espace admin. */
export default function DemoRequestForm({ solutions, defaultSolution = '' }: { solutions: DemoSolutionOption[]; defaultSolution?: string }) {
  const [form, setForm] = useState({
    solution: solutions.some((s) => s.id === defaultSolution) ? defaultSolution : '',
    nom: '',
    fonction: '',
    organisation: '',
    telephone: '',
    email: '',
    message: '',
    site_web: '',
  })
  const [status, setStatus] = useState<Status>({ kind: 'idle' })
  const set = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }))
    if (status.kind === 'error') setStatus({ kind: 'idle' })
  }
  const chosen = solutions.find((s) => s.id === form.solution)
  const sectors = [...new Set(solutions.map((s) => s.sectorName))]
  const whatsappLines = (recorded: boolean) => [
    recorded
      ? `Bonjour ATAABA, je viens de demander une démonstration${chosen ? ` de ${chosen.name}` : ''} sur le site.`
      : `Bonjour ATAABA, je souhaite une démonstration${chosen ? ` de ${chosen.name}` : ''}.`,
    form.nom && `Nom : ${form.nom}`,
    form.fonction && `Fonction : ${form.fonction}`,
    form.organisation && `Structure : ${form.organisation}`,
    form.telephone && `Téléphone : ${form.telephone}`,
    form.email && `E-mail : ${form.email}`,
    form.message && `Besoin : ${form.message}`,
  ]

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setStatus({ kind: 'sending' })
    try {
      const res = await fetch('/api/demo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data.ok) setStatus({ kind: 'sent' })
      else setStatus({ kind: 'error', message: data.error || "La demande n'a pas pu être envoyée." })
    } catch {
      setStatus({ kind: 'error', message: 'Connexion impossible. Vérifiez votre réseau et réessayez.' })
    }
  }

  if (status.kind === 'sent') {
    return (
      <div className="space-y-4">
      <div role="status" className="flex items-start gap-4 rounded-xl border border-cyan-400/30 bg-cyan-400/10 p-6">
        <IconifyIcon icon="solar:check-circle-bold" className="mt-0.5 shrink-0 text-2xl text-cyan-400" />
        <div>
          <p className="text-lg font-normal text-zinc-100">Demande envoyée</p>
          <p className="mt-1 text-sm leading-relaxed text-zinc-400">
            Merci {form.nom.split(' ')[0]}. Notre équipe vous appelle au {form.telephone} pour convenir d’un créneau
            {chosen ? ` et vous présenter ${chosen.name}` : ''}.
          </p>
        </div>
      </div>
      <WhatsAppRelayButton lines={whatsappLines(true)} />
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="relative space-y-6">
      <div>
        <label htmlFor="solution" className={label}>
          Solution qui vous intéresse
        </label>
        <select id="solution" name="solution" value={form.solution} onChange={set} className={field}>
          <option value="" className="bg-zinc-950">
            Je ne sais pas encore, conseillez-moi
          </option>
          {sectors.map((sector) => (
            <optgroup key={sector} label={sector} className="bg-zinc-950">
              {solutions
                .filter((s) => s.sectorName === sector)
                .map((s) => (
                  <option key={s.id} value={s.id} className="bg-zinc-950">
                    {s.name}
                    {s.ready ? '' : ' (bientôt disponible)'}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label htmlFor="nom" className={label}>
            Nom complet <span className="text-cyan-400">*</span>
          </label>
          <input id="nom" name="nom" required minLength={2} maxLength={160} value={form.nom} onChange={set} className={field} autoComplete="name" />
        </div>
        <div>
          <label htmlFor="fonction" className={label}>
            Fonction
          </label>
          <input id="fonction" name="fonction" maxLength={120} value={form.fonction} onChange={set} className={field} placeholder="Ex. Directeur administratif" />
        </div>
      </div>

      <div>
        <label htmlFor="organisation" className={label}>
          Entreprise / organisation <span className="text-cyan-400">*</span>
        </label>
        <input id="organisation" name="organisation" required minLength={2} maxLength={160} value={form.organisation} onChange={set} className={field} autoComplete="organization" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label htmlFor="telephone" className={label}>
            Téléphone <span className="text-cyan-400">*</span>
          </label>
          <input id="telephone" name="telephone" type="tel" required value={form.telephone} onChange={set} className={field} placeholder="77 123 45 67" autoComplete="tel" />
        </div>
        <div>
          <label htmlFor="email" className={label}>
            Email <span className="text-cyan-400">*</span>
          </label>
          <input id="email" name="email" type="email" required value={form.email} onChange={set} className={field} placeholder="vous@exemple.com" autoComplete="email" />
        </div>
      </div>

      <div>
        <label htmlFor="message" className={label}>
          Votre besoin
        </label>
        <textarea
          id="message"
          name="message"
          rows={4}
          maxLength={3000}
          value={form.message}
          onChange={set}
          className={`${field} resize-none`}
          placeholder="Ex. nombre d’utilisateurs, ce que vous voulez suivre, vos disponibilités…"
        />
      </div>

      <input
        type="text"
        name="site_web"
        value={form.site_web}
        onChange={set}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="absolute -left-[9999px] h-0 w-0 opacity-0"
      />

      {status.kind === 'error' && (
        <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-zinc-200">
          {status.message} Vous pouvez envoyer votre demande sur WhatsApp à la place.
        </p>
      )}
      {status.kind === 'error' && <WhatsAppRelayButton lines={whatsappLines(false)} label="Envoyer sur WhatsApp" />}

      <button
        type="submit"
        disabled={status.kind === 'sending'}
        className="group w-full inline-flex items-center justify-between px-8 py-4 rounded-lg bg-cyan-400 text-on-accent hover:bg-cyan-500 disabled:opacity-60 transition-all duration-300"
      >
        <span className="flex items-center gap-3">
          {status.kind === 'sending' && <IconifyIcon icon="solar:refresh-linear" className="text-xl animate-spin" />}
          <span className="text-sm tracking-widest font-semibold uppercase">{status.kind === 'sending' ? 'Envoi en cours…' : 'Demander ma démo'}</span>
        </span>
        <IconifyIcon icon="solar:arrow-right-linear" className="text-2xl group-hover:translate-x-1 transition-transform duration-300" />
      </button>
    </form>
  )
}

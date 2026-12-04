'use client'

import { useState } from 'react'
import IconifyIcon from './IconifyIcon'
import { formations, getFormationBySlug, whatsappSignupUrl, WHATSAPP_DISPLAY } from '@/data/formations'

const field =
  'w-full px-4 py-3.5 bg-zinc-950/50 border border-zinc-800 rounded-lg text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-cyan-400/50 focus:ring-1 focus:ring-cyan-400/50 transition-all duration-300 font-light'
const label = 'block text-xs tracking-widest text-zinc-500 uppercase mb-3 font-light'

/**
 * Inscription par WhatsApp : le formulaire prépare le message et ouvre la conversation
 * avec ATAABA (78 751 72 72). Aucune donnée n'est stockée sur le site.
 */
export default function FormationSignupForm({ defaultSlug = '' }: { defaultSlug?: string }) {
  const [form, setForm] = useState({ formation: defaultSlug, name: '', phone: '', email: '', profile: '' })
  const [sent, setSent] = useState(false)

  const set = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const url = whatsappSignupUrl({
      formation: getFormationBySlug(form.formation),
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      profile: form.profile,
    })
    window.open(url, '_blank', 'noopener,noreferrer')
    setSent(true)
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <div>
        <label htmlFor="formation" className={label}>
          Formation choisie <span className="text-cyan-400">*</span>
        </label>
        <select id="formation" name="formation" required value={form.formation} onChange={set} className={field}>
          <option value="">Sélectionnez une formation</option>
          {formations.map((f) => (
            <option key={f.slug} value={f.slug} className="bg-zinc-950">
              {f.title}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="name" className={label}>
          Nom complet <span className="text-cyan-400">*</span>
        </label>
        <input id="name" name="name" required value={form.name} onChange={set} className={field} placeholder="Votre nom et prénom" autoComplete="name" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label htmlFor="phone" className={label}>
            Téléphone <span className="text-cyan-400">*</span>
          </label>
          <input id="phone" name="phone" type="tel" required value={form.phone} onChange={set} className={field} placeholder="77 000 00 00" autoComplete="tel" />
        </div>
        <div>
          <label htmlFor="email" className={label}>
            Email
          </label>
          <input id="email" name="email" type="email" value={form.email} onChange={set} className={field} placeholder="vous@exemple.com" autoComplete="email" />
        </div>
      </div>

      <div>
        <label htmlFor="profile" className={label}>
          Vous êtes
        </label>
        <select id="profile" name="profile" value={form.profile} onChange={set} className={field}>
          <option value="">Sélectionnez (facultatif)</option>
          {['Étudiant(e)', 'Salarié(e)', "Chef d'entreprise / entrepreneur", "En recherche d'emploi", 'Autre'].map((p) => (
            <option key={p} value={p} className="bg-zinc-950">
              {p}
            </option>
          ))}
        </select>
      </div>

      <button
        type="submit"
        className="group w-full inline-flex items-center justify-between px-8 py-4 rounded-lg bg-cyan-400 text-on-accent hover:bg-cyan-500 transition-all duration-300"
      >
        <span className="flex items-center gap-3">
          <IconifyIcon icon="logos:whatsapp-icon" className="text-xl" />
          <span className="text-sm tracking-widest font-semibold uppercase">Envoyer mon inscription</span>
        </span>
        <IconifyIcon icon="solar:arrow-right-linear" className="text-2xl group-hover:translate-x-1 transition-transform duration-300" />
      </button>

      <p className="text-xs text-zinc-500 font-light leading-relaxed">
        {sent ? (
          <span className="text-cyan-400">
            WhatsApp s&apos;est ouvert avec votre demande : appuyez sur « Envoyer » pour finaliser. Rien ne s&apos;est ouvert ?
            Écrivez-nous au {WHATSAPP_DISPLAY}.
          </span>
        ) : (
          <>Votre demande s&apos;ouvre dans WhatsApp, prête à être envoyée à ATAABA ({WHATSAPP_DISPLAY}). Notre équipe vous confirme l&apos;inscription et les modalités de paiement.</>
        )}
      </p>
    </form>
  )
}

'use client'

import { useRef, useState } from 'react'


/** Statut de suivi d'un inscrit : change dès la sélection (formulaire envoyé à l'action serveur). */
export default function StatusSelect({
  id,
  value,
  options,
  action,
  name,
  tone,
}: {
  id: number | string
  value: string
  options: { value: string; label: string }[]
  action: (formData: FormData) => void
  name: string
  /** Couleur par valeur : nouveau (cyan), contacte (ambre), paye (vert), annule (gris). Par défaut : la valeur elle-même. */
  tone?: Record<string, 'nouveau' | 'contacte' | 'paye' | 'annule'>
}) {
  const formRef = useRef<HTMLFormElement>(null)
  const [current, setCurrent] = useState(value)
  return (
    <form ref={formRef} action={action}>
      <input type="hidden" name="id" value={id} />
      <label className="sr-only" htmlFor={`statut-${id}`}>
        Statut de {name}
      </label>
      <select
        id={`statut-${id}`}
        name="statut"
        value={current}
        onChange={(e) => {
          setCurrent(e.target.value)
          formRef.current?.requestSubmit()
        }}
        className={`admin-status cursor-pointer appearance-none rounded-full border py-1 pl-3 pr-7 text-xs font-semibold uppercase tracking-wider outline-none transition-colors focus-visible:ring-2 focus-visible:ring-cyan-400 admin-status--${tone?.[current] ?? current}`}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value} className="bg-zinc-950 text-zinc-100">
            {o.label}
          </option>
        ))}
      </select>
    </form>
  )
}

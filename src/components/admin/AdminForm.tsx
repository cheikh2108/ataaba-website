'use client'

import { useFormState, useFormStatus } from 'react-dom'
import IconifyIcon from '@/components/IconifyIcon'

export type FormResult = { error?: string } | undefined

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex items-center justify-center gap-2 rounded-full bg-cyan-400 px-6 py-3 text-sm font-semibold text-on-accent hover:bg-cyan-500 transition-colors disabled:opacity-60"
    >
      {pending ? <IconifyIcon icon="solar:refresh-linear" className="animate-spin text-base" /> : <IconifyIcon icon="solar:diskette-linear" className="text-base" />}
      {pending ? 'Enregistrement…' : label}
    </button>
  )
}

/**
 * Formulaire de l'admin relié à une action serveur : affiche l'erreur renvoyée sans perdre la saisie.
 * En cas de succès, l'action redirige.
 */
export default function AdminForm({
  action,
  children,
  submitLabel = 'Enregistrer',
  cancelHref,
}: {
  action: (prev: FormResult, formData: FormData) => Promise<FormResult>
  children: React.ReactNode
  submitLabel?: string
  cancelHref?: string
}) {
  const [state, formAction] = useFormState(action, undefined)
  return (
    <form action={formAction} className="space-y-6">
      {children}
      {state?.error && (
        <p role="alert" className="flex items-start gap-2 rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-zinc-100">
          <IconifyIcon icon="solar:danger-triangle-linear" className="mt-0.5 shrink-0 text-lg text-red-500" />
          {state.error}
        </p>
      )}
      <div className="sticky bottom-4 z-10 flex flex-wrap items-center gap-3 rounded-2xl border border-zinc-800 bg-zinc-950/90 p-3 backdrop-blur">
        <SubmitButton label={submitLabel} />
        {cancelHref && (
          <a href={cancelHref} className="rounded-full px-4 py-2.5 text-sm font-medium text-zinc-400 hover:text-zinc-100 transition-colors">
            Annuler
          </a>
        )}
      </div>
    </form>
  )
}

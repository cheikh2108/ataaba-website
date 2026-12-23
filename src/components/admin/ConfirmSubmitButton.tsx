'use client'

/** Bouton d'envoi qui demande une confirmation avant de soumettre le formulaire (ex. suppression). */
export default function ConfirmSubmitButton({
  message,
  className,
  children,
  label,
}: {
  message: string
  className?: string
  children: React.ReactNode
  label?: string
}) {
  return (
    <button
      type="submit"
      aria-label={label}
      title={label}
      className={className}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault()
      }}
    >
      {children}
    </button>
  )
}

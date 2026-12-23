import IconifyIcon from './IconifyIcon'
import { WHATSAPP_NUMBER } from '@/data/formations'

/** Ouvre WhatsApp vers ATAABA avec le message déjà rempli (la personne n'a plus qu'à l'envoyer). */
export default function WhatsAppRelayButton({ lines, label = 'Envoyer aussi sur WhatsApp' }: { lines: (string | false | undefined)[]; label?: string }) {
  const text = lines.filter(Boolean).join('\n')
  return (
    <a
      href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`}
      target="_blank"
      rel="noopener noreferrer"
      className="group w-full inline-flex items-center justify-between px-8 py-4 rounded-lg border border-zinc-800 text-zinc-100 hover:border-emerald-500/50 transition-all duration-300"
    >
      <span className="flex items-center gap-3">
        <IconifyIcon icon="logos:whatsapp-icon" className="text-xl" />
        <span className="text-sm tracking-widest font-semibold uppercase">{label}</span>
      </span>
      <IconifyIcon icon="solar:arrow-right-linear" className="text-2xl group-hover:translate-x-1 transition-transform duration-300" />
    </a>
  )
}

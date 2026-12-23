import Image from 'next/image'
import Link from 'next/link'
import IconifyIcon from '@/components/IconifyIcon'
import ThemeToggle from '@/components/ThemeToggle'
import { logout } from '@/app/admin/actions'
import { isDatabaseConfigured } from '@/lib/db'
import { countNewInscriptions } from '@/lib/inscriptions'
import { countNewMessages } from '@/lib/messages'
import { countNewDemos } from '@/lib/demos'
import { kicker } from './ui'

export type AdminSection = 'inscriptions' | 'messages' | 'demos' | 'formations' | 'parametres'

const SECTIONS: { id: AdminSection; href: string; label: string; icon: string }[] = [
  { id: 'inscriptions', href: '/admin/inscriptions', label: 'Inscriptions', icon: 'solar:users-group-rounded-linear' },
  { id: 'messages', href: '/admin/messages', label: 'Messages', icon: 'solar:letter-linear' },
  { id: 'demos', href: '/admin/demos', label: 'Demandes de démo', icon: 'solar:monitor-smartphone-linear' },
  { id: 'formations', href: '/admin/formations', label: 'Formations', icon: 'solar:book-2-linear' },
  { id: 'parametres', href: '/admin/parametres', label: 'Paramètres', icon: 'solar:settings-linear' },
]

const safeCount = (fn: () => Promise<number>) => fn().catch(() => 0)

/** Cadre commun de l'espace admin : en-tête, navigation avec compteurs de nouveautés. */
export default async function AdminShell({ active, children }: { active: AdminSection; children: React.ReactNode }) {
  const counts: Partial<Record<AdminSection, number>> = {}
  if (isDatabaseConfigured()) {
    const [i, m, d] = await Promise.all([safeCount(countNewInscriptions), safeCount(countNewMessages), safeCount(countNewDemos)])
    Object.assign(counts, { inscriptions: i, messages: m, demos: d })
  }

  return (
    <div className="mx-auto max-w-7xl font-normal text-zinc-300">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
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

      <nav aria-label="Sections de l’espace admin" className="mb-10 -mx-1 overflow-x-auto border-b border-zinc-800">
        <ul className="flex min-w-max gap-1 px-1">
          {SECTIONS.map((s) => {
            const current = s.id === active
            const n = counts[s.id] ?? 0
            return (
              <li key={s.id}>
                <Link
                  href={s.href}
                  aria-current={current ? 'page' : undefined}
                  className={`relative -mb-px flex items-center gap-2 border-b-2 px-3 py-3 text-sm transition-colors ${
                    current ? 'border-cyan-400 text-zinc-100 font-semibold' : 'border-transparent text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  <IconifyIcon icon={s.icon} className={`text-lg ${current ? 'text-cyan-400' : ''}`} />
                  {s.label}
                  {n > 0 && (
                    <span
                      className="min-w-[1.35rem] rounded-full bg-cyan-400 px-1.5 py-0.5 text-center text-[11px] font-bold leading-none text-on-accent tabular-nums"
                      title={`${n} nouveau${n > 1 ? 'x' : ''}`}
                    >
                      {n}
                    </span>
                  )}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      {children}
    </div>
  )
}

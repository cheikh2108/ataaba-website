import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import IconifyIcon from '@/components/IconifyIcon'
import { ADMIN_COOKIE, checkPassword, createSessionToken, isAdmin, isAdminConfigured, tooManyLoginAttempts } from '@/lib/admin-auth'

export const dynamic = 'force-dynamic'

async function login(formData: FormData) {
  'use server'
  const ip = headers().get('x-forwarded-for')?.split(',')[0]?.trim() || 'inconnu'
  if (tooManyLoginAttempts(ip)) redirect('/admin/login?erreur=trop')
  if (!checkPassword(String(formData.get('password') ?? ''))) redirect('/admin/login?erreur=mdp')
  const { value, maxAge } = createSessionToken()
  cookies().set(ADMIN_COOKIE, value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge,
  })
  redirect('/admin/inscriptions')
}

const MESSAGES: Record<string, string> = {
  mdp: 'Mot de passe incorrect.',
  trop: 'Trop de tentatives. Réessayez dans un quart d’heure.',
}

export default function AdminLoginPage({ searchParams }: { searchParams: { erreur?: string } }) {
  if (isAdmin()) redirect('/admin/inscriptions')
  const configured = isAdminConfigured()
  const error = searchParams.erreur ? MESSAGES[searchParams.erreur] : null

  return (
    <div className="mx-auto mt-[10vh] max-w-sm font-normal text-zinc-300">
      <Link href="/" className="mb-10 inline-flex items-center gap-2 text-sm font-medium text-zinc-400 hover:text-cyan-400 transition-colors">
        <IconifyIcon icon="solar:arrow-left-linear" /> Retour au site
      </Link>
      <p className="text-xs tracking-widest text-cyan-400 uppercase font-medium mb-3">ATAABA · Espace admin</p>
      <h1 className="text-3xl font-light text-zinc-100 tracking-tight mb-8">Inscriptions aux formations</h1>
      {configured ? (
        <form action={login} className="space-y-4 rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-6 backdrop-blur-sm">
          <label htmlFor="password" className="block text-xs tracking-widest text-zinc-400 uppercase font-medium">
            Mot de passe
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required
            autoFocus
            autoComplete="current-password"
            className="w-full px-4 py-3 bg-zinc-950/50 border border-zinc-800 rounded-lg text-zinc-100 focus:outline-none focus:border-cyan-400/50 focus:ring-1 focus:ring-cyan-400/50"
          />
          {error && (
            <p role="alert" className="text-sm text-red-400">
              {error}
            </p>
          )}
          <button type="submit" className="w-full rounded-lg bg-cyan-400 px-6 py-3 text-sm font-semibold uppercase tracking-widest text-on-accent hover:bg-cyan-500 transition-colors">
            Se connecter
          </button>
        </form>
      ) : (
        <p className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-6 text-sm text-zinc-300">
          L’espace admin n’est pas encore configuré : ajoutez la variable d’environnement <code className="text-zinc-200">ADMIN_PASSWORD</code> dans
          hPanel puis redémarrez l’application.
        </p>
      )}
    </div>
  )
}

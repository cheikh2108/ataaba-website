import { redirect } from 'next/navigation'
import IconifyIcon from '@/components/IconifyIcon'
import AdminShell from '@/components/admin/AdminShell'
import { card, ghostButton, kicker } from '@/components/admin/ui'
import { isAdmin } from '@/lib/admin-auth'
import { loadCatalogue } from '@/lib/catalogue'
import { isDatabaseConfigured } from '@/lib/db'
import { notificationsConfigured, notify } from '@/lib/notify'

export const dynamic = 'force-dynamic'

async function sendTest() {
  'use server'
  if (!isAdmin()) redirect('/admin/login')
  const res = await notify({
    subject: 'Test des notifications — site ATAABA',
    intro: 'Les notifications du site fonctionnent : vous recevrez un e-mail à chaque inscription, message ou demande de démo.',
    fields: [['Envoyé le', new Date().toLocaleString('fr-FR', { timeZone: 'Africa/Dakar' })]],
    adminPath: '/admin/parametres',
  })
  redirect(
    `/admin/parametres?${res.sent ? 'ok=1' : `erreur=${encodeURIComponent(res.error === 'non configuré' ? 'Les notifications ne sont pas configurées.' : `Envoi refusé par le serveur e-mail : ${res.error ?? 'erreur inconnue'}`)}`}`
  )
}

function Status({ ok, label, detail }: { ok: boolean; label: string; detail: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <IconifyIcon icon={ok ? 'solar:check-circle-bold' : 'solar:danger-circle-bold'} className={`mt-0.5 shrink-0 text-2xl ${ok ? 'text-emerald-500' : 'text-amber-500'}`} />
      <div>
        <p className="text-base text-zinc-100">{label}</p>
        <div className="mt-1 text-sm leading-relaxed text-zinc-400">{detail}</div>
      </div>
    </div>
  )
}

const code = 'rounded bg-zinc-900 px-1.5 py-0.5 font-mono text-[13px] text-zinc-200'

export default async function AdminSettingsPage({ searchParams }: { searchParams: Record<string, string | undefined> }) {
  if (!isAdmin()) redirect('/admin/login')
  const db = isDatabaseConfigured()
  const catalogue = await loadCatalogue()
  const mail = notificationsConfigured()

  return (
    <AdminShell active="parametres">
      <h1 className="mb-8 text-3xl md:text-[2.6rem] font-light tracking-tight text-zinc-100 leading-none">Paramètres</h1>

      {searchParams.ok && (
        <p role="status" className="mb-6 flex items-center gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-zinc-100">
          <IconifyIcon icon="solar:check-circle-linear" className="text-lg text-emerald-500" /> E-mail de test envoyé à {mail?.to}. Vérifiez la boîte de réception (et les
          spams).
        </p>
      )}
      {searchParams.erreur && (
        <p role="alert" className="mb-6 flex items-start gap-2 rounded-2xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-zinc-100">
          <IconifyIcon icon="solar:danger-triangle-linear" className="mt-0.5 shrink-0 text-lg text-red-500" /> {searchParams.erreur}
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <section className={`${card} p-6`}>
          <p className={`${kicker} mb-5`}>Base de données</p>
          <Status
            ok={db && catalogue.source === 'base'}
            label={db ? (catalogue.source === 'base' ? 'Connectée' : 'Configurée mais injoignable') : 'Non configurée'}
            detail={
              db && catalogue.source === 'base' ? (
                <>Inscriptions, messages, demandes de démo et formations sont enregistrés dans la base MySQL Hostinger.</>
              ) : (
                <>
                  Vérifiez la variable <span className={code}>DATABASE_URL</span> dans hPanel → Node.js → Variables d’environnement, puis redémarrez l’application.
                </>
              )
            }
          />
        </section>

        <section className={`${card} p-6`}>
          <p className={`${kicker} mb-5`}>Notifications par e-mail</p>
          <Status
            ok={Boolean(mail)}
            label={mail ? 'Activées' : 'Pas encore activées'}
            detail={
              mail ? (
                <>
                  Un e-mail part vers <span className="text-zinc-200">{mail.to}</span> à chaque nouvelle inscription, message ou demande de démo.
                </>
              ) : (
                <>Recevez un e-mail à chaque nouvelle inscription, message ou demande de démo. Voir la marche à suivre ci-dessous.</>
              )
            }
          />
          {mail && (
            <form action={sendTest} className="mt-5">
              <button type="submit" className={ghostButton}>
                <IconifyIcon icon="solar:letter-unread-linear" className="text-base" /> Envoyer un e-mail de test
              </button>
            </form>
          )}
        </section>
      </div>

      <section className={`${card} mt-3 p-6`}>
        <p className={`${kicker} mb-4`}>Activer les notifications</p>
        <ol className="list-decimal space-y-3 pl-5 text-sm leading-relaxed text-zinc-300">
          <li>
            Dans hPanel → <strong className="text-zinc-100">E-mails</strong>, créez une boîte qui servira à envoyer, par exemple{' '}
            <span className={code}>notifications@ataabaexpertise.org</span>.
          </li>
          <li>
            Dans hPanel → <strong className="text-zinc-100">Node.js</strong> → <strong className="text-zinc-100">Variables d’environnement</strong>, ajoutez :
            <ul className="mt-2 space-y-1.5">
              <li>
                <span className={code}>SMTP_HOST</span> = <span className={code}>smtp.hostinger.com</span>
              </li>
              <li>
                <span className={code}>SMTP_PORT</span> = <span className={code}>465</span>
              </li>
              <li>
                <span className={code}>SMTP_USER</span> = l’adresse de la boîte créée
              </li>
              <li>
                <span className={code}>SMTP_PASSWORD</span> = son mot de passe
              </li>
              <li>
                <span className={code}>NOTIFY_EMAIL</span> = l’adresse qui reçoit les alertes (plusieurs possibles, séparées par des virgules)
              </li>
            </ul>
          </li>
          <li>Redémarrez l’application, revenez sur cette page et cliquez sur « Envoyer un e-mail de test ».</li>
        </ol>
      </section>

      <section className={`${card} mt-3 p-6`}>
        <p className={`${kicker} mb-4`}>Accès à l’espace admin</p>
        <p className="text-sm leading-relaxed text-zinc-300">
          Le mot de passe se change dans hPanel avec la variable <span className={code}>ADMIN_PASSWORD</span> (puis redémarrage). Une connexion reste valable
          12 heures.
        </p>
      </section>
    </AdminShell>
  )
}

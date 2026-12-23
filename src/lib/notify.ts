import 'server-only'
import nodemailer from 'nodemailer'

// Notifications e-mail envoyées à l'équipe ATAABA à chaque nouvelle inscription,
// message de contact ou demande de démo.
//
// Variables d'environnement (hPanel → Node.js → Variables d'environnement) :
//   SMTP_HOST      ex. smtp.hostinger.com
//   SMTP_PORT      465 (SSL) ou 587 (STARTTLS) — 465 par défaut
//   SMTP_USER      adresse e-mail qui envoie, ex. notifications@ataabaexpertise.org
//   SMTP_PASSWORD  mot de passe de cette boîte e-mail
//   NOTIFY_EMAIL   destinataire(s), séparés par des virgules — SMTP_USER par défaut
//   SMTP_FROM      expéditeur affiché (facultatif)
// Sans ces variables, rien n'est envoyé et le site fonctionne normalement.

const env = (...names: string[]) => names.map((n) => process.env[n]?.trim()).find((v) => v)

function config() {
  const host = env('SMTP_HOST')
  const user = env('SMTP_USER')
  const pass = env('SMTP_PASSWORD', 'SMTP_PASS')
  if (!host || !user || !pass) return null
  const port = Number(env('SMTP_PORT') ?? 465)
  const to = env('NOTIFY_EMAIL', 'NOTIFICATION_EMAIL') ?? user
  const from = env('SMTP_FROM') ?? `ATAABA — site web <${user}>`
  return { host, port, user, pass, to, from }
}

export function notificationsConfigured() {
  const c = config()
  return c ? { to: c.to, from: c.from } : null
}

export function siteUrl() {
  return (env('SITE_URL', 'NEXT_PUBLIC_SITE_URL') ?? 'https://ataabaexpertise.org').replace(/\/$/, '')
}

let transporter: nodemailer.Transporter | null = null
function getTransporter(c: NonNullable<ReturnType<typeof config>>) {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: c.host,
      port: c.port,
      secure: c.port === 465,
      auth: { user: c.user, pass: c.pass },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    })
  }
  return transporter
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export interface Notification {
  subject: string
  intro: string
  fields: [label: string, value: string | null | undefined][]
  /** Chemin de l'admin où traiter la demande, ex. /admin/messages */
  adminPath: string
  replyTo?: string
}

/** Envoie la notification. Ne lève jamais d'erreur : un échec d'envoi ne doit pas bloquer le formulaire. */
export async function notify(n: Notification): Promise<{ sent: boolean; error?: string }> {
  const c = config()
  if (!c) return { sent: false, error: 'non configuré' }
  const link = `${siteUrl()}${n.adminPath}`
  const rows = n.fields.filter(([, v]) => v)
  const text = [n.intro, '', ...rows.map(([k, v]) => `${k} : ${v}`), '', `Voir dans l'espace admin : ${link}`].join('\n')
  const html = `<!doctype html><html><body style="margin:0;background:#f4f5f7;font-family:Arial,Helvetica,sans-serif;color:#18181b">
<div style="max-width:560px;margin:0 auto;padding:28px 16px">
  <div style="background:#ffffff;border:1px solid #e4e4e7;border-radius:14px;overflow:hidden">
    <div style="background:#1e3a6b;color:#ffffff;padding:18px 24px;font-size:13px;letter-spacing:.12em;text-transform:uppercase">ATAABA · site web</div>
    <div style="padding:24px">
      <p style="margin:0 0 18px;font-size:16px;line-height:1.5">${esc(n.intro)}</p>
      <table style="width:100%;border-collapse:collapse;font-size:14px">
        ${rows
          .map(
            ([k, v]) =>
              `<tr><td style="padding:8px 12px 8px 0;color:#71717a;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:8px 0;white-space:pre-wrap">${esc(String(v))}</td></tr>`
          )
          .join('')}
      </table>
      <a href="${esc(link)}" style="display:inline-block;margin-top:22px;background:#0e7490;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:999px;font-size:14px;font-weight:bold">Ouvrir l'espace admin</a>
    </div>
  </div>
  <p style="font-size:12px;color:#a1a1aa;text-align:center;margin-top:14px">E-mail automatique envoyé par ataabaexpertise.org</p>
</div></body></html>`

  try {
    await getTransporter(c).sendMail({ from: c.from, to: c.to, replyTo: n.replyTo || undefined, subject: n.subject, text, html })
    return { sent: true }
  } catch (err) {
    transporter = null
    const message = err instanceof Error ? err.message : String(err)
    console.error('[notify] envoi impossible :', message)
    return { sent: false, error: message }
  }
}

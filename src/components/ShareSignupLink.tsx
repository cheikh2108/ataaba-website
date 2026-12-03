'use client'

import { useEffect, useState } from 'react'
import IconifyIcon from './IconifyIcon'

/** Lien d'inscription à partager (copie + envoi WhatsApp). */
export default function ShareSignupLink({ path, title }: { path: string; title: string }) {
  const [url, setUrl] = useState(`https://ataabaexpertise.com${path}`)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    setUrl(`${window.location.origin}${path}`)
  }, [path])

  useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(t)
  }, [copied])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
    } catch {
      window.prompt('Copiez le lien :', url)
    }
  }

  const share = `https://wa.me/?text=${encodeURIComponent(`${title} — inscription : ${url}`)}`

  return (
    <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/40 p-5">
      <p className="text-xs tracking-widest text-zinc-500 uppercase font-light mb-3">Lien d&apos;inscription</p>
      <div className="flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950/60 px-3 py-2.5">
        <code className="flex-1 truncate text-xs text-zinc-300">{url}</code>
        <button
          type="button"
          onClick={copy}
          aria-label="Copier le lien d'inscription"
          className="shrink-0 rounded-md p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-cyan-400 transition-colors"
        >
          <IconifyIcon icon={copied ? 'solar:check-circle-linear' : 'solar:copy-linear'} className="text-lg" />
        </button>
      </div>
      <a
        href={share}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-400 hover:text-cyan-300 transition-colors"
      >
        <IconifyIcon icon="solar:share-linear" className="text-sm" />
        Partager sur WhatsApp
      </a>
      {copied && <span className="ml-3 text-xs text-cyan-400">Lien copié</span>}
    </div>
  )
}

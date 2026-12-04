'use client'

import { useEffect, useState } from 'react'
import IconifyIcon from './IconifyIcon'

export const THEME_STORAGE_KEY = 'ataaba-theme'

/** Bascule mode sombre / mode clair. Le choix est mémorisé dans le navigateur. */
export default function ThemeToggle({ className = '' }: { className?: string }) {
  const [light, setLight] = useState(false)

  useEffect(() => {
    setLight(document.documentElement.classList.contains('light'))
  }, [])

  const toggle = () => {
    const root = document.documentElement
    const next = !root.classList.contains('light')
    root.classList.add('theme-switching')
    root.classList.toggle('light', next)
    setLight(next)
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next ? 'light' : 'dark')
    } catch {
      /* stockage indisponible : le choix vaut pour la page en cours */
    }
    window.setTimeout(() => root.classList.remove('theme-switching'), 350)
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={light ? 'Passer en mode sombre' : 'Passer en mode clair'}
      aria-pressed={light}
      title={light ? 'Mode sombre' : 'Mode clair'}
      className={`flex items-center justify-center w-11 h-11 rounded-full border border-zinc-800 text-zinc-400 hover:text-cyan-400 hover:border-cyan-400/50 transition-colors active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${className}`}
    >
      <IconifyIcon icon={light ? 'solar:moon-linear' : 'solar:sun-2-linear'} className="text-xl" />
    </button>
  )
}

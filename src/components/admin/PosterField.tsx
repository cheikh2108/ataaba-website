'use client'

import { useEffect, useState } from 'react'
import IconifyIcon from '@/components/IconifyIcon'

/** Choix de l'affiche avec aperçu immédiat. */
export default function PosterField({
  current,
  label = 'Affiche',
  allowRemove = false,
  required = false,
}: {
  current?: string
  label?: string
  allowRemove?: boolean
  required?: boolean
}) {
  const [preview, setPreview] = useState<string | undefined>(current)
  const [error, setError] = useState('')
  const [removed, setRemoved] = useState(false)

  useEffect(() => () => {
    if (preview?.startsWith('blob:')) URL.revokeObjectURL(preview)
  }, [preview])

  return (
    <div className="grid grid-cols-[7rem_1fr] sm:grid-cols-[9rem_1fr] gap-4 items-start">
      <div className="aspect-[4/5] overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900">
        {preview && !removed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="Aperçu de l’affiche" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-zinc-500">
            <IconifyIcon icon="solar:gallery-linear" className="text-2xl" />
            <span className="text-[11px]">Aucune</span>
          </div>
        )}
      </div>
      <div>
        <label htmlFor="posterFile" className="mb-2 block text-sm font-medium text-zinc-200">
          {label} {required && !current && <span className="text-cyan-400">*</span>}
        </label>
        <input
          id="posterFile"
          name="posterFile"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          required={required && !current}
          onChange={(e) => {
            const file = e.target.files?.[0]
            setError('')
            if (!file) return setPreview(current)
            if (file.size > 5 * 1024 * 1024) {
              setError('Image trop lourde : 5 Mo maximum.')
              e.target.value = ''
              return
            }
            setRemoved(false)
            setPreview(URL.createObjectURL(file))
          }}
          className="block w-full text-sm text-zinc-300 file:mr-3 file:rounded-full file:border-0 file:bg-zinc-100 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-background hover:file:bg-zinc-300"
        />
        <p className="mt-2 text-xs text-zinc-500">JPG, PNG ou WebP, 5 Mo maximum. Format portrait conseillé (1080 × 1350).</p>
        {error && <p className="mt-2 text-xs text-red-500">{error}</p>}
        {allowRemove && current && (
          <label className="mt-3 flex items-center gap-2 text-sm text-zinc-300">
            <input type="checkbox" name="removePoster" checked={removed} onChange={(e) => setRemoved(e.target.checked)} className="h-4 w-4 accent-cyan-400" />
            Retirer l’affiche
          </label>
        )}
      </div>
    </div>
  )
}

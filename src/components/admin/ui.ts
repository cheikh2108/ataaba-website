// Styles partagés par les pages de l'espace admin.
export const card = 'rounded-2xl border border-zinc-800 bg-zinc-950/70 backdrop-blur-sm'
export const kicker = 'text-[11px] font-mono font-medium uppercase tracking-[0.16em] text-zinc-500'
export const control =
  'rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-100 outline-none focus:border-cyan-400/60 placeholder-zinc-500'
export const pill =
  'inline-flex items-center gap-1 rounded-full border border-zinc-800 px-2.5 py-1 text-xs text-zinc-300 transition-colors'
export const primaryButton =
  'inline-flex items-center justify-center gap-2 rounded-full bg-cyan-400 px-5 py-3 text-sm font-semibold text-on-accent hover:bg-cyan-500 transition-colors disabled:opacity-60'
export const ghostButton =
  'inline-flex items-center justify-center gap-2 rounded-full border border-zinc-800 px-4 py-2.5 text-sm font-medium text-zinc-200 hover:border-cyan-400/50 hover:text-cyan-400 transition-colors'
export const iconButton = 'rounded-lg p-1.5 text-zinc-500 transition-colors'

/** Lien WhatsApp (numéros sénégalais à 9 chiffres complétés par 221). */
export function whatsappLink(phone: string, text: string) {
  let digits = phone.replace(/\D/g, '')
  if (digits.startsWith('00')) digits = digits.slice(2)
  if (digits.length === 9) digits = `221${digits}`
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
}

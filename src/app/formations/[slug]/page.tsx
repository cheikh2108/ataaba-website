import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Sidebar from '@/components/Sidebar'
import MobileNav from '@/components/MobileNav'
import Footer from '@/components/Footer'
import IconifyIcon from '@/components/IconifyIcon'
import GrainOverlay from '@/components/GrainOverlay'
import ScrollProgress from '@/components/ScrollProgress'
import DecorativeLines from '@/components/DecorativeLines'
import FormationSignupForm from '@/components/FormationSignupForm'
import ShareSignupLink from '@/components/ShareSignupLink'
import { doublePartners, findFormation, formatFcfa, formatStartDate, isOpen, WHATSAPP_DISPLAY, WHATSAPP_NUMBER } from '@/data/formations'
import { loadPublicCatalogue } from '@/lib/catalogue'

type Props = { params: { slug: string } }

// Le catalogue se modifie depuis l'espace admin : la page est générée à chaque visite.
export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const f = findFormation((await loadPublicCatalogue()).formations, params.slug)
  if (!f) return {}
  const title = `${f.title} — Inscription | ATAABA Academy`
  const description = `${f.tagline} Démarrage : ${formatStartDate(f.startDate)}. Inscription ${formatFcfa(f.registrationFee)}.`
  return {
    title,
    description,
    alternates: { canonical: `/formations/${f.slug}` },
    openGraph: { title, description, url: `/formations/${f.slug}`, images: [{ url: f.poster, width: 1080, height: 1350, alt: f.title }] },
    twitter: { card: 'summary_large_image', title, description, images: [f.poster] },
  }
}

export default async function FormationDetailPage({ params }: Props) {
  const { formations, sessions } = await loadPublicCatalogue()
  const f = findFormation(formations, params.slug)
  if (!f) notFound()
  const open = isOpen(f)

  const facts = [
    { icon: 'solar:calendar-linear', label: 'Démarrage', value: formatStartDate(f.startDate) },
    { icon: 'solar:clock-circle-linear', label: 'Durée', value: f.duration },
    ...(f.format ? [{ icon: 'solar:monitor-linear', label: 'Format', value: f.format }] : []),
    ...(f.location ? [{ icon: 'solar:map-point-linear', label: 'Lieu', value: f.location }] : []),
    { icon: 'solar:ticket-linear', label: f.registrationLabel ?? 'Inscription', value: formatFcfa(f.registrationFee) },
    { icon: 'solar:wallet-linear', label: 'Mensualité', value: formatFcfa(f.monthlyFee) },
    ...(f.doubleOffer
      ? [
          {
            icon: 'solar:layers-minimalistic-linear',
            label: 'Double programme',
            value: `${formatFcfa(f.doubleOffer.registrationFee)} + ${formatFcfa(f.doubleOffer.monthlyFee)} / mois`,
          },
        ]
      : []),
    { icon: 'solar:gift-linear', label: 'Bonus', value: f.bonus },
  ]
  const partners = doublePartners(f, formations)

  return (
    <>
      <GrainOverlay />
      <ScrollProgress />

      <main className="relative z-10 flex w-full min-h-screen">
        <Sidebar />
        <MobileNav />

        <div className="flex-1 flex flex-col">
          <section className="relative px-4 sm:px-6 md:pl-32 lg:pl-48 md:pr-6 lg:pr-12 pt-24 md:pt-32 pb-12">
            <div className="max-w-7xl">
              <Link href="/formations" className="inline-flex items-center gap-2 text-xs tracking-widest text-zinc-500 hover:text-cyan-400 uppercase font-light mb-10 transition-colors">
                <IconifyIcon icon="solar:arrow-left-linear" />
                Toutes les formations
              </Link>

              <div className="flex items-center gap-3 mb-6">
                <span className="text-xs tracking-widest text-cyan-400 uppercase font-light">
                  Formation professionnelle · {f.category}
                </span>
                <div className="h-[1px] w-12 bg-cyan-400/30"></div>
              </div>

              <h1 className="tracking-tight text-3xl sm:text-4xl md:text-5xl lg:text-6xl leading-[1.05] text-zinc-100 mb-6 font-thin max-w-5xl">{f.title}</h1>
              <p className="text-base md:text-lg text-zinc-400 leading-relaxed max-w-3xl font-thin">{f.tagline}</p>
              {f.limitedSeats && (
                <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-4 py-1.5 text-xs font-mono uppercase tracking-wider text-cyan-400">
                  <IconifyIcon icon="solar:users-group-rounded-linear" /> Places limitées
                </p>
              )}
              <a
                href="#inscription"
                className="mt-8 flex lg:hidden items-center justify-center gap-3 px-8 py-4 rounded-lg bg-cyan-400 text-on-accent hover:bg-cyan-500 transition-all duration-300"
              >
                <span className="text-sm tracking-widest font-semibold uppercase">S&apos;inscrire</span>
                <IconifyIcon icon="solar:arrow-down-linear" className="text-lg" />
              </a>
            </div>
          </section>

          <section className="relative px-4 sm:px-6 md:pl-32 lg:pl-48 md:pr-6 lg:pr-12 pb-20">
            <div className="max-w-7xl grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-10">
              {/* Infos */}
              <div className="space-y-10">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {facts.map((x) => (
                    <div key={x.label} className="rounded-xl border border-zinc-800/80 bg-zinc-950/40 p-4">
                      <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-wider text-zinc-500 mb-2">
                        <IconifyIcon icon={x.icon} className="text-cyan-400/70 text-sm" />
                        {x.label}
                      </div>
                      <div className="text-sm text-zinc-100 font-light">{x.value}</div>
                    </div>
                  ))}
                </div>

                <div>
                  <h2 className="text-2xl font-light text-zinc-100 mb-6 tracking-tight">Au programme</h2>
                  <div className="space-y-8">
                    {f.programme.map((m, i) => (
                      <div key={m.title ?? i}>
                        {m.title && <h3 className="text-sm tracking-widest uppercase text-cyan-400 font-light mb-4">{m.title}</h3>}
                        <ul className="space-y-3">
                          {m.items.map((item) => (
                            <li key={item} className="flex items-start gap-3 text-zinc-300 font-light">
                              <IconifyIcon icon="solar:check-circle-linear" className="mt-0.5 shrink-0 text-cyan-400" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>

                {f.trainer && (
                  <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/40 p-6 flex items-start gap-4">
                    <div className="size-12 shrink-0 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center">
                      <IconifyIcon icon="solar:user-speak-linear" className="text-2xl text-cyan-400" />
                    </div>
                    <div>
                      <p className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 mb-1">Formation animée par</p>
                      <p className="text-lg text-zinc-100 font-light">{f.trainer.name}</p>
                      <p className="text-sm text-zinc-500 font-thin">{f.trainer.role}</p>
                    </div>
                  </div>
                )}

                {partners.length > 0 && (
                  <div className="rounded-xl border border-cyan-400/20 bg-cyan-400/5 p-6">
                    <p className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 mb-2">Double programme</p>
                    <p className="text-sm text-zinc-300 font-light leading-relaxed">
                      Combinez ce programme avec{' '}
                      {partners.map((p, i) => (
                        <span key={p.slug}>
                          {i > 0 && ' ou '}
                          <Link href={`/formations/${p.slug}`} className="text-cyan-400 hover:text-cyan-300 underline-offset-4 hover:underline">
                            {p.title}
                          </Link>
                        </span>
                      ))}{' '}
                      : inscription {formatFcfa(f.doubleOffer!.registrationFee)}, puis {formatFcfa(f.doubleOffer!.monthlyFee)} par mois.
                    </p>
                  </div>
                )}

                <p className="flex items-center gap-2 text-sm text-zinc-400 font-light">
                  <IconifyIcon icon="solar:diploma-linear" className="text-cyan-400 text-lg" />
                  {f.session === 'janvier-2027' || f.doubleOffer
                    ? 'Formation pratique, attestation de réussite remise à chaque participant.'
                    : 'Attestation de formation remise à chaque participant.'}
                </p>

                <div className="overflow-hidden rounded-xl border border-zinc-800/80 max-w-md">
                  <Image src={f.poster} alt={`Affiche — ${f.title}`} width={1080} height={1350} className="w-full h-auto" sizes="(min-width: 1024px) 28rem, 100vw" />
                </div>
              </div>

              {/* Inscription */}
              <div id="inscription" className="scroll-mt-24">
                <div className="lg:sticky lg:top-24 space-y-4">
                  <div className="p-6 sm:p-8 rounded-xl border border-cyan-400/20 bg-zinc-950/60 backdrop-blur-sm">
                    <h2 className="text-2xl md:text-3xl font-light text-zinc-100 mb-2 tracking-tight">S&apos;inscrire</h2>
                    <p className="text-sm text-zinc-500 font-thin mb-6">
                      {f.registrationLabel ?? 'Inscription'} : {formatFcfa(f.registrationFee)} · Mensualité : {formatFcfa(f.monthlyFee)}
                    </p>
                    {open ? (
                      <FormationSignupForm defaultSlug={f.slug} formations={formations} sessions={sessions} />
                    ) : (
                      <div role="status" className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-5">
                        <p className="text-base text-zinc-100 font-normal">Les inscriptions à cette formation sont closes.</p>
                        <p className="mt-2 text-sm text-zinc-400 font-light leading-relaxed">
                          Pour être informé(e) de la prochaine session, écrivez-nous sur WhatsApp au{' '}
                          <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noopener noreferrer" className="text-cyan-400 hover:underline">
                            {WHATSAPP_DISPLAY}
                          </a>{' '}
                          ou consultez les{' '}
                          <Link href="/formations" className="text-cyan-400 hover:underline">
                            formations ouvertes
                          </Link>
                          .
                        </p>
                      </div>
                    )}
                  </div>
                  <ShareSignupLink path={`/formations/${f.slug}`} title={f.title} />
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>

      <Footer />
      <DecorativeLines />
    </>
  )
}

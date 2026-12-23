import type { Metadata } from 'next'
import Link from 'next/link'
import Sidebar from '@/components/Sidebar'
import MobileNav from '@/components/MobileNav'
import Footer from '@/components/Footer'
import IconifyIcon from '@/components/IconifyIcon'
import GrainOverlay from '@/components/GrainOverlay'
import ScrollProgress from '@/components/ScrollProgress'
import DecorativeLines from '@/components/DecorativeLines'
import FormationSignupForm from '@/components/FormationSignupForm'
import Image from 'next/image'
import { formatFcfa, formatStartDate, isOpen, type Formation } from '@/data/formations'
import { loadPublicCatalogue } from '@/lib/catalogue'

export const metadata: Metadata = {
  title: 'Formations professionnelles | ATAABA Academy',
  description:
    "Marketing digital, communication d'entreprise, art oratoire, droit des affaires, conformité réglementaire : inscrivez-vous en ligne aux formations ATAABA Academy.",
}

// Le catalogue se modifie depuis l'espace admin : la page est générée à chaque visite.
export const dynamic = 'force-dynamic'

export default async function FormationsPage() {
  const { sessions, formations } = await loadPublicCatalogue()
  const first = sessions[0]
  const firstTitles = first ? formations.filter((f) => f.session === first.id).map((f) => f.title) : []
  const joinTitles = (t: string[]) => (t.length > 1 ? `${t.slice(0, -1).join(', ')} et ${t[t.length - 1]}` : t[0] ?? '')
  return (
    <>
      <GrainOverlay />
      <ScrollProgress />

      <main className="relative z-10 flex w-full min-h-screen">
        <Sidebar />
        <MobileNav />

        <div className="flex-1 flex flex-col">
          {/* Hero Section */}
          <section className="relative px-4 sm:px-6 md:pl-32 lg:pl-48 md:pr-6 lg:pr-12 pt-24 md:pt-32 pb-20">
            <div className="max-w-6xl">
              <div className="flex items-center gap-3 mb-10">
                <span className="text-xs tracking-widest text-cyan-400 uppercase font-light">ATAABA ACADEMY</span>
                <div className="h-[1px] w-12 bg-cyan-400/30"></div>
              </div>

              <h1 className="tracking-tighter text-3xl sm:text-4xl md:text-6xl lg:text-7xl leading-[0.9] text-zinc-100 mb-6 md:mb-8 select-none font-thin">
                <span className="italic font-extralight text-zinc-500">Formations</span>
                <br />
                PROFESSIONNELLES
              </h1>

              <p className="text-base md:text-lg text-zinc-400 leading-relaxed max-w-3xl font-thin mb-10">
                {first
                  ? `${first.title} : ${joinTitles(firstTitles)}. Inscriptions ouvertes, places limitées.`
                  : 'Nos prochaines sessions de formation seront bientôt annoncées.'}
              </p>

              <a
                href="#inscription"
                className="inline-flex items-center gap-3 px-8 py-4 rounded-lg bg-cyan-400 text-on-accent hover:bg-cyan-500 transition-all duration-300"
              >
                <span className="text-sm tracking-widest font-semibold uppercase">S&apos;inscrire maintenant</span>
                <IconifyIcon icon="solar:arrow-down-linear" className="text-lg" />
              </a>
            </div>
          </section>

          {/* Formations, groupées par session */}
          {sessions.map((session, si) => {
            const list = formations.filter((f) => f.session === session.id)
            if (!list.length) return null
            // Tarifs simple / double affichés en tête de session quand la session propose le double programme.
            const pricing = list.find((f) => f.doubleOffer)
            const showAside = si === 0 && Boolean(session.poster)
            return (
              <section key={session.id} id={session.id} className="relative px-4 sm:px-6 md:pl-32 lg:pl-48 md:pr-6 lg:pr-12 pb-20 scroll-mt-24">
                <div className="max-w-7xl">
                  <div className={`mb-10 grid gap-8 ${showAside ? 'lg:grid-cols-[1fr_17rem] lg:items-end' : ''}`}>
                    <div>
                      <div className="flex items-center gap-3 mb-4">
                        <span className="text-xs tracking-widest text-cyan-400 uppercase font-light">
                          {si === 0 ? 'Nouvelle session' : 'Sessions en cours'}
                        </span>
                        <div className="h-[1px] w-12 bg-cyan-400/30"></div>
                      </div>
                      <h2 className="text-2xl md:text-4xl font-light text-zinc-100 tracking-tight mb-3">{session.title}</h2>
                      <p className="text-sm md:text-base text-zinc-400 font-thin max-w-3xl leading-relaxed">{session.subtitle}</p>
                      {pricing?.doubleOffer && (
                        <div className="mt-6 grid max-w-xl grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/40 p-4">
                            <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 mb-1">Programme simple</div>
                            <div className="text-sm text-zinc-100 font-light">Inscription {formatFcfa(pricing.registrationFee)} · {formatFcfa(pricing.monthlyFee)} / mois</div>
                          </div>
                          <div className="rounded-xl border border-cyan-400/30 bg-cyan-400/5 p-4">
                            <div className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 mb-1">Double programme</div>
                            <div className="text-sm text-zinc-100 font-light">Inscription {formatFcfa(pricing.doubleOffer.registrationFee)} · {formatFcfa(pricing.doubleOffer.monthlyFee)} / mois</div>
                          </div>
                        </div>
                      )}
                    </div>
                    {showAside && session.poster && (
                      <div className="hidden lg:block overflow-hidden rounded-xl border border-zinc-800/80">
                        <Image
                          src={session.poster}
                          alt={`Affiche — ${session.title}`}
                          width={1080}
                          height={1350}
                          className="w-full h-auto"
                          sizes="17rem"
                        />
                      </div>
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {list.map((formation: Formation) => (
                      <Link
                        key={formation.slug}
                        href={`/formations/${formation.slug}`}
                        className="group relative flex flex-col overflow-hidden rounded-xl border border-zinc-800/80 bg-zinc-950/40 backdrop-blur-sm hover:border-cyan-500/50 transition-all duration-700"
                      >
                        <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700" />

                        <div className="relative z-10 flex flex-1 flex-col p-8">
                          <div className="flex items-start justify-between mb-6">
                            <div className="size-14 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center group-hover:border-cyan-500/50 group-hover:shadow-[0_0_20px_rgba(34,211,238,0.15)] transition-all duration-500">
                              <IconifyIcon icon={formation.icon} className="text-2xl text-zinc-500 group-hover:text-cyan-400 transition-colors duration-500" />
                            </div>
                            <div className="text-right">
                              <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">Démarrage</div>
                              <div className="text-sm text-cyan-400 font-light">{formatStartDate(formation.startDate)}</div>
                              {!isOpen(formation) && (
                                <div className="mt-2 inline-block rounded-full border border-amber-500/40 px-2.5 py-0.5 text-[10px] font-mono uppercase tracking-wider text-amber-500">
                                  Inscriptions closes
                                </div>
                              )}
                            </div>
                          </div>

                          <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider mb-2">{formation.category}</span>
                          <h2 className="text-xl font-light text-zinc-100 mb-3 group-hover:text-cyan-400 transition-colors duration-300 leading-tight">
                            {formation.title}
                          </h2>
                          <p className="text-sm text-zinc-500 leading-relaxed font-thin group-hover:text-zinc-400 transition-colors duration-300 mb-6">
                            {formation.tagline}
                          </p>

                          <div className="space-y-2 mb-6 mt-auto">
                            <div className="flex items-center gap-2 text-xs text-zinc-500">
                              <IconifyIcon icon="solar:clock-circle-linear" className="text-cyan-400/60" />
                              <span className="font-thin">
                                {formation.duration}
                                {formation.format ? ` · ${formation.format}` : ''}
                              </span>
                            </div>
                            {formation.trainer ? (
                              <div className="flex items-center gap-2 text-xs text-zinc-500">
                                <IconifyIcon icon="solar:user-speak-linear" className="text-cyan-400/60" />
                                <span className="font-thin">{formation.trainer.name}</span>
                              </div>
                            ) : formation.location ? (
                              <div className="flex items-center gap-2 text-xs text-zinc-500">
                                <IconifyIcon icon="solar:map-point-linear" className="text-cyan-400/60" />
                                <span className="font-thin">{formation.location}</span>
                              </div>
                            ) : null}
                            <div className="flex items-center gap-2 text-xs text-zinc-500">
                              <IconifyIcon icon="solar:wallet-linear" className="text-cyan-400/60" />
                              <span className="font-thin">
                                Inscription {formatFcfa(formation.registrationFee)} · {formatFcfa(formation.monthlyFee)} / mois
                              </span>
                            </div>
                            {formation.doubleOffer && (
                              <div className="flex items-center gap-2 text-xs text-zinc-500">
                                <IconifyIcon icon="solar:layers-minimalistic-linear" className="text-cyan-400/60" />
                                <span className="font-thin">
                                  Double programme : {formatFcfa(formation.doubleOffer.registrationFee)} · {formatFcfa(formation.doubleOffer.monthlyFee)} / mois
                                </span>
                              </div>
                            )}
                          </div>

                          <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-400 group-hover:text-cyan-300 transition-colors">
                            Programme et inscription
                            <IconifyIcon icon="solar:arrow-right-linear" className="text-sm group-hover:translate-x-1 transition-transform" />
                          </span>
                        </div>

                        <div className="absolute bottom-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-zinc-800 to-transparent group-hover:via-cyan-500/50 transition-colors duration-700" />
                      </Link>
                    ))}
                  </div>
                </div>
              </section>
            )
          })}

          {/* Formulaire + Formation sur mesure */}
          <section id="inscription" className="relative px-4 sm:px-6 md:pl-32 lg:pl-48 md:pr-6 lg:pr-12 pb-20 scroll-mt-24">
            <div className="max-w-7xl">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                <div className="p-6 sm:p-10 rounded-xl border border-zinc-800/80 bg-zinc-950/40 backdrop-blur-sm">
                  <h2 className="text-3xl md:text-4xl font-light text-zinc-100 mb-4 tracking-tight">Inscription</h2>
                  <p className="text-sm text-zinc-500 font-thin mb-8">
                    Choisissez votre formation et laissez vos coordonnées : la demande part directement sur notre WhatsApp.
                  </p>
                  <FormationSignupForm formations={formations} sessions={sessions} />
                </div>

                <div className="p-6 sm:p-10 rounded-xl border border-zinc-800/80 bg-zinc-950/40 backdrop-blur-sm flex flex-col justify-center">
                  <div className="size-14 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center mb-6">
                    <IconifyIcon icon="solar:lightbulb-bolt-linear" className="text-3xl text-cyan-400" />
                  </div>
                  <h2 className="text-3xl md:text-4xl font-light text-zinc-100 mb-4 tracking-tight">Formation sur mesure</h2>
                  <p className="text-base text-zinc-400 leading-relaxed font-thin mb-8">
                    Nous concevons des programmes de formation intra-entreprise adaptés à vos défis spécifiques et à votre
                    secteur d&apos;activité. Nos experts se déplacent pour former vos équipes directement dans vos locaux.
                  </p>
                  <a
                    href="/contact"
                    className="inline-flex items-center gap-3 px-8 py-4 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-100 hover:bg-zinc-800 hover:border-cyan-400/30 transition-all duration-300 w-fit"
                  >
                    <span className="text-sm tracking-widest font-light uppercase">Demander un devis</span>
                    <IconifyIcon icon="solar:arrow-right-linear" className="text-lg text-cyan-400" />
                  </a>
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

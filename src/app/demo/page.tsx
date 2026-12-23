import type { Metadata } from 'next'
import Sidebar from '@/components/Sidebar'
import MobileNav from '@/components/MobileNav'
import Footer from '@/components/Footer'
import IconifyIcon from '@/components/IconifyIcon'
import GrainOverlay from '@/components/GrainOverlay'
import ScrollProgress from '@/components/ScrollProgress'
import DecorativeLines from '@/components/DecorativeLines'
import DemoRequestForm from '@/components/DemoRequestForm'
import { allSolutions, findSolution } from '@/data/solutions'

export const metadata: Metadata = {
  title: 'Demander une démo | ATAABA',
  description: 'Découvrez PLANORA 360, SatisClient, SALIHA HEALTH et les autres solutions ATAABA lors d’une démonstration personnalisée.',
}

const steps = [
  { icon: 'solar:phone-calling-linear', title: 'On vous appelle', text: 'Un échange rapide pour comprendre votre besoin.' },
  { icon: 'solar:monitor-smartphone-linear', title: 'Démonstration', text: 'En ligne ou dans vos locaux, sur des cas proches des vôtres.' },
  { icon: 'solar:document-text-linear', title: 'Proposition', text: 'Une offre adaptée à votre structure et à votre budget.' },
]

export default function DemoPage({ searchParams }: { searchParams: { solution?: string } }) {
  const solutions = allSolutions().map((s) => ({ id: s.id, name: s.name, sectorName: s.sectorName, ready: s.status === 'ready' }))
  const selected = searchParams.solution ? findSolution(searchParams.solution) : undefined

  return (
    <>
      <GrainOverlay />
      <ScrollProgress />

      <main className="relative z-10 flex w-full min-h-screen">
        <Sidebar />
        <MobileNav />

        <div className="flex-1 flex flex-col">
          <section className="relative px-4 sm:px-6 md:pl-32 lg:pl-48 md:pr-6 lg:pr-12 pt-24 md:pt-32 pb-16">
            <div className="max-w-6xl">
              <div className="flex items-center gap-3 mb-10">
                <span className="text-xs tracking-widest text-cyan-400 uppercase font-light">Démonstration</span>
                <div className="h-[1px] w-12 bg-cyan-400/30"></div>
              </div>
              <h1 className="tracking-tighter text-3xl sm:text-4xl md:text-6xl lg:text-7xl leading-[0.9] text-zinc-100 mb-6 md:mb-8 select-none font-thin">
                <span className="italic font-extralight text-zinc-500">Voyez</span>
                <br />
                {selected ? selected.name.toUpperCase() : 'NOS SOLUTIONS'} EN ACTION
              </h1>
              <p className="text-base md:text-lg text-zinc-400 leading-relaxed max-w-3xl font-light">
                {selected?.tagline ?? 'Une démonstration personnalisée, gratuite et sans engagement, pour voir comment nos solutions s’adaptent à votre activité.'}
              </p>
            </div>
          </section>

          <section className="relative px-4 sm:px-6 md:pl-32 lg:pl-48 md:pr-6 lg:pr-12 pb-24">
            <div className="max-w-7xl grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-12 lg:gap-20">
              <div className="p-6 sm:p-10 rounded-xl border border-zinc-800/80 bg-zinc-950/40 backdrop-blur-sm">
                <DemoRequestForm solutions={solutions} defaultSolution={selected?.id} />
              </div>
              <ol className="space-y-6 lg:pt-4">
                {steps.map((s, i) => (
                  <li key={s.title} className="flex gap-4">
                    <div className="size-12 shrink-0 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center">
                      <IconifyIcon icon={s.icon} className="text-2xl text-cyan-400" />
                    </div>
                    <div>
                      <p className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">Étape {i + 1}</p>
                      <p className="text-lg text-zinc-100 font-light">{s.title}</p>
                      <p className="text-sm text-zinc-400 font-light leading-relaxed">{s.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        </div>
      </main>

      <Footer />
      <DecorativeLines />
    </>
  )
}

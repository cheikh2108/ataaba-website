import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Espace admin | ATAABA',
  robots: { index: false, follow: false },
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="relative z-10 min-h-screen px-4 py-10 sm:px-8 lg:px-12">{children}</div>
}

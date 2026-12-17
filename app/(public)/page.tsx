import Link from 'next/link'
import { getSiteSettings } from '@/lib/settings'
import Motherboard3D from '@/components/hardware/Motherboard3D'

export const dynamic = 'force-dynamic'

const QUICK_LINKS = [
  { href: '/notes', label: 'Заметки', icon: '📝' },
  { href: '/files', label: 'Файлы', icon: '📁' },
  { href: '/links', label: 'Ссылки', icon: '🔗' },
  { href: '/books', label: 'Книги', icon: '📚' },
]

export default async function HomePage() {
  const { site_title, site_description } = await getSiteSettings()
  const siteTitle = site_title || 'MyNotes'
  const siteDescription = site_description || 'Мои заметки, идеи и знания в одном месте.'

  return (
    <div className="container-custom py-12">
      {/* Hero */}
      <section className="mb-12 text-center">
        <h1 className="mb-4 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
          {siteTitle}
        </h1>
        <p className="mx-auto max-w-2xl text-lg text-slate-600">{siteDescription}</p>
      </section>

      {/* Быстрые ссылки на разделы */}
      <section className="mb-10 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {QUICK_LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm transition-all hover:border-sky-300 hover:shadow-md"
          >
            <span className="mb-2 block text-3xl">{link.icon}</span>
            <span className="font-medium text-slate-900">{link.label}</span>
          </Link>
        ))}
      </section>

      {/* Интерактивная 3D-материнская плата: клик по компоненту → заметки категории */}
      <section>
        <Motherboard3D />
      </section>
    </div>
  )
}

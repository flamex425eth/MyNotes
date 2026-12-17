import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { getSiteSettings } from '@/lib/settings'
import CpuExplorer from '@/components/hardware/CpuExplorer'

export const dynamic = 'force-dynamic'

const TAB_TYPE_LABELS: Record<string, string> = {
  notes_list: 'Список заметок',
  markdown_page: 'Markdown-страница',
  files_gallery: 'Галерея файлов',
}

export default async function HomePage() {
  const [recentNotes, tabs, settings] = await Promise.all([
    prisma.note.findMany({
      where: { status: 'published' },
      orderBy: { createdAt: 'desc' },
      take: 6,
      include: { category: true, tags: { include: { tag: true } } },
    }),
    prisma.tab.findMany({ orderBy: { order: 'asc' } }),
    getSiteSettings(),
  ])

  // Настройки сайта с fallback на прежние тексты
  const siteTitle = settings.site_title || 'Персональный заметочник'
  const siteDescription =
    settings.site_description || 'Мои заметки, идеи и знания в одном месте.'

  return (
    <div className="container-custom py-12">
      {/* Hero */}
      <section className="mb-12 text-center">
        <h1 className="mb-4 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
          {siteTitle}
        </h1>
        <p className="mx-auto max-w-2xl text-lg text-slate-600">{siteDescription}</p>
      </section>

      {/* Интерактивный 3D-разбор процессора */}
      <section className="mb-16">
        <CpuExplorer />
      </section>

      {/* Динамические вкладки */}
      {tabs.length > 0 && (
        <section className="mb-16">
          <h2 className="mb-6 text-2xl font-semibold text-slate-900">Разделы</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tabs.map((tab) => (
              <Link
                key={tab.id}
                href={`/tabs/${tab.slug}`}
                className="block rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:border-sky-300 hover:shadow-md"
              >
                <h3 className="mb-1 font-medium text-slate-900">{tab.title}</h3>
                <span className="text-sm text-slate-500">
                  {TAB_TYPE_LABELS[tab.type] ?? tab.type}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Последние заметки */}
      <section className="mb-16">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl font-semibold text-slate-900">Последние заметки</h2>
          <Link href="/notes" className="text-sm text-sky-600 transition-colors hover:text-sky-700">
            Все заметки →
          </Link>
        </div>

        {recentNotes.length === 0 ? (
          <p className="text-slate-500">Пока нет опубликованных заметок.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {recentNotes.map((note) => (
              <article
                key={note.id}
                className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:border-slate-300 hover:shadow-md"
              >
                <a href={`/notes/${note.slug}`} className="block">
                  <h3 className="mb-2 text-xl font-medium text-slate-900 hover:underline">
                    {note.title}
                  </h3>
                  {note.excerpt && (
                    <p className="mb-3 text-sm text-slate-600">{note.excerpt}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <time>{new Date(note.createdAt).toLocaleDateString('ru-RU')}</time>
                    {note.category && (
                      <span className="rounded bg-slate-100 px-2 py-0.5">{note.category.name}</span>
                    )}
                    {note.tags.map(({ tag }) => (
                      <span key={tag.id} className="text-sky-600">
                        #{tag.name}
                      </span>
                    ))}
                  </div>
                </a>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Быстрые ссылки */}
      <section className="flex flex-wrap gap-3">
        <Link
          href="/notes"
          className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:border-slate-300 hover:bg-slate-50"
        >
          📝 Все заметки
        </Link>
        <Link
          href="/files"
          className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:border-slate-300 hover:bg-slate-50"
        >
          📁 Файлы
        </Link>
        <Link
          href="/search"
          className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:border-slate-300 hover:bg-slate-50"
        >
          🔍 Поиск
        </Link>
      </section>
    </div>
  )
}

import { prisma } from '@/lib/prisma'
import { getSiteSettings } from '@/lib/settings'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const [recentNotes, tabs, settings] = await Promise.all([
    prisma.note.findMany({
      where: { status: 'published' },
      orderBy: { createdAt: 'desc' },
      take: 10,
      include: { category: true, tags: { include: { tag: true } } },
    }),
    prisma.tab.findMany({
      orderBy: { title: 'asc' },
    }),
    getSiteSettings(),
  ])

  // Настройки сайта с fallback на прежние тексты
  const siteTitle = settings.site_title || 'Персональный заметочник'
  const siteDescription =
    settings.site_description || 'Мои заметки, идеи и знания в одном месте.'

  return (
    <div className="container-custom py-12">
      <section className="mb-16">
        <h1 className="text-4xl font-bold mb-4">{siteTitle}</h1>
        <p className="text-lg text-[var(--muted-foreground)]">{siteDescription}</p>
      </section>

      {tabs.length > 0 && (
        <section className="mb-16">
          <h2 className="text-2xl font-semibold mb-6">Разделы</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {tabs.map((tab) => (
              <a
                key={tab.id}
                href={`/tabs/${tab.slug}`}
                className="block p-6 rounded-lg border border-[var(--border)] hover:border-[var(--foreground)] transition-colors"
              >
                <h3 className="font-medium mb-1">{tab.title}</h3>
                <span className="text-sm text-[var(--muted-foreground)]">
                  {tab.type === 'notes_list' && 'Список заметок'}
                  {tab.type === 'markdown_page' && 'Страница'}
                  {tab.type === 'files_gallery' && 'Галерея файлов'}
                </span>
              </a>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="text-2xl font-semibold mb-6">Последние заметки</h2>
        {recentNotes.length === 0 ? (
          <p className="text-[var(--muted-foreground)]">Пока нет опубликованных заметок.</p>
        ) : (
          <div className="space-y-4">
            {recentNotes.map((note) => (
              <article key={note.id} className="p-6 rounded-lg border border-[var(--border)]">
                <a href={`/notes/${note.slug}`} className="block">
                  <h3 className="text-xl font-medium mb-2 hover:underline">{note.title}</h3>
                  {note.excerpt && (
                    <p className="text-[var(--muted-foreground)] mb-3">{note.excerpt}</p>
                  )}
                  <div className="flex items-center gap-3 text-sm text-[var(--muted-foreground)]">
                    <time>{new Date(note.createdAt).toLocaleDateString('ru-RU')}</time>
                    {note.category && (
                      <span className="px-2 py-0.5 rounded bg-[var(--muted)] text-xs">
                        {note.category.name}
                      </span>
                    )}
                  </div>
                </a>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

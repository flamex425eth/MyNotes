import { prisma } from '@/lib/prisma'
import type { Metadata } from 'next'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Все заметки',
  description: 'Список всех опубликованных заметок',
}

export default async function NotesPage() {
  const notes = await prisma.note.findMany({
    where: { status: 'published' },
    orderBy: { createdAt: 'desc' },
    include: { category: true, tags: { include: { tag: true } } },
  })

  const categories = await prisma.category.findMany({
    orderBy: { name: 'asc' },
    include: { _count: { select: { notes: { where: { status: 'published' } } } } },
  })

  return (
    <div className="container-custom py-12">
      <h1 className="text-3xl font-bold mb-8">Все заметки</h1>

      <div className="flex flex-col lg:flex-row gap-8">
        <aside className="lg:w-64 shrink-0">
          <h2 className="text-sm font-semibold uppercase tracking-wide mb-3 text-[var(--muted-foreground)]">
            Категории
          </h2>
          <ul className="space-y-1">
            <li>
              <a href="/notes" className="text-sm hover:underline block py-1">
                Все ({notes.length})
              </a>
            </li>
            {categories.map((cat) => (
              <li key={cat.id}>
                <a href={`/notes?category=${cat.slug}`} className="text-sm hover:underline block py-1">
                  {cat.name} ({cat._count.notes})
                </a>
              </li>
            ))}
          </ul>
        </aside>

        <div className="flex-1 space-y-4">
          {notes.length === 0 ? (
            <p className="text-[var(--muted-foreground)]">Нет заметок.</p>
          ) : (
            notes.map((note) => (
              <article key={note.id} className="p-5 rounded-lg border border-[var(--border)]">
                <a href={`/notes/${note.slug}`} className="block">
                  <h3 className="text-lg font-medium mb-1 hover:underline">{note.title}</h3>
                  {note.excerpt && (
                    <p className="text-sm text-[var(--muted-foreground)] mb-2">{note.excerpt}</p>
                  )}
                  <div className="flex items-center gap-3 text-xs text-[var(--muted-foreground)]">
                    <time>{new Date(note.createdAt).toLocaleDateString('ru-RU')}</time>
                    {note.category && (
                      <span className="px-2 py-0.5 rounded bg-[var(--muted)]">
                        {note.category.name}
                      </span>
                    )}
                    {note.tags.map(({ tag }) => (
                      <span key={tag.id} className="text-[var(--muted-foreground)]">
                        #{tag.name}
                      </span>
                    ))}
                  </div>
                </a>
              </article>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

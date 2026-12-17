import Link from 'next/link'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export default async function AdminNotesPage() {
  const notes = await prisma.note.findMany({
    orderBy: { updatedAt: 'desc' },
    include: { category: true },
  })

  return (
    <main className="ml-64 p-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold">Заметки</h2>
          <Link
            href="/admin/notes/new"
            className="px-4 py-2 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] font-medium hover:opacity-90 transition-opacity"
          >
            + Новая заметка
          </Link>
        </div>

        <div className="bg-[var(--background)] rounded-xl border border-[var(--border)] overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[var(--border)] text-left text-sm text-[var(--muted-foreground)]">
                <th className="px-4 py-3">Заголовок</th>
                <th className="px-4 py-3">Статус</th>
                <th className="px-4 py-3">Категория</th>
                <th className="px-4 py-3">Обновлено</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {notes.map((note) => (
                <tr key={note.id} className="border-b border-[var(--border)] last:border-0">
                  <td className="px-4 py-3 font-medium">{note.title}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={note.status} />
                  </td>
                  <td className="px-4 py-3 text-sm text-[var(--muted-foreground)]">
                    {note.category?.name || '—'}
                  </td>
                  <td className="px-4 py-3 text-sm text-[var(--muted-foreground)]">
                    {new Date(note.updatedAt).toLocaleDateString('ru-RU')}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/admin/notes/${note.id}`} className="text-sm hover:underline mr-3">
                      Редактировать
                    </Link>
                    <a href={`/notes/${note.slug}`} target="_blank" className="text-sm hover:underline mr-3">
                      Открыть
                    </a>
                    <button className="text-sm text-[var(--destructive)] hover:underline">
                      Удалить
                    </button>
                  </td>
                </tr>
              ))}
              {notes.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-[var(--muted-foreground)]">
                    Нет заметок
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
    </main>
  )
}

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    published: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    draft: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
    private: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
  }

  return (
    <span className={`text-xs px-2 py-0.5 rounded-full ${colors[status] || colors.draft}`}>
      {status}
    </span>
  )
}

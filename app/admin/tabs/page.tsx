import { prisma } from '@/lib/prisma'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

export default async function AdminTabsPage() {
  const tabs = await prisma.tab.findMany({
    orderBy: { title: 'asc' },
  })

  return (
    <div className="min-h-screen bg-[var(--muted)]">
      <aside className="fixed left-0 top-0 bottom-0 w-64 bg-[var(--background)] border-r border-[var(--border)] p-6">
        <h1 className="text-xl font-bold mb-8">⚙️ Админ</h1>
        <nav className="space-y-2">
          <Link href="/admin" className="block px-3 py-2 rounded hover:bg-[var(--muted)] transition-colors">
            Дашборд
          </Link>
          <Link href="/admin/notes" className="block px-3 py-2 rounded hover:bg-[var(--muted)] transition-colors">
            Заметки
          </Link>
          <Link href="/admin/tabs" className="block px-3 py-2 rounded bg-[var(--muted)] font-medium">
            Вкладки
          </Link>
          <Link href="/admin/files" className="block px-3 py-2 rounded hover:bg-[var(--muted)] transition-colors">
            Файлы
          </Link>
          <hr className="border-[var(--border)] my-4" />
          <Link href="/" className="block px-3 py-2 rounded hover:bg-[var(--muted)] transition-colors text-[var(--muted-foreground)]">
            ← На сайт
          </Link>
        </nav>
      </aside>

      <main className="ml-64 p-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold">Вкладки</h2>
          <button className="px-4 py-2 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] font-medium hover:opacity-90 transition-opacity">
            + Новая вкладка
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {tabs.map((tab) => (
            <div key={tab.id} className="p-5 rounded-xl bg-[var(--background)] border border-[var(--border)]">
              <div className="flex items-start justify-between mb-2">
                <h3 className="font-medium">{tab.title}</h3>
                <span className="text-xs px-2 py-0.5 rounded bg-[var(--muted)]">
                  {tab.type}
                </span>
              </div>
              <p className="text-sm text-[var(--muted-foreground)] mb-4">/{tab.slug}</p>
              <div className="flex gap-2">
                <a href={`/tabs/${tab.slug}`} target="_blank" className="text-sm hover:underline">
                  Открыть
                </a>
                <button className="text-sm text-[var(--destructive)] hover:underline">
                  Удалить
                </button>
              </div>
            </div>
          ))}
          {tabs.length === 0 && (
            <p className="text-[var(--muted-foreground)] col-span-full">Нет вкладок.</p>
          )}
        </div>
      </main>
    </div>
  )
}

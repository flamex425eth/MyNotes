import { prisma } from '@/lib/prisma'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

export default async function AdminFilesPage() {
  const files = await prisma.file.findMany({
    orderBy: { createdAt: 'desc' },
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
          <Link href="/admin/tabs" className="block px-3 py-2 rounded hover:bg-[var(--muted)] transition-colors">
            Вкладки
          </Link>
          <Link href="/admin/files" className="block px-3 py-2 rounded bg-[var(--muted)] font-medium">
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
          <h2 className="text-2xl font-bold">Файлы</h2>
          <button className="px-4 py-2 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] font-medium hover:opacity-90 transition-opacity">
            + Загрузить файл
          </button>
        </div>

        <div className="bg-[var(--background)] rounded-xl border border-[var(--border)] overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[var(--border)] text-left text-sm text-[var(--muted-foreground)]">
                <th className="px-4 py-3">Имя</th>
                <th className="px-4 py-3">MIME</th>
                <th className="px-4 py-3">Размер</th>
                <th className="px-4 py-3">Публичный</th>
                <th className="px-4 py-3">Дата</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {files.map((file) => (
                <tr key={file.id} className="border-b border-[var(--border)] last:border-0">
                  <td className="px-4 py-3 font-medium">{file.name}</td>
                  <td className="px-4 py-3 text-sm text-[var(--muted-foreground)]">{file.mime}</td>
                  <td className="px-4 py-3 text-sm text-[var(--muted-foreground)]">
                    {(file.size / 1024).toFixed(1)} KB
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${file.isPublic ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' : 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'}`}>
                      {file.isPublic ? 'Да' : 'Нет'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-[var(--muted-foreground)]">
                    {new Date(file.createdAt).toLocaleDateString('ru-RU')}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button className="text-sm text-[var(--destructive)] hover:underline">
                      Удалить
                    </button>
                  </td>
                </tr>
              ))}
              {files.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[var(--muted-foreground)]">
                    Нет файлов
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  )
}

import type { ReactNode } from 'react'
import Link from 'next/link'
import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth'
import LogoutButton from './LogoutButton'

// Защита на уровне layout: без сессии — редирект на /login
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const session = await getServerSession(authOptions)

  if (!session) {
    redirect('/login')
  }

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
          <Link href="/admin/files" className="block px-3 py-2 rounded hover:bg-[var(--muted)] transition-colors">
            Файлы
          </Link>
          <Link href="/admin/categories" className="block px-3 py-2 rounded hover:bg-[var(--muted)] transition-colors">
            Категории
          </Link>
          <Link href="/admin/settings" className="block px-3 py-2 rounded hover:bg-[var(--muted)] transition-colors">
            Настройки
          </Link>
          <hr className="border-[var(--border)] my-4" />
          <Link href="/" className="block px-3 py-2 rounded hover:bg-[var(--muted)] transition-colors text-[var(--muted-foreground)]">
            ← На сайт
          </Link>
        </nav>

        <div className="mt-8 pt-4 border-t border-[var(--border)]">
          {session.user?.email && (
            <p className="mb-3 text-xs text-[var(--muted-foreground)] truncate">
              {session.user.email}
            </p>
          )}
          <LogoutButton />
        </div>
      </aside>

      {children}
    </div>
  )
}
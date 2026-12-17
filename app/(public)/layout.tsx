import type { ReactNode, CSSProperties } from 'react'
import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { getSiteSettings } from '@/lib/settings'

export const dynamic = 'force-dynamic'

// Светлая палитра публичной части: переопределяем CSS-переменные внутри обёртки,
// чтобы админка (использующая те же переменные) осталась в тёмной теме
const lightVars = {
  '--background': '#ffffff',
  '--foreground': '#0f172a',
  '--muted': '#f1f5f9',
  '--muted-foreground': '#64748b',
  '--border': '#e2e8f0',
  '--primary': '#0f172a',
  '--primary-foreground': '#ffffff',
  '--accent': '#f1f5f9',
  '--accent-foreground': '#0f172a',
  '--destructive': '#ef4444',
} as CSSProperties

// Вкладки для верхнего меню (при ошибке БД — пустой список)
async function getHeaderTabs() {
  try {
    return await prisma.tab.findMany({ orderBy: { order: 'asc' } })
  } catch {
    return []
  }
}

export default async function PublicLayout({ children }: { children: ReactNode }) {
  const [settings, tabs] = await Promise.all([getSiteSettings(), getHeaderTabs()])
  const siteTitle = settings.site_title || 'MyNotes'

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900 antialiased" style={lightVars}>
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
        <nav className="container-custom flex h-16 items-center justify-between gap-4">
          <Link href="/" className="shrink-0 text-lg font-bold text-slate-900">
            📝 {siteTitle}
          </Link>
          <div className="flex items-center gap-5 overflow-x-auto text-sm">
            {tabs.map((tab) => (
              <Link
                key={tab.id}
                href={`/tabs/${tab.slug}`}
                className="shrink-0 text-slate-600 transition-colors hover:text-slate-900"
              >
                {tab.title}
              </Link>
            ))}
            <Link href="/notes" className="shrink-0 text-slate-600 transition-colors hover:text-slate-900">
              Заметки
            </Link>
            <Link href="/files" className="shrink-0 text-slate-600 transition-colors hover:text-slate-900">
              Файлы
            </Link>
            <Link href="/search" className="shrink-0 text-slate-600 transition-colors hover:text-slate-900">
              Поиск
            </Link>
          </div>
        </nav>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="container-custom py-8 text-center text-sm text-slate-500">
          © {new Date().getFullYear()} {siteTitle}
        </div>
      </footer>
    </div>
  )
}
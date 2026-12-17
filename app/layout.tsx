import type { Metadata } from 'next'
import './globals.css'
import { prisma } from '@/lib/prisma'
import { getSiteSettings } from '@/lib/settings'

// Вкладки для верхнего меню (при ошибке БД — пустой список)
async function getHeaderTabs() {
  try {
    return await prisma.tab.findMany({ orderBy: { order: 'asc' } })
  } catch {
    return []
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const { site_title, site_description } = await getSiteSettings()

  return {
    title: site_title || 'My Notes',
    description: site_description || 'Personal notes and knowledge base',
  }
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { site_title } = await getSiteSettings()
  const logoTitle = site_title || 'MyNotes'
  const headerTabs = await getHeaderTabs()

  return (
    <html lang="ru">
      <body className="min-h-screen antialiased">
        <header className="border-b border-[var(--border)]">
          <nav className="container-custom flex items-center justify-between h-16">
            <a href="/" className="text-lg font-bold">
              📝 {logoTitle}
            </a>
            <div className="flex items-center gap-6 text-sm">
              {headerTabs.map((tab) => (
                <a
                  key={tab.id}
                  href={`/tabs/${tab.slug}`}
                  className="hover:text-[var(--muted-foreground)] transition-colors"
                >
                  {tab.title}
                </a>
              ))}
              <a href="/notes" className="hover:text-[var(--muted-foreground)] transition-colors">
                Заметки
              </a>
              <a href="/files" className="hover:text-[var(--muted-foreground)] transition-colors">
                Файлы
              </a>
              <a href="/search" className="hover:text-[var(--muted-foreground)] transition-colors">
                Поиск
              </a>
            </div>
          </nav>
        </header>
        <main>{children}</main>
        <footer className="border-t border-[var(--border)] mt-16">
          <div className="container-custom py-8 text-center text-sm text-[var(--muted-foreground)]">
            © {new Date().getFullYear()} My Notes
          </div>
        </footer>
      </body>
    </html>
  )
}

import Link from 'next/link'

export default function AdminDashboard() {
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
          <hr className="border-[var(--border)] my-4" />
          <Link href="/" className="block px-3 py-2 rounded hover:bg-[var(--muted)] transition-colors text-[var(--muted-foreground)]">
            ← На сайт
          </Link>
        </nav>
      </aside>

      <main className="ml-64 p-8">
        <h2 className="text-2xl font-bold mb-6">Дашборд</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <DashboardCard title="Заметки" icon="📝" href="/admin/notes" />
          <DashboardCard title="Вкладки" icon="📑" href="/admin/tabs" />
          <DashboardCard title="Файлы" icon="📁" href="/admin/files" />
          <DashboardCard title="На сайт" icon="🌐" href="/" />
        </div>
      </main>
    </div>
  )
}

function DashboardCard({ title, icon, href }: { title: string; icon: string; href: string }) {
  return (
    <Link
      href={href}
      className="block p-6 rounded-xl bg-[var(--background)] border border-[var(--border)] hover:border-[var(--foreground)] transition-colors"
    >
      <span className="text-3xl mb-3 block">{icon}</span>
      <h3 className="font-medium">{title}</h3>
    </Link>
  )
}

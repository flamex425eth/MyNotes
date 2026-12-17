import Link from 'next/link'

export default function AdminDashboard() {
  return (
    <main className="ml-64 p-8">
        <h2 className="text-2xl font-bold mb-6">Дашборд</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <DashboardCard title="Заметки" icon="📝" href="/admin/notes" />
          <DashboardCard title="Вкладки" icon="📑" href="/admin/tabs" />
          <DashboardCard title="Файлы" icon="📁" href="/admin/files" />
          <DashboardCard title="На сайт" icon="🌐" href="/" />
        </div>
    </main>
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

import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Поиск',
  description: 'Поиск по заметкам',
}

export default function SearchPage() {
  return (
    <div className="container-custom py-12">
      <h1 className="text-3xl font-bold mb-8">Поиск</h1>

      <form action="/search" method="GET" className="mb-8">
        <div className="flex gap-2">
          <input
            type="text"
            name="q"
            placeholder="Введите запрос..."
            className="flex-1 px-4 py-3 rounded-lg border border-[var(--border)] bg-transparent focus:outline-none focus:border-[var(--foreground)] transition-colors"
            autoFocus
          />
          <button
            type="submit"
            className="px-6 py-3 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] font-medium hover:opacity-90 transition-opacity"
          >
            Найти
          </button>
        </div>
      </form>

      <div id="search-results">
        <p className="text-[var(--muted-foreground)]">
          Введите запрос для поиска по заметкам.
        </p>
      </div>
    </div>
  )
}

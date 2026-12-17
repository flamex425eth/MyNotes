'use client'

import { FormEvent, useCallback, useEffect, useState } from 'react'

type Category = {
  id: string
  name: string
  slug: string
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadCategories = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/categories')
      if (!res.ok) throw new Error('Failed to fetch categories')
      const data = await res.json()
      setCategories(Array.isArray(data) ? data : (data.items ?? []))
    } catch {
      setError('Не удалось загрузить категории')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadCategories()
  }, [loadCategories])

  async function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const trimmed = name.trim()
    if (!trimmed) return

    setSaving(true)
    setError(null)
    try {
      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: trimmed }),
      })

      if (!res.ok) {
        const data = await res.json().catch(() => null)
        throw new Error(data?.error || 'Ошибка создания категории')
      }

      setName('')
      await loadCategories()
    } catch (addError) {
      setError(addError instanceof Error ? addError.message : 'Ошибка создания категории')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm('Удалить категорию? Связанные заметки останутся без категории.')) {
      return
    }

    setError(null)
    try {
      const res = await fetch(`/api/categories/${id}`, { method: 'DELETE' })
      if (!res.ok) {
        const data = await res.json().catch(() => null)
        throw new Error(data?.error || 'Ошибка удаления категории')
      }
      await loadCategories()
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Ошибка удаления категории')
    }
  }

  return (
    <main className="ml-64 p-8">
      <h2 className="text-2xl font-bold mb-6">Категории</h2>

      <form
        onSubmit={handleAdd}
        className="mb-6 flex flex-wrap items-center gap-3 bg-[var(--background)] border border-[var(--border)] rounded-xl p-4 max-w-2xl"
      >
        <input
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Название категории"
          className="flex-1 min-w-[12rem] px-3 py-2 rounded-lg border border-[var(--border)] bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
        />
        <button
          type="submit"
          disabled={saving || !name.trim()}
          className="px-4 py-2 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {saving ? 'Добавление…' : 'Добавить'}
        </button>
      </form>

      {error && (
        <div className="mb-6 max-w-2xl text-sm text-[var(--destructive)] border border-[var(--destructive)] rounded-lg px-3 py-2">
          {error}
        </div>
      )}

      <div className="max-w-2xl bg-[var(--background)] rounded-xl border border-[var(--border)] overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-[var(--border)] text-left text-sm text-[var(--muted-foreground)]">
              <th className="px-4 py-3">Название</th>
              <th className="px-4 py-3">Slug</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-[var(--muted-foreground)]">
                  Загрузка…
                </td>
              </tr>
            )}
            {!loading &&
              categories.map((category) => (
                <tr key={category.id} className="border-b border-[var(--border)] last:border-0">
                  <td className="px-4 py-3 font-medium">{category.name}</td>
                  <td className="px-4 py-3 text-sm text-[var(--muted-foreground)]">/{category.slug}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => handleDelete(category.id)}
                      className="text-sm text-[var(--destructive)] hover:underline"
                    >
                      Удалить
                    </button>
                  </td>
                </tr>
              ))}
            {!loading && categories.length === 0 && (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-[var(--muted-foreground)]">
                  Нет категорий
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </main>
  )
}
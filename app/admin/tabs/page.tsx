'use client'

import { useCallback, useEffect, useState } from 'react'
import TabForm, { TabFormData, TabTypeValue } from '@/components/admin/TabForm'

type TabItem = {
  id: string
  title: string
  slug: string
  type: TabTypeValue
  order: number
  config: Record<string, unknown>
}

const TYPE_LABELS: Record<TabTypeValue, string> = {
  notes_list: 'Список заметок',
  markdown_page: 'Markdown-страница',
  files_gallery: 'Галерея файлов',
}

export default function AdminTabsPage() {
  const [tabs, setTabs] = useState<TabItem[]>([])
  const [loading, setLoading] = useState(true)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<TabItem | null>(null)
  const [error, setError] = useState<string | null>(null)

  const loadTabs = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/tabs')
      if (!res.ok) throw new Error('Failed to fetch tabs')
      const data = await res.json()
      setTabs(Array.isArray(data) ? data : (data.items ?? []))
    } catch {
      setError('Не удалось загрузить вкладки')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadTabs()
  }, [loadTabs])

  function openCreate() {
    setEditing(null)
    setFormOpen(true)
  }

  function openEdit(tab: TabItem) {
    setEditing(tab)
    setFormOpen(true)
  }

  function closeForm() {
    setFormOpen(false)
    setEditing(null)
  }

  async function handleSaved() {
    closeForm()
    await loadTabs()
  }

  async function handleDelete(id: string) {
    if (!window.confirm('Удалить вкладку?')) return

    setError(null)
    try {
      const res = await fetch(`/api/tabs/${id}`, { method: 'DELETE' })
      if (!res.ok) {
        const data = await res.json().catch(() => null)
        throw new Error(data?.error || 'Ошибка удаления вкладки')
      }
      await loadTabs()
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Ошибка удаления вкладки')
    }
  }

  return (
    <main className="ml-64 p-8">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">Вкладки</h2>
        <button
          onClick={openCreate}
          className="px-4 py-2 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] font-medium hover:opacity-90 transition-opacity"
        >
          + Новая вкладка
        </button>
      </div>

      {formOpen && (
        <div className="mb-8 max-w-3xl">
          <h3 className="text-lg font-semibold mb-4">
            {editing ? 'Редактировать вкладку' : 'Новая вкладка'}
          </h3>
          <TabForm
            mode={editing ? 'edit' : 'create'}
            initialData={
              editing
                ? ({
                    id: editing.id,
                    title: editing.title,
                    slug: editing.slug,
                    type: editing.type,
                    order: editing.order,
                    config: editing.config,
                  } as TabFormData)
                : undefined
            }
            onSaved={handleSaved}
            onCancel={closeForm}
          />
        </div>
      )}

      {error && (
        <div className="mb-6 max-w-3xl text-sm text-[var(--destructive)] border border-[var(--destructive)] rounded-lg px-3 py-2">
          {error}
        </div>
      )}

      <div className="bg-[var(--background)] rounded-xl border border-[var(--border)] overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-[var(--border)] text-left text-sm text-[var(--muted-foreground)]">
              <th className="px-4 py-3">Заголовок</th>
              <th className="px-4 py-3">Slug</th>
              <th className="px-4 py-3">Тип</th>
              <th className="px-4 py-3">Порядок</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-[var(--muted-foreground)]">
                  Загрузка…
                </td>
              </tr>
            )}
            {!loading &&
              tabs.map((tab) => (
                <tr key={tab.id} className="border-b border-[var(--border)] last:border-0">
                  <td className="px-4 py-3 font-medium">
                    <a href={`/tabs/${tab.slug}`} target="_blank" rel="noreferrer" className="hover:underline">
                      {tab.title}
                    </a>
                  </td>
                  <td className="px-4 py-3 text-sm text-[var(--muted-foreground)] font-mono">/{tab.slug}</td>
                  <td className="px-4 py-3">
                    <span className="text-xs px-2 py-0.5 rounded bg-[var(--muted)]">
                      {TYPE_LABELS[tab.type] ?? tab.type}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-[var(--muted-foreground)]">{tab.order}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => openEdit(tab)} className="text-sm hover:underline mr-3">
                      Редактировать
                    </button>
                    <button
                      onClick={() => handleDelete(tab.id)}
                      className="text-sm text-[var(--destructive)] hover:underline"
                    >
                      Удалить
                    </button>
                  </td>
                </tr>
              ))}
            {!loading && tabs.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-[var(--muted-foreground)]">
                  Нет вкладок
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </main>
  )
}

'use client'

import { FormEvent, useEffect, useState } from 'react'

type Settings = {
  site_title: string
  site_description: string
}

export default function AdminSettingsPage() {
  const [siteTitle, setSiteTitle] = useState('')
  const [siteDescription, setSiteDescription] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const res = await fetch('/api/settings')
        if (!res.ok) throw new Error('Failed to fetch settings')

        const data: Settings = await res.json()
        if (cancelled) return

        setSiteTitle(data.site_title ?? '')
        setSiteDescription(data.site_description ?? '')
      } catch {
        if (!cancelled) setError('Не удалось загрузить настройки')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()

    return () => {
      cancelled = true
    }
  }, [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    setSaving(true)
    setSaved(false)
    setError(null)
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          site_title: siteTitle,
          site_description: siteDescription,
        }),
      })

      if (!res.ok) {
        const data = await res.json().catch(() => null)
        throw new Error(data?.error || 'Ошибка сохранения настроек')
      }

      setSaved(true)
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Ошибка сохранения настроек')
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="ml-64 p-8">
      <h2 className="text-2xl font-bold mb-6">Настройки сайта</h2>

      <form
        onSubmit={handleSubmit}
        className="max-w-2xl space-y-5 bg-[var(--background)] border border-[var(--border)] rounded-xl p-6"
      >
        {loading ? (
          <p className="text-sm text-[var(--muted-foreground)]">Загрузка…</p>
        ) : (
          <>
            <div>
              <label htmlFor="site_title" className="block text-sm font-medium mb-1">
                Название сайта (site_title)
              </label>
              <input
                id="site_title"
                type="text"
                value={siteTitle}
                onChange={(event) => {
                  setSiteTitle(event.target.value)
                  setSaved(false)
                }}
                placeholder="MyNotes"
                className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
              />
            </div>

            <div>
              <label htmlFor="site_description" className="block text-sm font-medium mb-1">
                Описание сайта (site_description)
              </label>
              <textarea
                id="site_description"
                value={siteDescription}
                onChange={(event) => {
                  setSiteDescription(event.target.value)
                  setSaved(false)
                }}
                rows={3}
                placeholder="Мои заметки, идеи и знания в одном месте."
                className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
              />
            </div>

            {error && (
              <div className="text-sm text-[var(--destructive)] border border-[var(--destructive)] rounded-lg px-3 py-2">
                {error}
              </div>
            )}

            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? 'Сохранение…' : 'Сохранить'}
              </button>
              {saved && <span className="text-sm text-green-600 dark:text-green-400">Сохранено</span>}
            </div>
          </>
        )}
      </form>
    </main>
  )
}
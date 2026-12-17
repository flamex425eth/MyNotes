'use client'

import { FormEvent, useEffect, useState } from 'react'
import { transliterate } from '@/lib/transliterate'

export type TabTypeValue = 'notes_list' | 'markdown_page' | 'files_gallery'

export type TabFormData = {
  id: string
  title: string
  slug: string
  type: TabTypeValue
  order: number
  config: Record<string, unknown>
}

type SavedTab = {
  id: string
  slug?: string
  [key: string]: unknown
}

type Category = { id: string; name: string; slug: string }

type TabFormProps = {
  mode: 'create' | 'edit'
  initialData?: TabFormData
  onSaved?: (tab: SavedTab) => void
  onCancel?: () => void
}

const TYPE_OPTIONS: { value: TabTypeValue; label: string }[] = [
  { value: 'notes_list', label: 'Список заметок' },
  { value: 'markdown_page', label: 'Markdown-страница' },
  { value: 'files_gallery', label: 'Галерея файлов' },
]

const inputCls =
  'w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]'

const labelCls = 'block text-sm font-medium mb-1'

export default function TabForm({ mode, initialData, onSaved, onCancel }: TabFormProps) {
  const [title, setTitle] = useState(initialData?.title ?? '')
  const [slug, setSlug] = useState(initialData?.slug ?? '')
  const [slugTouched, setSlugTouched] = useState(mode === 'edit')
  const [type, setType] = useState<TabTypeValue>(initialData?.type ?? 'notes_list')
  const [order, setOrder] = useState(String(initialData?.order ?? 0))
  const [categorySlug, setCategorySlug] = useState(
    typeof initialData?.config.categorySlug === 'string' ? initialData.config.categorySlug : ''
  )
  const [tagSlug, setTagSlug] = useState(
    typeof initialData?.config.tagSlug === 'string' ? initialData.config.tagSlug : ''
  )
  const [content, setContent] = useState(
    typeof initialData?.config.content === 'string' ? initialData.config.content : ''
  )
  const [categories, setCategories] = useState<Category[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Категории для notes_list
  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const res = await fetch('/api/categories')
        if (!res.ok) return
        const data = await res.json()
        if (!cancelled) setCategories(Array.isArray(data) ? data : [])
      } catch {
        // Список категорий просто останется пустым
      }
    }

    load()

    return () => {
      cancelled = true
    }
  }, [])

  // Автогенерация slug из title, пока поле не отредактировано вручную
  useEffect(() => {
    if (!slugTouched) {
      setSlug(transliterate(title))
    }
  }, [title, slugTouched])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (mode === 'edit' && !initialData) {
      setError('Не переданы данные вкладки для редактирования')
      return
    }

    setSaving(true)
    setError(null)

    // config зависит от типа вкладки
    const tabConfig: Record<string, unknown> = {}
    if (type === 'markdown_page') {
      tabConfig.content = content
    } else if (type === 'notes_list') {
      if (categorySlug) tabConfig.categorySlug = categorySlug
      const tag = tagSlug.trim()
      if (tag) tabConfig.tagSlug = tag
    } else {
      const tag = tagSlug.trim()
      if (tag) tabConfig.tagSlug = tag
    }

    const payload = {
      title: title.trim(),
      slug: slug.trim() || transliterate(title.trim()),
      type,
      order: parseInt(order, 10) || 0,
      config: tabConfig,
    }

    try {
      const res = await fetch(
        mode === 'create' ? '/api/tabs' : `/api/tabs/${initialData?.id}`,
        {
          method: mode === 'create' ? 'POST' : 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      )

      if (!res.ok) {
        const data = await res.json().catch(() => null)

        if (res.status === 400 && Array.isArray(data?.errors) && data.errors.length > 0) {
          setError(`Ошибка валидации: ${data.errors[0]?.message ?? 'проверьте поля'}`)
        } else {
          setError(data?.error ?? `Ошибка сохранения (${res.status})`)
        }
        return
      }

      const tab: SavedTab = await res.json()
      onSaved?.(tab)
    } catch {
      setError('Ошибка сети при сохранении вкладки')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 bg-[var(--background)] border border-[var(--border)] rounded-xl p-6"
    >
      <div>
        <label htmlFor="tab-title" className={labelCls}>
          Заголовок *
        </label>
        <input
          id="tab-title"
          type="text"
          required
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Заголовок вкладки"
          className={inputCls}
        />
      </div>

      <div>
        <label htmlFor="tab-slug" className={labelCls}>
          Slug <span className="font-normal text-[var(--muted-foreground)]">(автогенерация из заголовка, уникальность проверит API)</span>
        </label>
        <input
          id="tab-slug"
          type="text"
          value={slug}
          onChange={(event) => {
            setSlug(event.target.value)
            setSlugTouched(true)
          }}
          placeholder="my-tab"
          className={`${inputCls} font-mono`}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="tab-type" className={labelCls}>
            Тип
          </label>
          <select
            id="tab-type"
            value={type}
            onChange={(event) => setType(event.target.value as TabTypeValue)}
            className={inputCls}
          >
            {TYPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="tab-order" className={labelCls}>
            Порядок
          </label>
          <input
            id="tab-order"
            type="number"
            value={order}
            onChange={(event) => setOrder(event.target.value)}
            className={inputCls}
          />
        </div>
      </div>

      {type === 'notes_list' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="tab-category" className={labelCls}>
              Категория
            </label>
            <select
              id="tab-category"
              value={categorySlug}
              onChange={(event) => setCategorySlug(event.target.value)}
              className={inputCls}
            >
              <option value="">Без фильтра (все заметки)</option>
              {categories.map((category) => (
                <option key={category.id} value={category.slug}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="tab-tag" className={labelCls}>
              Тег <span className="font-normal text-[var(--muted-foreground)]">(slug, опционально)</span>
            </label>
            <input
              id="tab-tag"
              type="text"
              value={tagSlug}
              onChange={(event) => setTagSlug(event.target.value)}
              placeholder="react"
              className={inputCls}
            />
          </div>
        </div>
      )}

      {type === 'markdown_page' && (
        <div>
          <label htmlFor="tab-content" className={labelCls}>
            Содержимое (Markdown)
          </label>
          <textarea
            id="tab-content"
            value={content}
            onChange={(event) => setContent(event.target.value)}
            rows={10}
            placeholder="Markdown: # заголовки, **жирный**, формулы $E = mc^2$"
            className={`${inputCls} font-mono text-sm`}
          />
        </div>
      )}

      {type === 'files_gallery' && (
        <div>
          <label htmlFor="tab-tag" className={labelCls}>
            Фильтр по тегу <span className="font-normal text-[var(--muted-foreground)]">(slug, опционально — иначе все публичные файлы)</span>
          </label>
          <input
            id="tab-tag"
            type="text"
            value={tagSlug}
            onChange={(event) => setTagSlug(event.target.value)}
            placeholder="react"
            className={inputCls}
          />
        </div>
      )}

      {error && (
        <div className="text-sm text-[var(--destructive)] border border-[var(--destructive)] rounded-lg px-3 py-2">
          {error}
        </div>
      )}

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={saving}
          className="px-4 py-2 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {saving ? 'Сохранение…' : 'Сохранить'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 rounded-lg border border-[var(--border)] font-medium hover:bg-[var(--muted)] transition-colors"
        >
          Отмена
        </button>
      </div>
    </form>
  )
}
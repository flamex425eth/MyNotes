'use client'

import { FormEvent, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import 'katex/dist/katex.min.css'

type NoteStatus = 'draft' | 'published' | 'private'

type Category = { id: string; name: string }

type FileItem = {
  id: string
  name: string
  size: number
}

export type NoteFormInitialData = {
  id: string
  title: string
  contentMd: string
  excerpt: string
  status: NoteStatus
  categoryId: string | null
  tags: string[]
  fileIds: string[]
}

type SavedNote = {
  id: string
  slug?: string
  [key: string]: unknown
}

type NoteFormProps = {
  mode: 'create' | 'edit'
  initialData?: NoteFormInitialData
  onSaved?: (note: SavedNote) => void
}

const STATUS_OPTIONS: { value: NoteStatus; label: string }[] = [
  { value: 'draft', label: 'Черновик' },
  { value: 'published', label: 'Опубликовано' },
  { value: 'private', label: 'Приватная' },
]

const inputCls =
  'w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]'

const labelCls = 'block text-sm font-medium mb-1'

export default function NoteForm({ mode, initialData, onSaved }: NoteFormProps) {
  const router = useRouter()

  const [title, setTitle] = useState(initialData?.title ?? '')
  const [excerpt, setExcerpt] = useState(initialData?.excerpt ?? '')
  const [status, setStatus] = useState<NoteStatus>(initialData?.status ?? 'draft')
  const [categoryId, setCategoryId] = useState(initialData?.categoryId ?? '')
  const [tagsInput, setTagsInput] = useState(initialData?.tags.join(', ') ?? '')
  const [contentMd, setContentMd] = useState(initialData?.contentMd ?? '')
  const [fileIds, setFileIds] = useState<string[]>(initialData?.fileIds ?? [])

  const [categories, setCategories] = useState<Category[]>([])
  const [files, setFiles] = useState<FileItem[]>([])

  const [tab, setTab] = useState<'edit' | 'preview'>('edit')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Списки категорий и файлов загружаются один раз при монтировании
  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const [categoriesRes, filesRes] = await Promise.all([
          fetch('/api/categories'),
          fetch('/api/files?limit=100'),
        ])

        if (cancelled) return

        if (categoriesRes.ok) {
          const data = await categoriesRes.json()
          setCategories(Array.isArray(data) ? data : (data.items ?? []))
        }

        if (filesRes.ok) {
          const data = await filesRes.json()
          setFiles(Array.isArray(data) ? data : (data.items ?? []))
        }
      } catch {
        // Списки просто останутся пустыми
      }
    }

    load()

    return () => {
      cancelled = true
    }
  }, [])

  function toggleFile(id: string) {
    setFileIds((prev) =>
      prev.includes(id) ? prev.filter((fileId) => fileId !== id) : [...prev, id]
    )
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (mode === 'edit' && !initialData) {
      setError('Не переданы данные заметки для редактирования')
      return
    }

    setSaving(true)
    setError(null)

    const payload = {
      title: title.trim(),
      excerpt,
      status,
      categoryId: categoryId || null,
      tags: tagsInput
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean),
      contentMd,
      fileIds,
    }

    try {
      const res = await fetch(
        mode === 'create' ? '/api/notes' : `/api/notes/${initialData?.id}`,
        {
          method: mode === 'create' ? 'POST' : 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      )

      if (!res.ok) {
        const data = await res.json().catch(() => null)

        if (res.status === 400 && Array.isArray(data?.details) && data.details.length > 0) {
          setError(`Ошибка валидации: ${data.details[0]?.message ?? 'проверьте поля'}`)
        } else {
          setError(data?.error ?? `Ошибка сохранения (${res.status})`)
        }
        return
      }

      const note: SavedNote = await res.json()
      onSaved?.(note)
      router.push('/admin/notes')
      router.refresh()
    } catch {
      setError('Ошибка сети при сохранении заметки')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl space-y-5">
      <div>
        <label htmlFor="title" className={labelCls}>
          Заголовок *
        </label>
        <input
          id="title"
          type="text"
          required
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Заголовок заметки"
          className={inputCls}
        />
      </div>

      <div>
        <label htmlFor="excerpt" className={labelCls}>
          Краткое описание
        </label>
        <input
          id="excerpt"
          type="text"
          value={excerpt}
          onChange={(event) => setExcerpt(event.target.value)}
          placeholder="Необязательно"
          className={inputCls}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="status" className={labelCls}>
            Статус
          </label>
          <select
            id="status"
            value={status}
            onChange={(event) => setStatus(event.target.value as NoteStatus)}
            className={inputCls}
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="category" className={labelCls}>
            Категория
          </label>
          <select
            id="category"
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
            className={inputCls}
          >
            <option value="">Без категории</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="tags" className={labelCls}>
          Теги <span className="font-normal text-[var(--muted-foreground)]">(теги через запятую)</span>
        </label>
        <input
          id="tags"
          type="text"
          value={tagsInput}
          onChange={(event) => setTagsInput(event.target.value)}
          placeholder="react, nextjs, заметки"
          className={inputCls}
        />
      </div>

      {/* Markdown-редактор с вкладками «Редактор» / «Предпросмотр» */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <span className="text-sm font-medium">Содержимое (Markdown)</span>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => setTab('edit')}
              className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                tab === 'edit'
                  ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                  : 'hover:bg-[var(--muted)]'
              }`}
            >
              Редактор
            </button>
            <button
              type="button"
              onClick={() => setTab('preview')}
              className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                tab === 'preview'
                  ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                  : 'hover:bg-[var(--muted)]'
              }`}
            >
              Предпросмотр
            </button>
          </div>
        </div>

        {tab === 'edit' ? (
          <textarea
            value={contentMd}
            onChange={(event) => setContentMd(event.target.value)}
            rows={14}
            placeholder="Markdown: # заголовки, **жирный**, таблицы, формулы $E = mc^2$"
            className={`${inputCls} font-mono text-sm`}
          />
        ) : (
          <div className="markdown-body min-h-[14rem] max-h-[32rem] overflow-auto rounded-lg border border-[var(--border)] bg-[var(--background)] p-4 text-sm">
            {contentMd.trim() ? (
              <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                {contentMd}
              </ReactMarkdown>
            ) : (
              <p className="text-[var(--muted-foreground)]">Пусто</p>
            )}
          </div>
        )}
      </div>

      {/* Прикреплённые файлы */}
      <fieldset className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4">
        <legend className="px-2 text-sm font-medium">Прикреплённые файлы</legend>

        {files.length === 0 ? (
          <p className="text-sm text-[var(--muted-foreground)]">
            Нет загруженных файлов. Загрузите их на странице «Файлы».
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {files.map((file) => (
              <label
                key={file.id}
                className="flex items-center gap-2 text-sm cursor-pointer select-none min-w-0"
              >
                <input
                  type="checkbox"
                  checked={fileIds.includes(file.id)}
                  onChange={() => toggleFile(file.id)}
                  className="cursor-pointer shrink-0"
                />
                <span className="truncate" title={file.name}>
                  {file.name}
                </span>
                <span className="ml-auto text-xs text-[var(--muted-foreground)] shrink-0">
                  {(file.size / 1024).toFixed(1)} KB
                </span>
              </label>
            ))}
          </div>
        )}
      </fieldset>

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
          onClick={() => router.push('/admin/notes')}
          className="px-4 py-2 rounded-lg border border-[var(--border)] font-medium hover:bg-[var(--muted)] transition-colors"
        >
          Отмена
        </button>
      </div>
    </form>
  )
}
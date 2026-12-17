'use client'

import { FormEvent, useEffect, useState } from 'react'
import Modal from './Modal'
import type { FlatCategory } from '@/lib/category-tree'

export type NoteModalState = {
  open: boolean
  note?: {
    id: string
    title: string
    excerpt: string
    contentMd: string
    status: string
    categoryId: string | null
    tags: string[]
  } | null
}

type NoteModalProps = {
  state: NoteModalState
  categories: FlatCategory[]
  onClose: () => void
  onSaved: () => void
}

const inputCls =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-100'
const labelCls = 'mb-1 block text-sm font-medium text-slate-700'

const STATUS_OPTIONS = [
  { value: 'draft', label: 'Черновик' },
  { value: 'published', label: 'Опубликовано' },
  { value: 'private', label: 'Приватная' },
]

// Создание/редактирование заметки без перезагрузки страницы
export default function NoteModal({ state, categories, onClose, onSaved }: NoteModalProps) {
  const note = state.note
  const [title, setTitle] = useState('')
  const [excerpt, setExcerpt] = useState('')
  const [status, setStatus] = useState('draft')
  const [categoryId, setCategoryId] = useState('')
  const [tagsInput, setTagsInput] = useState('')
  const [contentMd, setContentMd] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (state.open) {
      setTitle(note?.title ?? '')
      setExcerpt(note?.excerpt ?? '')
      setStatus(note?.status ?? 'draft')
      setCategoryId(note?.categoryId ?? '')
      setTagsInput(note?.tags.join(', ') ?? '')
      setContentMd(note?.contentMd ?? '')
      setError(null)
    }
  }, [state.open, note])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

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
    }

    try {
      const isEdit = Boolean(note)
      const res = await fetch(isEdit ? `/api/notes/${note!.id}` : '/api/notes', {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        const data = await res.json().catch(() => null)
        throw new Error(data?.error || 'Ошибка сохранения заметки')
      }

      onSaved()
      onClose()
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Ошибка сохранения заметки')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open={state.open} title={note ? 'Редактировать заметку' : 'Новая заметка'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className={labelCls}>Заголовок *</label>
          <input
            type="text"
            required
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Заголовок заметки"
            className={inputCls}
          />
        </div>

        <div>
          <label className={labelCls}>Краткое описание</label>
          <input
            type="text"
            value={excerpt}
            onChange={(event) => setExcerpt(event.target.value)}
            placeholder="Необязательно"
            className={inputCls}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={labelCls}>Статус</label>
            <select value={status} onChange={(event) => setStatus(event.target.value)} className={inputCls}>
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelCls}>Категория</label>
            <select value={categoryId} onChange={(event) => setCategoryId(event.target.value)} className={inputCls}>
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
          <label className={labelCls}>
            Теги <span className="font-normal text-slate-400">(через запятую)</span>
          </label>
          <input
            type="text"
            value={tagsInput}
            onChange={(event) => setTagsInput(event.target.value)}
            placeholder="react, hardware"
            className={inputCls}
          />
        </div>

        <div>
          <label className={labelCls}>Содержимое (Markdown)</label>
          <textarea
            value={contentMd}
            onChange={(event) => setContentMd(event.target.value)}
            rows={8}
            placeholder="Markdown с формулами $E = mc^2$"
            className={`${inputCls} font-mono`}
          />
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
            {error}
          </div>
        )}

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-700 disabled:opacity-50"
          >
            {saving ? 'Сохранение…' : 'Сохранить'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50"
          >
            Отмена
          </button>
        </div>
      </form>
    </Modal>
  )
}
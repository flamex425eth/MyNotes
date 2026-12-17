'use client'

import { FormEvent, useEffect, useState } from 'react'
import Modal from './Modal'
import type { FlatCategory } from '@/lib/category-tree'

export type BookModalState = {
  open: boolean
  book?: {
    id: string
    title: string
    author: string
    description: string
    categoryId: string | null
    tags: string[]
  } | null
}

type BookModalProps = {
  state: BookModalState
  categories: FlatCategory[]
  onClose: () => void
  onSaved: () => void
}

const inputCls =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-100'
const labelCls = 'mb-1 block text-sm font-medium text-slate-700'

// Создание/редактирование книги
export default function BookModal({ state, categories, onClose, onSaved }: BookModalProps) {
  const book = state.book
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [description, setDescription] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [tagsInput, setTagsInput] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (state.open) {
      setTitle(book?.title ?? '')
      setAuthor(book?.author ?? '')
      setDescription(book?.description ?? '')
      setCategoryId(book?.categoryId ?? '')
      setTagsInput(book?.tags.join(', ') ?? '')
      setError(null)
    }
  }, [state.open, book])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    setSaving(true)
    setError(null)

    const payload = {
      title: title.trim(),
      author: author.trim() || null,
      description: description || null,
      categoryId: categoryId || null,
      tags: tagsInput
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean),
    }

    try {
      const isEdit = Boolean(book)
      const res = await fetch(isEdit ? `/api/books/${book!.id}` : '/api/books', {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        const data = await res.json().catch(() => null)
        throw new Error(data?.error || 'Ошибка сохранения книги')
      }

      onSaved()
      onClose()
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Ошибка сохранения книги')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open={state.open} title={book ? 'Редактировать книгу' : 'Новая книга'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className={labelCls}>Название *</label>
          <input
            type="text"
            required
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Clean Architecture"
            className={inputCls}
          />
        </div>

        <div>
          <label className={labelCls}>Автор</label>
          <input
            type="text"
            value={author}
            onChange={(event) => setAuthor(event.target.value)}
            placeholder="Robert C. Martin"
            className={inputCls}
          />
        </div>

        <div>
          <label className={labelCls}>Описание</label>
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={3}
            placeholder="Необязательно"
            className={inputCls}
          />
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

        <div>
          <label className={labelCls}>
            Теги <span className="font-normal text-slate-400">(через запятую)</span>
          </label>
          <input
            type="text"
            value={tagsInput}
            onChange={(event) => setTagsInput(event.target.value)}
            placeholder="architecture, books"
            className={inputCls}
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
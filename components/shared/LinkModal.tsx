'use client'

import { FormEvent, useEffect, useState } from 'react'
import Modal from './Modal'
import type { FlatCategory } from '@/lib/category-tree'

export type LinkModalState = {
  open: boolean
  link?: {
    id: string
    title: string
    url: string
    description: string
    categoryId: string | null
    tags: string[]
  } | null
}

type LinkModalProps = {
  state: LinkModalState
  categories: FlatCategory[]
  onClose: () => void
  onSaved: () => void
}

const inputCls =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-100'
const labelCls = 'mb-1 block text-sm font-medium text-slate-700'

// Создание/редактирование ссылки
export default function LinkModal({ state, categories, onClose, onSaved }: LinkModalProps) {
  const link = state.link
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [description, setDescription] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [tagsInput, setTagsInput] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (state.open) {
      setTitle(link?.title ?? '')
      setUrl(link?.url ?? '')
      setDescription(link?.description ?? '')
      setCategoryId(link?.categoryId ?? '')
      setTagsInput(link?.tags.join(', ') ?? '')
      setError(null)
    }
  }, [state.open, link])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    setSaving(true)
    setError(null)

    const payload = {
      title: title.trim(),
      url: url.trim(),
      description,
      categoryId: categoryId || null,
      tags: tagsInput
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean),
    }

    try {
      const isEdit = Boolean(link)
      const res = await fetch(isEdit ? `/api/links/${link!.id}` : '/api/links', {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        const data = await res.json().catch(() => null)
        throw new Error(data?.error || 'Ошибка сохранения ссылки')
      }

      onSaved()
      onClose()
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Ошибка сохранения ссылки')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open={state.open} title={link ? 'Редактировать ссылку' : 'Новая ссылка'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className={labelCls}>Название *</label>
          <input
            type="text"
            required
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Документация React"
            className={inputCls}
          />
        </div>

        <div>
          <label className={labelCls}>URL *</label>
          <input
            type="url"
            required
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="https://example.com"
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
            placeholder="docs, frontend"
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
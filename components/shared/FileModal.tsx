'use client'

import { FormEvent, useEffect, useRef, useState } from 'react'
import Modal from './Modal'
import type { FlatCategory } from '@/lib/category-tree'

export type FileModalState = {
  open: boolean
  // null → режим загрузки; объект → редактирование метаданных
  file?: { id: string; name: string; isPublic: boolean; categoryId: string | null; tags: string[] } | null
}

type FileModalProps = {
  state: FileModalState
  categories: FlatCategory[]
  onClose: () => void
  onSaved: () => void
}

const inputCls =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-100'
const labelCls = 'mb-1 block text-sm font-medium text-slate-700'

// Загрузка файла (multipart) или редактирование его метаданных
export default function FileModal({ state, categories, onClose, onSaved }: FileModalProps) {
  const file = state.file
  const isEdit = Boolean(file)

  const inputRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('')
  const [isPublic, setIsPublic] = useState(false)
  const [categoryId, setCategoryId] = useState('')
  const [tagsInput, setTagsInput] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (state.open) {
      setName(file?.name ?? '')
      setIsPublic(file?.isPublic ?? false)
      setCategoryId(file?.categoryId ?? '')
      setTagsInput(file?.tags.join(', ') ?? '')
      setError(null)
    }
  }, [state.open, file])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    setSaving(true)
    setError(null)

    const tags = tagsInput
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean)

    try {
      let res: Response

      if (isEdit && file) {
        res = await fetch(`/api/files/${file.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: name.trim(), isPublic, categoryId: categoryId || null, tags }),
        })
      } else {
        const selected = inputRef.current?.files?.[0]
        if (!selected) {
          setError('Выберите файл для загрузки')
          setSaving(false)
          return
        }

        const formData = new FormData()
        formData.append('file', selected)
        formData.append('isPublic', String(isPublic))
        if (categoryId) formData.append('categoryId', categoryId)
        if (tags.length > 0) formData.append('tags', tags.join(','))

        res = await fetch('/api/files', { method: 'POST', body: formData })
      }

      if (!res.ok) {
        const data = await res.json().catch(() => null)
        throw new Error(data?.error || 'Ошибка сохранения файла')
      }

      onSaved()
      onClose()
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Ошибка сохранения файла')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={state.open}
      title={isEdit ? 'Редактировать файл' : 'Загрузить файл'}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {!isEdit && (
          <div>
            <label className={labelCls}>Файл * (до 20 МБ)</label>
            <input
              ref={inputRef}
              type="file"
              required
              className="w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-sm"
            />
          </div>
        )}

        {isEdit && (
          <div>
            <label className={labelCls}>Название</label>
            <input
              type="text"
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              className={inputCls}
            />
          </div>
        )}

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
            placeholder="datasheet, manual"
            className={inputCls}
          />
        </div>

        <label className="flex cursor-pointer select-none items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={isPublic}
            onChange={(event) => setIsPublic(event.target.checked)}
            className="cursor-pointer"
          />
          Публичный файл
        </label>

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
            {saving ? 'Сохранение…' : isEdit ? 'Сохранить' : 'Загрузить'}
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
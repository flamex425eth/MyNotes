'use client'

import { FormEvent, useEffect, useState } from 'react'
import Modal from './Modal'
import type { FlatCategory } from '@/lib/category-tree'

export type CategoryModalState = {
  open: boolean
  editing?: FlatCategory
  parentId?: string | null
}

type CategoryModalProps = {
  state: CategoryModalState
  categories: FlatCategory[]
  onClose: () => void
  onSaved: () => void
}

const inputCls =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-100'

// Создание/переименование категории с выбором родителя
export default function CategoryModal({ state, categories, onClose, onSaved }: CategoryModalProps) {
  const editing = state.editing
  const [name, setName] = useState('')
  const [parentId, setParentId] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (state.open) {
      setName(editing?.name ?? '')
      setParentId(editing ? (editing.parentId ?? '') : (state.parentId ?? ''))
      setError(null)
    }
  }, [state.open, editing, state.parentId])

  // Себя и всех потомков нельзя выбрать родителем (защита от циклов)
  const excluded = new Set<string>()
  if (editing) {
    excluded.add(editing.id)
    const walk = (pid: string) => {
      for (const c of categories) {
        if (c.parentId === pid) {
          excluded.add(c.id)
          walk(c.id)
        }
      }
    }
    walk(editing.id)
  }
  const parentOptions = categories.filter((c) => !excluded.has(c.id))

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const trimmed = name.trim()
    if (!trimmed) return

    setSaving(true)
    setError(null)
    try {
      const res = await fetch(editing ? `/api/categories/${editing.id}` : '/api/categories', {
        method: editing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: trimmed, parentId: parentId || null }),
      })

      if (!res.ok) {
        const data = await res.json().catch(() => null)
        throw new Error(data?.error || 'Ошибка сохранения категории')
      }

      onSaved()
      onClose()
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Ошибка сохранения категории')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={state.open}
      title={editing ? 'Переименовать категорию' : 'Новая категория'}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Название</label>
          <input
            type="text"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Например, Оборудование"
            className={inputCls}
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Родительская категория</label>
          <select value={parentId} onChange={(event) => setParentId(event.target.value)} className={inputCls}>
            <option value="">Без родителя (корневая)</option>
            {parentOptions.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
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
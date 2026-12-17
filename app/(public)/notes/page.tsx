'use client'

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import SidebarTree from '@/components/shared/SidebarTree'
import SearchBar from '@/components/shared/SearchBar'
import TagList from '@/components/shared/TagList'
import CategoryModal, { CategoryModalState } from '@/components/shared/CategoryModal'
import NoteModal, { NoteModalState } from '@/components/shared/NoteModal'
import { btnPrimary, btnSecondary, editBtn, deleteBtn, statusBadge } from '@/components/shared/ui-classes'
import {
  buildCategoryTree,
  collectDescendantIds,
  resolveCategoryId,
  type FlatCategory,
} from '@/lib/category-tree'

type NoteTag = { tag: { id: string; name: string } }

type Note = {
  id: string
  title: string
  excerpt: string
  contentMd: string
  status: string
  slug: string
  categoryId: string | null
  category?: { id: string; name: string; slug: string } | null
  tags: NoteTag[]
  createdAt: string
}

export default function NotesPage() {
  return (
    <Suspense fallback={<div className="container-custom py-8 text-slate-500">Загрузка…</div>}>
      <NotesPageContent />
    </Suspense>
  )
}

function NotesPageContent() {
  const searchParams = useSearchParams()
  const categoryParam = searchParams.get('category')

  const [notes, setNotes] = useState<Note[]>([])
  const [categories, setCategories] = useState<FlatCategory[]>([])
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [activeTags, setActiveTags] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [noteModal, setNoteModal] = useState<NoteModalState>({ open: false, note: null })
  const [categoryModal, setCategoryModal] = useState<CategoryModalState>({ open: false })

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [notesRes, categoriesRes] = await Promise.all([
        fetch('/api/notes?limit=100'),
        fetch('/api/categories'),
      ])

      if (!notesRes.ok || !categoriesRes.ok) throw new Error('fetch failed')

      const notesData = await notesRes.json()
      const categoriesData = await categoriesRes.json()

      setNotes(notesData.items ?? notesData)
      setCategories(Array.isArray(categoriesData) ? categoriesData : [])
    } catch {
      setError('Не удалось загрузить данные')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  // Параметр ?category= (id или slug) → выбранная категория
  useEffect(() => {
    setSelectedCategoryId(resolveCategoryId(categories, categoryParam))
  }, [categories, categoryParam])

  const tree = useMemo(() => buildCategoryTree(categories), [categories])

  // Категория + все потомки (фильтр по поддереву)
  const selectedIds = useMemo(() => {
    if (!selectedCategoryId) return null
    return collectDescendantIds(categories, selectedCategoryId)
  }, [categories, selectedCategoryId])

  const allTags = useMemo(() => {
    const set = new Set<string>()
    notes.forEach((note) => note.tags.forEach(({ tag }) => set.add(tag.name)))
    return Array.from(set).sort()
  }, [notes])

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase()

    return notes.filter((note) => {
      if (selectedIds && (!note.categoryId || !selectedIds.has(note.categoryId))) return false

      const tagNames = note.tags.map(({ tag }) => tag.name)
      if (activeTags.length > 0 && !activeTags.every((tag) => tagNames.includes(tag))) return false

      if (q) {
        const inTitle = note.title.toLowerCase().includes(q)
        const inTags = tagNames.some((tag) => tag.toLowerCase().includes(q))
        if (!inTitle && !inTags) return false
      }

      return true
    })
  }, [notes, selectedIds, activeTags, search])

  function toggleTag(tag: string) {
    setActiveTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]))
  }

  const selectedCategoryName = categories.find((c) => c.id === selectedCategoryId)?.name

  async function handleDeleteNote(id: string) {
    if (!window.confirm('Удалить заметку?')) return

    const res = await fetch(`/api/notes/${id}`, { method: 'DELETE' })
    if (res.ok) await load()
  }

  async function handleDeleteCategory(id: string) {
    if (!window.confirm('Удалить категорию? Связанные записи останутся без категории.')) return

    const res = await fetch(`/api/categories/${id}`, { method: 'DELETE' })
    if (res.ok) {
      if (selectedCategoryId === id) setSelectedCategoryId(null)
      await load()
    }
  }

  function openEditNote(note: Note) {
    setNoteModal({
      open: true,
      note: {
        id: note.id,
        title: note.title,
        excerpt: note.excerpt,
        contentMd: note.contentMd,
        status: note.status,
        categoryId: note.categoryId,
        tags: note.tags.map(({ tag }) => tag.name),
      },
    })
  }

  return (
    <div className="container-custom py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold text-slate-900">
          Заметки{selectedCategoryName ? `: ${selectedCategoryName}` : ''}
        </h1>
        <div className="flex gap-2">
          <button
            onClick={() => setNoteModal({ open: true, note: null })}
            className={btnPrimary}
          >
            + Заметка
          </button>
          <button
            onClick={() => setCategoryModal({ open: true, parentId: selectedCategoryId })}
            className={btnSecondary}
          >
            + Категория
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <aside className="h-fit rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
            Категории
          </h2>
          <SidebarTree
            nodes={tree}
            selectedId={selectedCategoryId}
            onSelect={setSelectedCategoryId}
            onAddChild={(parentId) => setCategoryModal({ open: true, parentId })}
            onRename={(node) => setCategoryModal({ open: true, editing: node })}
            onDelete={(node) => handleDeleteCategory(node.id)}
          />
        </aside>

        <div>
          <div className="mb-4 space-y-3">
            <SearchBar value={search} onChange={setSearch} placeholder="Поиск по названию и тегам…" />
            <TagList tags={allTags} activeTags={activeTags} onTagClick={toggleTag} />
          </div>

          {loading && <p className="text-slate-500">Загрузка…</p>}
          {error && <p className="text-red-600">{error}</p>}

          {!loading && !error && filteredNotes.length === 0 && (
            <p className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-slate-500">
              Заметок не найдено
            </p>
          )}

          <div className="space-y-4">
            {filteredNotes.map((note) => (
              <article
                key={note.id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:border-slate-300 hover:shadow-md"
              >
                <div className="mb-1 flex items-start justify-between gap-3">
                  <a
                    href={`/notes/${note.slug}`}
                    className="text-lg font-medium text-slate-900 hover:underline"
                  >
                    {note.title}
                  </a>
                  <div className="flex shrink-0 gap-2">
                    <button onClick={() => openEditNote(note)} className={editBtn}>
                      Редактировать
                    </button>
                    <button onClick={() => handleDeleteNote(note.id)} className={deleteBtn}>
                      Удалить
                    </button>
                  </div>
                </div>

                {/* Теги под заголовком */}
                <div className="mb-2">
                  <TagList
                    tags={note.tags.map(({ tag }) => tag.name)}
                    activeTags={activeTags}
                    onTagClick={toggleTag}
                  />
                </div>

                {note.excerpt && <p className="mb-2 text-sm text-slate-600">{note.excerpt}</p>}

                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <time>{new Date(note.createdAt).toLocaleDateString('ru-RU')}</time>
                  {note.category && (
                    <span className="rounded bg-slate-100 px-2 py-0.5">{note.category.name}</span>
                  )}
                  <span className={statusBadge[note.status] ?? ''}>{note.status}</span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>

      <NoteModal
        state={noteModal}
        categories={categories}
        onClose={() => setNoteModal({ open: false, note: null })}
        onSaved={load}
      />
      <CategoryModal
        state={categoryModal}
        categories={categories}
        onClose={() => setCategoryModal({ open: false })}
        onSaved={load}
      />
    </div>
  )
}
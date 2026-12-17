'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import SidebarTree from '@/components/shared/SidebarTree'
import SearchBar from '@/components/shared/SearchBar'
import TagList from '@/components/shared/TagList'
import CategoryModal, { CategoryModalState } from '@/components/shared/CategoryModal'
import BookModal, { BookModalState } from '@/components/shared/BookModal'
import { btnPrimary, btnSecondary, editBtn, deleteBtn } from '@/components/shared/ui-classes'
import {
  buildCategoryTree,
  collectDescendantIds,
  resolveCategoryId,
  type FlatCategory,
} from '@/lib/category-tree'

type BookItem = {
  id: string
  title: string
  author: string | null
  description: string | null
  categoryId: string | null
  category?: { id: string; name: string; slug: string } | null
  tags: string[]
  createdAt: string
}

export default function BooksPage() {
  const [books, setBooks] = useState<BookItem[]>([])
  const [categories, setCategories] = useState<FlatCategory[]>([])
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [activeTags, setActiveTags] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [bookModal, setBookModal] = useState<BookModalState>({ open: false, book: null })
  const [categoryModal, setCategoryModal] = useState<CategoryModalState>({ open: false })

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [booksRes, categoriesRes] = await Promise.all([
        fetch('/api/books'),
        fetch('/api/categories'),
      ])

      if (!booksRes.ok || !categoriesRes.ok) throw new Error('fetch failed')

      const booksData = await booksRes.json()
      const categoriesData = await categoriesRes.json()

      setBooks(Array.isArray(booksData) ? booksData : [])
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

  const tree = useMemo(() => buildCategoryTree(categories), [categories])

  const selectedIds = useMemo(() => {
    if (!selectedCategoryId) return null
    return collectDescendantIds(categories, selectedCategoryId)
  }, [categories, selectedCategoryId])

  const allTags = useMemo(() => {
    const set = new Set<string>()
    books.forEach((book) => book.tags.forEach((tag) => set.add(tag)))
    return Array.from(set).sort()
  }, [books])

  const filteredBooks = useMemo(() => {
    const q = search.trim().toLowerCase()

    return books.filter((book) => {
      if (selectedIds && (!book.categoryId || !selectedIds.has(book.categoryId))) return false
      if (activeTags.length > 0 && !activeTags.every((tag) => book.tags.includes(tag))) return false

      if (q) {
        const inTitle = book.title.toLowerCase().includes(q)
        const inAuthor = (book.author ?? '').toLowerCase().includes(q)
        const inTags = book.tags.some((tag) => tag.toLowerCase().includes(q))
        if (!inTitle && !inAuthor && !inTags) return false
      }

      return true
    })
  }, [books, selectedIds, activeTags, search])

  function toggleTag(tag: string) {
    setActiveTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]))
  }

  const selectedCategoryName = categories.find((c) => c.id === selectedCategoryId)?.name

  async function handleDeleteBook(id: string) {
    if (!window.confirm('Удалить книгу?')) return

    const res = await fetch(`/api/books/${id}`, { method: 'DELETE' })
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

  return (
    <div className="container-custom py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold text-slate-900">
          Книги{selectedCategoryName ? `: ${selectedCategoryName}` : ''}
        </h1>
        <div className="flex gap-2">
          <button onClick={() => setBookModal({ open: true, book: null })} className={btnPrimary}>
            + Книга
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
            <SearchBar value={search} onChange={setSearch} placeholder="Поиск по названию, автору и тегам…" />
            <TagList tags={allTags} activeTags={activeTags} onTagClick={toggleTag} />
          </div>

          {loading && <p className="text-slate-500">Загрузка…</p>}
          {error && <p className="text-red-600">{error}</p>}

          {!loading && !error && filteredBooks.length === 0 && (
            <p className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-slate-500">
              Книг не найдено
            </p>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            {filteredBooks.map((book) => (
              <article
                key={book.id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:border-slate-300 hover:shadow-md"
              >
                <div className="mb-1 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate font-medium text-slate-900">📚 {book.title}</h3>
                    {book.author && <p className="text-sm text-slate-500">{book.author}</p>}
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button
                      onClick={() =>
                        setBookModal({
                          open: true,
                          book: {
                            id: book.id,
                            title: book.title,
                            author: book.author ?? '',
                            description: book.description ?? '',
                            categoryId: book.categoryId,
                            tags: book.tags,
                          },
                        })
                      }
                      className={editBtn}
                    >
                      Редактировать
                    </button>
                    <button onClick={() => handleDeleteBook(book.id)} className={deleteBtn}>
                      Удалить
                    </button>
                  </div>
                </div>

                <div className="mb-2">
                  <TagList tags={book.tags} activeTags={activeTags} onTagClick={toggleTag} />
                </div>

                {book.description && (
                  <p className="mb-2 text-sm text-slate-600">{book.description}</p>
                )}

                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <time>{new Date(book.createdAt).toLocaleDateString('ru-RU')}</time>
                  {book.category && (
                    <span className="rounded bg-slate-100 px-2 py-0.5">{book.category.name}</span>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>

      <BookModal
        state={bookModal}
        categories={categories}
        onClose={() => setBookModal({ open: false, book: null })}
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
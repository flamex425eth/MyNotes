'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import SidebarTree from '@/components/shared/SidebarTree'
import SearchBar from '@/components/shared/SearchBar'
import TagList from '@/components/shared/TagList'
import CategoryModal, { CategoryModalState } from '@/components/shared/CategoryModal'
import LinkModal, { LinkModalState } from '@/components/shared/LinkModal'
import { btnPrimary, btnSecondary, editBtn, deleteBtn } from '@/components/shared/ui-classes'
import {
  buildCategoryTree,
  collectDescendantIds,
  resolveCategoryId,
  type FlatCategory,
} from '@/lib/category-tree'

type LinkItem = {
  id: string
  title: string
  url: string
  description: string | null
  categoryId: string | null
  category?: { id: string; name: string; slug: string } | null
  tags: string[]
  createdAt: string
}

export default function LinksPage() {
  const [links, setLinks] = useState<LinkItem[]>([])
  const [categories, setCategories] = useState<FlatCategory[]>([])
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [activeTags, setActiveTags] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [linkModal, setLinkModal] = useState<LinkModalState>({ open: false, link: null })
  const [categoryModal, setCategoryModal] = useState<CategoryModalState>({ open: false })

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [linksRes, categoriesRes] = await Promise.all([
        fetch('/api/links'),
        fetch('/api/categories'),
      ])

      if (!linksRes.ok || !categoriesRes.ok) throw new Error('fetch failed')

      const linksData = await linksRes.json()
      const categoriesData = await categoriesRes.json()

      setLinks(Array.isArray(linksData) ? linksData : [])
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
    links.forEach((link) => link.tags.forEach((tag) => set.add(tag)))
    return Array.from(set).sort()
  }, [links])

  const filteredLinks = useMemo(() => {
    const q = search.trim().toLowerCase()

    return links.filter((link) => {
      if (selectedIds && (!link.categoryId || !selectedIds.has(link.categoryId))) return false
      if (activeTags.length > 0 && !activeTags.every((tag) => link.tags.includes(tag))) return false

      if (q) {
        const inTitle = link.title.toLowerCase().includes(q)
        const inUrl = link.url.toLowerCase().includes(q)
        const inTags = link.tags.some((tag) => tag.toLowerCase().includes(q))
        if (!inTitle && !inUrl && !inTags) return false
      }

      return true
    })
  }, [links, selectedIds, activeTags, search])

  function toggleTag(tag: string) {
    setActiveTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]))
  }

  const selectedCategoryName = categories.find((c) => c.id === selectedCategoryId)?.name

  async function handleDeleteLink(id: string) {
    if (!window.confirm('Удалить ссылку?')) return

    const res = await fetch(`/api/links/${id}`, { method: 'DELETE' })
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
          Ссылки{selectedCategoryName ? `: ${selectedCategoryName}` : ''}
        </h1>
        <div className="flex gap-2">
          <button onClick={() => setLinkModal({ open: true, link: null })} className={btnPrimary}>
            + Ссылка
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
            <SearchBar value={search} onChange={setSearch} placeholder="Поиск по названию, URL и тегам…" />
            <TagList tags={allTags} activeTags={activeTags} onTagClick={toggleTag} />
          </div>

          {loading && <p className="text-slate-500">Загрузка…</p>}
          {error && <p className="text-red-600">{error}</p>}

          {!loading && !error && filteredLinks.length === 0 && (
            <p className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-slate-500">
              Ссылок не найдено
            </p>
          )}

          <div className="space-y-4">
            {filteredLinks.map((link) => (
              <article
                key={link.id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:border-slate-300 hover:shadow-md"
              >
                <div className="mb-1 flex items-start justify-between gap-3">
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-lg font-medium text-slate-900 hover:underline"
                  >
                    {link.title}
                  </a>
                  <div className="flex shrink-0 gap-2">
                    <button
                      onClick={() =>
                        setLinkModal({
                          open: true,
                          link: {
                            id: link.id,
                            title: link.title,
                            url: link.url,
                            description: link.description ?? '',
                            categoryId: link.categoryId,
                            tags: link.tags,
                          },
                        })
                      }
                      className={editBtn}
                    >
                      Редактировать
                    </button>
                    <button onClick={() => handleDeleteLink(link.id)} className={deleteBtn}>
                      Удалить
                    </button>
                  </div>
                </div>

                <p className="mb-2 truncate text-xs text-sky-600">{link.url}</p>

                <div className="mb-2">
                  <TagList tags={link.tags} activeTags={activeTags} onTagClick={toggleTag} />
                </div>

                {link.description && (
                  <p className="mb-2 text-sm text-slate-600">{link.description}</p>
                )}

                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <time>{new Date(link.createdAt).toLocaleDateString('ru-RU')}</time>
                  {link.category && (
                    <span className="rounded bg-slate-100 px-2 py-0.5">{link.category.name}</span>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>

      <LinkModal
        state={linkModal}
        categories={categories}
        onClose={() => setLinkModal({ open: false, link: null })}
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
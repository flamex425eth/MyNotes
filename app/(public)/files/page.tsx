'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import SidebarTree from '@/components/shared/SidebarTree'
import SearchBar from '@/components/shared/SearchBar'
import TagList from '@/components/shared/TagList'
import CategoryModal, { CategoryModalState } from '@/components/shared/CategoryModal'
import FileModal, { FileModalState } from '@/components/shared/FileModal'
import { btnPrimary, btnSecondary, editBtn, deleteBtn } from '@/components/shared/ui-classes'
import {
  buildCategoryTree,
  collectDescendantIds,
  resolveCategoryId,
  type FlatCategory,
} from '@/lib/category-tree'

type FileItem = {
  id: string
  name: string
  path: string
  mime: string
  size: number
  isPublic: boolean
  categoryId: string | null
  tags: string[]
  createdAt: string
}

export default function FilesPage() {
  const [files, setFiles] = useState<FileItem[]>([])
  const [categories, setCategories] = useState<FlatCategory[]>([])
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [activeTags, setActiveTags] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [fileModal, setFileModal] = useState<FileModalState>({ open: false, file: null })
  const [categoryModal, setCategoryModal] = useState<CategoryModalState>({ open: false })

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [filesRes, categoriesRes] = await Promise.all([
        fetch('/api/files?limit=100'),
        fetch('/api/categories'),
      ])

      if (!filesRes.ok || !categoriesRes.ok) throw new Error('fetch failed')

      const filesData = await filesRes.json()
      const categoriesData = await categoriesRes.json()

      setFiles(filesData.items ?? filesData)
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
    files.forEach((file) => file.tags.forEach((tag) => set.add(tag)))
    return Array.from(set).sort()
  }, [files])

  const filteredFiles = useMemo(() => {
    const q = search.trim().toLowerCase()

    return files.filter((file) => {
      if (selectedIds && (!file.categoryId || !selectedIds.has(file.categoryId))) return false
      if (activeTags.length > 0 && !activeTags.every((tag) => file.tags.includes(tag))) return false

      if (q) {
        const inName = file.name.toLowerCase().includes(q)
        const inTags = file.tags.some((tag) => tag.toLowerCase().includes(q))
        if (!inName && !inTags) return false
      }

      return true
    })
  }, [files, selectedIds, activeTags, search])

  function toggleTag(tag: string) {
    setActiveTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]))
  }

  const selectedCategoryName = categories.find((c) => c.id === selectedCategoryId)?.name

  async function handleDeleteFile(id: string) {
    if (!window.confirm('Удалить файл?')) return

    const res = await fetch(`/api/files/${id}`, { method: 'DELETE' })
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

  function fileIcon(mime: string) {
    if (mime.startsWith('image/')) return '🖼️'
    if (mime.startsWith('video/')) return '🎬'
    if (mime.includes('pdf')) return '📕'
    return '📄'
  }

  return (
    <div className="container-custom py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold text-slate-900">
          Файлы{selectedCategoryName ? `: ${selectedCategoryName}` : ''}
        </h1>
        <div className="flex gap-2">
          <button onClick={() => setFileModal({ open: true, file: null })} className={btnPrimary}>
            + Файл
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

          {!loading && !error && filteredFiles.length === 0 && (
            <p className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-slate-500">
              Файлов не найдено
            </p>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            {filteredFiles.map((file) => (
              <article
                key={file.id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:border-slate-300 hover:shadow-md"
              >
                <div className="mb-1 flex items-start justify-between gap-3">
                  <a
                    href={file.path}
                    target="_blank"
                    rel="noreferrer"
                    className="min-w-0 flex-1 truncate font-medium text-slate-900 hover:underline"
                    title={file.name}
                  >
                    {fileIcon(file.mime)} {file.name}
                  </a>
                  <div className="flex shrink-0 gap-2">
                    <button
                      onClick={() =>
                        setFileModal({
                          open: true,
                          file: {
                            id: file.id,
                            name: file.name,
                            isPublic: file.isPublic,
                            categoryId: file.categoryId,
                            tags: file.tags,
                          },
                        })
                      }
                      className={editBtn}
                    >
                      Редактировать
                    </button>
                    <button onClick={() => handleDeleteFile(file.id)} className={deleteBtn}>
                      Удалить
                    </button>
                  </div>
                </div>

                <div className="mb-2">
                  <TagList tags={file.tags} activeTags={activeTags} onTagClick={toggleTag} />
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span>{(file.size / 1024).toFixed(1)} KB</span>
                  <span>· {file.mime}</span>
                  <time>{new Date(file.createdAt).toLocaleDateString('ru-RU')}</time>
                  {file.isPublic && (
                    <span className="rounded bg-green-100 px-2 py-0.5 text-green-700">публичный</span>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>

      <FileModal
        state={fileModal}
        categories={categories}
        onClose={() => setFileModal({ open: false, file: null })}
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
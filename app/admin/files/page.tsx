'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'

type FileItem = {
  id: string
  name: string
  path: string
  mime: string
  size: number
  isPublic: boolean
  createdAt: string
}

export default function AdminFilesPage() {
  const [files, setFiles] = useState<FileItem[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [isPublic, setIsPublic] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const loadFiles = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/files?limit=100')
      if (!res.ok) throw new Error('Failed to fetch files')
      const data = await res.json()
      setFiles(data.items ?? [])
    } catch {
      setError('Не удалось загрузить список файлов')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadFiles()
  }, [loadFiles])

  async function handleUpload(event: React.FormEvent) {
    event.preventDefault()

    const uploaded = fileInputRef.current?.files?.[0]
    if (!uploaded) {
      setError('Выберите файл для загрузки')
      return
    }

    setUploading(true)
    setError(null)
    try {
      const formData = new FormData()
      formData.append('file', uploaded)
      formData.append('isPublic', String(isPublic))

      const res = await fetch('/api/files', { method: 'POST', body: formData })
      if (!res.ok) {
        const data = await res.json().catch(() => null)
        throw new Error(data?.error || 'Ошибка загрузки файла')
      }

      if (fileInputRef.current) fileInputRef.current.value = ''
      setIsPublic(false)
      await loadFiles()
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'Ошибка загрузки файла')
    } finally {
      setUploading(false)
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm('Удалить файл?')) return

    setError(null)
    try {
      const res = await fetch(`/api/files/${id}`, { method: 'DELETE' })
      if (!res.ok) {
        const data = await res.json().catch(() => null)
        throw new Error(data?.error || 'Ошибка удаления файла')
      }
      setFiles((prev) => prev.filter((file) => file.id !== id))
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Ошибка удаления файла')
    }
  }

  return (
    <div className="min-h-screen bg-[var(--muted)]">
      <aside className="fixed left-0 top-0 bottom-0 w-64 bg-[var(--background)] border-r border-[var(--border)] p-6">
        <h1 className="text-xl font-bold mb-8">⚙️ Админ</h1>
        <nav className="space-y-2">
          <Link href="/admin" className="block px-3 py-2 rounded hover:bg-[var(--muted)] transition-colors">
            Дашборд
          </Link>
          <Link href="/admin/notes" className="block px-3 py-2 rounded hover:bg-[var(--muted)] transition-colors">
            Заметки
          </Link>
          <Link href="/admin/tabs" className="block px-3 py-2 rounded hover:bg-[var(--muted)] transition-colors">
            Вкладки
          </Link>
          <Link href="/admin/files" className="block px-3 py-2 rounded bg-[var(--muted)] font-medium">
            Файлы
          </Link>
          <hr className="border-[var(--border)] my-4" />
          <Link href="/" className="block px-3 py-2 rounded hover:bg-[var(--muted)] transition-colors text-[var(--muted-foreground)]">
            ← На сайт
          </Link>
        </nav>
      </aside>

      <main className="ml-64 p-8">
        <h2 className="text-2xl font-bold mb-6">Файлы</h2>

        <form
          onSubmit={handleUpload}
          className="mb-6 flex flex-wrap items-center gap-4 bg-[var(--background)] border border-[var(--border)] rounded-xl p-4"
        >
          <input
            ref={fileInputRef}
            type="file"
            className="text-sm file:mr-3 file:px-3 file:py-1.5 file:rounded-lg file:border-0 file:bg-[var(--muted)] file:text-sm file:cursor-pointer"
          />
          <label className="flex items-center gap-2 text-sm cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(event) => setIsPublic(event.target.checked)}
              className="cursor-pointer"
            />
            Публичный
          </label>
          <button
            type="submit"
            disabled={uploading}
            className="px-4 py-2 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {uploading ? 'Загрузка…' : 'Загрузить файл'}
          </button>
          {error && <span className="text-sm text-[var(--destructive)]">{error}</span>}
        </form>

        <div className="bg-[var(--background)] rounded-xl border border-[var(--border)] overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[var(--border)] text-left text-sm text-[var(--muted-foreground)]">
                <th className="px-4 py-3">Имя</th>
                <th className="px-4 py-3">MIME</th>
                <th className="px-4 py-3">Размер</th>
                <th className="px-4 py-3">Публичный</th>
                <th className="px-4 py-3">Дата</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[var(--muted-foreground)]">
                    Загрузка…
                  </td>
                </tr>
              )}
              {!loading &&
                files.map((file) => (
                  <tr key={file.id} className="border-b border-[var(--border)] last:border-0">
                    <td className="px-4 py-3 font-medium">
                      <a href={file.path} target="_blank" rel="noreferrer" className="hover:underline">
                        {file.name}
                      </a>
                    </td>
                    <td className="px-4 py-3 text-sm text-[var(--muted-foreground)]">{file.mime}</td>
                    <td className="px-4 py-3 text-sm text-[var(--muted-foreground)]">
                      {(file.size / 1024).toFixed(1)} KB
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full ${
                          file.isPublic
                            ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                            : 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
                        }`}
                      >
                        {file.isPublic ? 'Да' : 'Нет'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-[var(--muted-foreground)]">
                      {new Date(file.createdAt).toLocaleDateString('ru-RU')}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => handleDelete(file.id)}
                        className="text-sm text-[var(--destructive)] hover:underline"
                      >
                        Удалить
                      </button>
                    </td>
                  </tr>
                ))}
              {!loading && files.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[var(--muted-foreground)]">
                    Нет файлов
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  )
}


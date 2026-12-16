import { prisma } from '@/lib/prisma'
import type { Metadata } from 'next'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Файлы',
  description: 'Публичные файлы',
}

export default async function FilesPage() {
  const files = await prisma.file.findMany({
    where: { isPublic: true },
    orderBy: { createdAt: 'desc' },
  })

  return (
    <div className="container-custom py-12">
      <h1 className="text-3xl font-bold mb-8">Файлы</h1>

      {files.length === 0 ? (
        <p className="text-[var(--muted-foreground)]">Нет публичных файлов.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {files.map((file) => (
            <a
              key={file.id}
              href={file.path}
              target="_blank"
              rel="noopener noreferrer"
              className="block p-5 rounded-lg border border-[var(--border)] hover:border-[var(--foreground)] transition-colors"
            >
              <div className="flex items-start gap-3">
                <span className="text-2xl">
                  {file.mime.startsWith('image/') ? '🖼️' : file.mime.startsWith('video/') ? '🎬' : '📄'}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{file.name}</p>
                  <p className="text-xs text-[var(--muted-foreground)] mt-1">
                    {(file.size / 1024).toFixed(1)} KB · {file.mime}
                  </p>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    {new Date(file.createdAt).toLocaleDateString('ru-RU')}
                  </p>
                </div>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  )
}

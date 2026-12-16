import { prisma } from '@/lib/prisma'
import { notFound } from 'next/navigation'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import type { Metadata } from 'next'

export const dynamic = 'force-dynamic'

interface Props {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const tab = await prisma.tab.findUnique({ where: { slug } })
  if (!tab) return { title: 'Не найдено' }
  return { title: tab.title }
}

export default async function TabPage({ params }: Props) {
  const { slug } = await params
  const tab = await prisma.tab.findUnique({ where: { slug } })

  if (!tab) notFound()

  // config — поле типа Json в Prisma (возвращается как объект)
  const config = (tab.config ?? {}) as Record<string, unknown>

  return (
    <div className="container-custom py-12">
      <h1 className="text-3xl font-bold mb-8">{tab.title}</h1>

      {tab.type === 'markdown_page' && (
        <div className="prose prose-neutral dark:prose-invert max-w-none">
          <ReactMarkdown
            remarkPlugins={[remarkGfm, remarkMath]}
            rehypePlugins={[rehypeKatex]}
          >
            {String(config.content ?? '')}
          </ReactMarkdown>
        </div>
      )}

      {tab.type === 'notes_list' && (
        <NotesList categorySlug={String(config.categorySlug ?? '') || undefined} tagSlug={String(config.tagSlug ?? '') || undefined} />
      )}

      {tab.type === 'files_gallery' && (
        <FilesGallery />
      )}
    </div>
  )
}

async function NotesList({ categorySlug, tagSlug }: { categorySlug?: string; tagSlug?: string }) {
  const where: Record<string, unknown> = { status: 'published' }

  if (categorySlug) {
    where.category = { slug: categorySlug }
  }

  if (tagSlug) {
    where.tags = { some: { tag: { slug: tagSlug } } }
  }

  const notes = await prisma.note.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: { category: true },
  })

  if (notes.length === 0) {
    return <p className="text-[var(--muted-foreground)]">Нет заметок.</p>
  }

  return (
    <div className="space-y-4">
      {notes.map((note) => (
        <article key={note.id} className="p-5 rounded-lg border border-[var(--border)]">
          <a href={`/notes/${note.slug}`} className="block">
            <h3 className="text-lg font-medium mb-1 hover:underline">{note.title}</h3>
            {note.excerpt && (
              <p className="text-sm text-[var(--muted-foreground)]">{note.excerpt}</p>
            )}
            <time className="text-xs text-[var(--muted-foreground)] mt-2 block">
              {new Date(note.createdAt).toLocaleDateString('ru-RU')}
            </time>
          </a>
        </article>
      ))}
    </div>
  )
}

async function FilesGallery() {
  const files = await prisma.file.findMany({
    where: { isPublic: true },
    orderBy: { createdAt: 'desc' },
  })

  if (files.length === 0) {
    return <p className="text-[var(--muted-foreground)]">Нет файлов.</p>
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
      {files.map((file) => (
        <a
          key={file.id}
          href={file.path}
          target="_blank"
          rel="noopener noreferrer"
          className="block p-4 rounded-lg border border-[var(--border)] hover:border-[var(--foreground)] transition-colors text-center"
        >
          <div className="text-3xl mb-2">
            {file.mime.startsWith('image/') ? '🖼️' : '📄'}
          </div>
          <p className="text-sm truncate">{file.name}</p>
        </a>
      ))}
    </div>
  )
}

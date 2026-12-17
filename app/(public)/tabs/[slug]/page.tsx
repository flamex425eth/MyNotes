import { prisma } from '@/lib/prisma'
import { notFound } from 'next/navigation'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import type { Metadata } from 'next'
import 'katex/dist/katex.min.css'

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
        <div className="markdown-body max-w-none">
          <ReactMarkdown
            remarkPlugins={[remarkGfm, remarkMath]}
            rehypePlugins={[rehypeKatex]}
          >
            {typeof config.content === 'string' ? config.content : ''}
          </ReactMarkdown>
        </div>
      )}

      {tab.type === 'notes_list' && (
        <NotesList
          categorySlug={typeof config.categorySlug === 'string' ? config.categorySlug : undefined}
          tagSlug={typeof config.tagSlug === 'string' ? config.tagSlug : undefined}
        />
      )}

      {tab.type === 'files_gallery' && (
        <FilesGallery
          tagSlug={typeof config.tagSlug === 'string' ? config.tagSlug : undefined}
        />
      )}
    </div>
  )
}

// Список опубликованных заметок с фильтром по категории и/или тегу
async function NotesList({
  categorySlug,
  tagSlug,
}: {
  categorySlug?: string
  tagSlug?: string
}) {
  const where: Record<string, unknown> = { status: 'published' }

  if (categorySlug) {
    where.category = { slug: categorySlug }
  }

  if (tagSlug) {
    where.tags = { some: { tag: { slug: tagSlug } } }
  }

  const notes = await prisma.note.findMany({
    where,
    orderBy: { updatedAt: 'desc' },
    include: { category: true, tags: { include: { tag: true } } },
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
              <p className="text-sm text-[var(--muted-foreground)] mb-2">{note.excerpt}</p>
            )}
            <div className="flex items-center gap-3 text-xs text-[var(--muted-foreground)]">
              <time>{new Date(note.updatedAt).toLocaleDateString('ru-RU')}</time>
              {note.category && (
                <span className="px-2 py-0.5 rounded bg-[var(--muted)]">{note.category.name}</span>
              )}
              {note.tags.map(({ tag }) => (
                <span key={tag.id}>#{tag.name}</span>
              ))}
            </div>
          </a>
        </article>
      ))}
    </div>
  )
}

// Галерея публичных файлов; при наличии tagSlug — файлы из заметок с этим тегом
async function FilesGallery({ tagSlug }: { tagSlug?: string }) {
  let where: Record<string, unknown> = { isPublic: true }

  if (tagSlug) {
    const links = await prisma.noteFile.findMany({
      where: {
        note: {
          status: 'published',
          tags: { some: { tag: { slug: tagSlug } } },
        },
      },
      select: { fileId: true },
    })

    const fileIds = Array.from(new Set(links.map((link) => link.fileId)))

    if (fileIds.length === 0) {
      return <p className="text-[var(--muted-foreground)]">Нет файлов по этому фильтру.</p>
    }

    where = { isPublic: true, id: { in: fileIds } }
  }

  const files = await prisma.file.findMany({
    where,
    orderBy: { createdAt: 'desc' },
  })

  if (files.length === 0) {
    return <p className="text-[var(--muted-foreground)]">Нет файлов.</p>
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
      {files.map((file) => {
        const isImage = file.mime.startsWith('image/')

        return (
          <a
            key={file.id}
            href={file.path}
            target="_blank"
            rel="noopener noreferrer"
            {...(!isImage ? { download: file.name } : {})}
            className="block p-4 rounded-lg border border-[var(--border)] hover:border-[var(--foreground)] transition-colors text-center"
          >
            {isImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={file.path}
                alt={file.name}
                className="w-full h-28 object-cover rounded-md mb-2"
              />
            ) : (
              <div className="text-3xl mb-2">📄</div>
            )}
            <p className="text-sm truncate" title={file.name}>
              {file.name}
            </p>
            {!isImage && (
              <span className="text-xs text-[var(--muted-foreground)]">Скачать</span>
            )}
          </a>
        )
      })}
    </div>
  )
}

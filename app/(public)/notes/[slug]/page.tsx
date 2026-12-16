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
  const note = await prisma.note.findUnique({ where: { slug } })
  if (!note) return { title: 'Не найдено' }
  return {
    title: note.title,
    description: note.excerpt || undefined,
  }
}

export default async function NotePage({ params }: Props) {
  const { slug } = await params
  const note = await prisma.note.findUnique({
    where: { slug, status: 'published' },
    include: {
      category: true,
      tags: { include: { tag: true } },
      files: { include: { file: true } },
    },
  })

  if (!note) notFound()

  return (
    <article className="container-custom py-12 max-w-3xl">
      <header className="mb-8">
        <h1 className="text-3xl font-bold mb-3">{note.title}</h1>
        <div className="flex items-center gap-3 text-sm text-[var(--muted-foreground)]">
          <time>{new Date(note.createdAt).toLocaleDateString('ru-RU')}</time>
          {note.category && (
            <span className="px-2 py-0.5 rounded bg-[var(--muted)] text-xs">
              {note.category.name}
            </span>
          )}
        </div>
        {note.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-3">
            {note.tags.map(({ tag }) => (
              <span key={tag.id} className="text-xs px-2 py-1 rounded bg-[var(--muted)]">
                #{tag.name}
              </span>
            ))}
          </div>
        )}
      </header>

      <div className="prose prose-neutral dark:prose-invert max-w-none">
        <ReactMarkdown
          remarkPlugins={[remarkGfm, remarkMath]}
          rehypePlugins={[rehypeKatex]}
        >
          {note.contentMd}
        </ReactMarkdown>
      </div>

      {note.files.length > 0 && (
        <section className="mt-12 pt-8 border-t border-[var(--border)]">
          <h2 className="text-lg font-semibold mb-4">Прикреплённые файлы</h2>
          <ul className="space-y-2">
            {note.files.map(({ file }) => (
              <li key={file.id}>
                <a
                  href={file.path}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm hover:underline flex items-center gap-2"
                >
                  📎 {file.name}
                  <span className="text-[var(--muted-foreground)]">
                    ({(file.size / 1024).toFixed(1)} KB)
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  )
}

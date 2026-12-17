import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import NoteForm from '@/components/admin/NoteForm'

export const dynamic = 'force-dynamic'

export default async function EditNotePage({ params }: { params: { id: string } }) {
  const note = await prisma.note.findUnique({
    where: { id: params.id },
    include: {
      category: true,
      tags: { include: { tag: true } },
      files: { include: { file: true } },
    },
  })

  if (!note) {
    notFound()
  }

  return (
    <main className="ml-64 p-8">
      <h2 className="text-2xl font-bold mb-6">Редактировать заметку</h2>
      <NoteForm
        mode="edit"
        initialData={{
          id: note.id,
          title: note.title,
          contentMd: note.contentMd,
          excerpt: note.excerpt,
          status: note.status,
          categoryId: note.categoryId,
          // tags: [{ tag: { name } }] → строковые имена, files: [{ fileId }] → id файлов
          tags: note.tags.map((noteTag) => noteTag.tag.name),
          fileIds: note.files.map((noteFile) => noteFile.fileId),
        }}
      />
    </main>
  )
}
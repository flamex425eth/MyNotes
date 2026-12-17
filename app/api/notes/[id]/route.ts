import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { NoteStatus, Prisma } from '@prisma/client'
import { z } from 'zod'

// Транслитерация кириллицы в латиницу
function transliterate(text: string): string {
  const map: Record<string, string> = {
    'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd',
    'е': 'e', 'ё': 'yo', 'ж': 'zh', 'з': 'z', 'и': 'i',
    'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n',
    'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't',
    'у': 'u', 'ф': 'f', 'х': 'h', 'ц': 'ts', 'ч': 'ch',
    'ш': 'sh', 'щ': 'sch', 'ъ': '', 'ы': 'y', 'ь': '',
    'э': 'e', 'ю': 'yu', 'я': 'ya',
    'А': 'A', 'Б': 'B', 'В': 'V', 'Г': 'G', 'Д': 'D',
    'Е': 'E', 'Ё': 'Yo', 'Ж': 'Zh', 'З': 'Z', 'И': 'I',
    'Й': 'Y', 'К': 'K', 'Л': 'L', 'М': 'M', 'Н': 'N',
    'О': 'O', 'П': 'P', 'Р': 'R', 'С': 'S', 'Т': 'T',
    'У': 'U', 'Ф': 'F', 'Х': 'H', 'Ц': 'Ts', 'Ч': 'Ch',
    'Ш': 'Sh', 'Щ': 'Sch', 'Ъ': '', 'Ы': 'Y', 'Ь': '',
    'Э': 'E', 'Ю': 'Yu', 'Я': 'Ya',
    ' ': '-', '_': '-', '.': '-', '/': '-',
  }

  return text
    .split('')
    .map((char) => map[char] || char)
    .join('')
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

// Генерация уникального slug (исключая текущую заметку)
async function generateUniqueSlug(title: string, excludeId?: string): Promise<string> {
  let baseSlug = transliterate(title)

  if (!baseSlug) {
    baseSlug = 'note-' + Date.now().toString(36)
  }

  let slug = baseSlug
  let counter = 1

  while (
    await prisma.note.findFirst({
      where: {
        slug,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    })
  ) {
    slug = `${baseSlug}-${counter}`
    counter++
  }

  return slug
}

// Схема валидации для обновления заметки
const updateNoteSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  contentMd: z.string().optional(),
  excerpt: z.string().max(500).optional(),
  status: z.nativeEnum(NoteStatus).optional(),
  categoryId: z.string().optional().nullable(),
  tags: z.array(z.string()).optional(),
  fileIds: z.array(z.string()).optional(),
})

const noteInclude = {
  tags: { include: { tag: true } },
  category: true,
  files: { include: { file: true } },
} satisfies Prisma.NoteInclude

type RouteContext = { params: { id: string } }

// GET /api/notes/[id] — одна заметка со связями
export async function GET(_request: NextRequest, { params }: RouteContext) {
  try {
    const note = await prisma.note.findUnique({
      where: { id: params.id },
      include: noteInclude,
    })

    if (!note) {
      return NextResponse.json({ error: 'Note not found' }, { status: 404 })
    }

    return NextResponse.json(note)
  } catch (error) {
    console.error('GET /api/notes/[id] error:', error)
    return NextResponse.json({ error: 'Failed to fetch note' }, { status: 500 })
  }
}

// PUT /api/notes/[id] — частичное обновление заметки + переподключение тегов
export async function PUT(request: NextRequest, { params }: RouteContext) {
  try {
    const body = await request.json()
    const data = updateNoteSchema.parse(body)

    const existing = await prisma.note.findUnique({
      where: { id: params.id },
      select: { id: true, title: true },
    })

    if (!existing) {
      return NextResponse.json({ error: 'Note not found' }, { status: 404 })
    }

    const updateData: Prisma.NoteUpdateInput = {}

    if (data.title !== undefined) {
      updateData.title = data.title
      // Пересчёт slug только если title изменился
      if (data.title !== existing.title) {
        updateData.slug = await generateUniqueSlug(data.title, existing.id)
      }
    }

    if (data.contentMd !== undefined) updateData.contentMd = data.contentMd
    if (data.excerpt !== undefined) updateData.excerpt = data.excerpt
    if (data.status !== undefined) updateData.status = data.status

    if (data.categoryId !== undefined) {
      updateData.category =
        data.categoryId === null
          ? { disconnect: true }
          : { connect: { id: data.categoryId } }
    }

    // Обновление тегов: удалить старые связи, создать/upsert новых
    if (data.tags !== undefined) {
      updateData.tags = { deleteMany: {} }
    }

    const updated = await prisma.note.update({
      where: { id: existing.id },
      data: updateData,
    })

    if (data.tags !== undefined) {
      const uniqueTagNames = Array.from(new Set(data.tags.map((t) => t.trim()).filter(Boolean)))

      const connections = await Promise.all(
        uniqueTagNames.map(async (tagName) => {
          const tagSlug = transliterate(tagName) || tagName.toLowerCase().replace(/\s+/g, '-')

          const tag = await prisma.tag.upsert({
            where: { slug: tagSlug },
            update: { name: tagName },
            create: { name: tagName, slug: tagSlug },
          })

          return { noteId: updated.id, tagId: tag.id }
        })
      )

      if (connections.length > 0) {
        await prisma.noteTag.createMany({
          data: connections,
          skipDuplicates: true,
        })
      }
    }

    // Обновление файлов: удалить старые связи NoteFile, создать новых (без дублей)
    if (data.fileIds !== undefined) {
      await prisma.noteFile.deleteMany({ where: { noteId: updated.id } })

      const uniqueFileIds = Array.from(new Set(data.fileIds))
      const existingFiles = await prisma.file.findMany({
        where: { id: { in: uniqueFileIds } },
        select: { id: true },
      })

      if (existingFiles.length > 0) {
        await prisma.noteFile.createMany({
          data: existingFiles.map((f) => ({ noteId: updated.id, fileId: f.id })),
          skipDuplicates: true,
        })
      }
    }

    const note = await prisma.note.findUnique({
      where: { id: updated.id },
      include: noteInclude,
    })

    return NextResponse.json(note)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.errors },
        { status: 400 }
      )
    }

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2025'
    ) {
      return NextResponse.json({ error: 'Note not found' }, { status: 404 })
    }

    console.error('PUT /api/notes/[id] error:', error)
    return NextResponse.json({ error: 'Failed to update note' }, { status: 500 })
  }
}

// DELETE /api/notes/[id] — удаление заметки (NoteTag/NoteFile каскадно по схеме)
export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  try {
    // На случай, если каскад не настроен — чистим связи вручную
    await prisma.$transaction([
      prisma.noteTag.deleteMany({ where: { noteId: params.id } }),
      prisma.noteFile.deleteMany({ where: { noteId: params.id } }),
      prisma.note.delete({ where: { id: params.id } }),
    ])

    return NextResponse.json({ success: true })
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2025'
    ) {
      return NextResponse.json({ error: 'Note not found' }, { status: 404 })
    }

    console.error('DELETE /api/notes/[id] error:', error)
    return NextResponse.json({ error: 'Failed to delete note' }, { status: 500 })
  }
}

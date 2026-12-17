import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { NoteStatus } from '@prisma/client'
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

// Генерация уникального slug
async function generateUniqueSlug(title: string): Promise<string> {
  let baseSlug = transliterate(title)

  if (!baseSlug) {
    baseSlug = 'note-' + Date.now().toString(36)
  }

  let slug = baseSlug
  let counter = 1

  while (await prisma.note.findUnique({ where: { slug } })) {
    slug = `${baseSlug}-${counter}`
    counter++
  }

  return slug
}

// Схема валидации для создания заметки
const createNoteSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  contentMd: z.string().optional().default(''),
  excerpt: z.string().max(500).optional().default(''),
  status: z.nativeEnum(NoteStatus).optional(),
  categoryId: z.string().optional().nullable(),
  tags: z.array(z.string()).optional().default([]),
  fileIds: z.array(z.string()).optional().default([]),
})

// GET: список заметок с пагинацией и фильтрами
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)

    const page = Math.max(1, parseInt(searchParams.get('page') || '1'))
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20')))
    const tag = searchParams.get('tag')
    const category = searchParams.get('category')
    const categoryId = searchParams.get('categoryId')
    const status = searchParams.get('status')

    const skip = (page - 1) * limit

    const where: Record<string, unknown> = {}

    // Фильтрация по статусу (enum NoteStatus: draft | published | private)
    if (status && Object.values(NoteStatus).includes(status as NoteStatus)) {
      where.status = status as NoteStatus
    }

    if (category) {
      where.category = { slug: category }
    }

    if (categoryId) {
      where.categoryId = categoryId
    }

    if (tag) {
      where.tags = {
        some: {
          tag: { slug: tag },
        },
      }
    }

    const [items, total] = await Promise.all([
      prisma.note.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          category: true,
          tags: {
            include: { tag: true },
          },
        },
      }),
      prisma.note.count({ where }),
    ])

    return NextResponse.json({
      items,
      total,
      page,
      limit,
    })
  } catch (error) {
    console.error('GET /api/notes error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch notes' },
      { status: 500 }
    )
  }
}

// POST: создание заметки
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const data = createNoteSchema.parse(body)

    // Генерация уникального slug
    const slug = await generateUniqueSlug(data.title)

    // Создание заметки
    const note = await prisma.note.create({
      data: {
        title: data.title,
        slug,
        contentMd: data.contentMd,
        excerpt: data.excerpt,
        status: data.status ?? NoteStatus.draft,
        categoryId: data.categoryId || null,
      },
    })

    // Создание связей с тегами
    if (data.tags && data.tags.length > 0) {
      const tagConnections = await Promise.all(
        data.tags.map(async (tagName) => {
          // Транслитерация для slug тега
          const tagSlug = transliterate(tagName) || tagName.toLowerCase().replace(/\s+/g, '-')

          // Поиск или создание тега
          let tag = await prisma.tag.findUnique({ where: { slug: tagSlug } })

          if (!tag) {
            tag = await prisma.tag.create({
              data: {
                name: tagName,
                slug: tagSlug,
              },
            })
          }

          return { noteId: note.id, tagId: tag.id }
        })
      )

      // Создание связей NoteTag
      if (tagConnections.length > 0) {
        await prisma.noteTag.createMany({
          data: tagConnections,
        })
      }
    }

    // Создание связей с файлами (NoteFile), без дублей и только для существующих файлов
    if (data.fileIds && data.fileIds.length > 0) {
      const uniqueFileIds = Array.from(new Set(data.fileIds))
      const existingFiles = await prisma.file.findMany({
        where: { id: { in: uniqueFileIds } },
        select: { id: true },
      })

      if (existingFiles.length > 0) {
        await prisma.noteFile.createMany({
          data: existingFiles.map((f) => ({ noteId: note.id, fileId: f.id })),
          skipDuplicates: true,
        })
      }
    }

    // Получение полной заметки с связями
    const fullNote = await prisma.note.findUnique({
      where: { id: note.id },
      include: {
        category: true,
        tags: {
          include: { tag: true },
        },
        files: {
          include: { file: true },
        },
      },
    })

    return NextResponse.json(fullNote, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.errors },
        { status: 400 }
      )
    }

    console.error('POST /api/notes error:', error)
    return NextResponse.json(
      { error: 'Failed to create note' },
      { status: 500 }
    )
  }
}

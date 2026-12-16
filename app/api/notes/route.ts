import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const createNoteSchema = z.object({
  title: z.string().min(1).max(200),
  slug: z.string().min(1).max(200).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  contentMd: z.string().optional(),
  excerpt: z.string().max(500).optional(),
  status: z.enum(['draft', 'published', 'private']).optional(),
  categoryId: z.string().optional().nullable(),
  tags: z.array(z.string()).optional(),
})

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const status = searchParams.get('status')
  const category = searchParams.get('category')
  const limit = parseInt(searchParams.get('limit') || '50')

  const where: Record<string, unknown> = {}

  if (status) where.status = status
  if (category) where.category = { slug: category }

  const notes = await prisma.note.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: limit,
    include: {
      category: true,
      tags: { include: { tag: true } },
    },
  })

  return NextResponse.json(notes)
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const data = createNoteSchema.parse(body)

    const note = await prisma.note.create({
      data: {
        title: data.title,
        slug: data.slug,
        contentMd: data.contentMd || '',
        excerpt: data.excerpt || '',
        status: data.status || 'draft',
        categoryId: data.categoryId || null,
      },
      include: {
        category: true,
        tags: { include: { tag: true } },
      },
    })

    if (data.tags && data.tags.length > 0) {
      for (const tagName of data.tags) {
        const slug = tagName.toLowerCase().replace(/\s+/g, '-').replace(/[^a-zа-я0-9-]/g, '')
        let tag = await prisma.tag.findUnique({ where: { slug } })
        if (!tag) {
          tag = await prisma.tag.create({
            data: { name: tagName, slug },
          })
        }
        await prisma.noteTag.create({
          data: { noteId: note.id, tagId: tag.id },
        })
      }
    }

    return NextResponse.json(note, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ errors: error.errors }, { status: 400 })
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, ...data } = body

    if (!id) {
      return NextResponse.json({ error: 'ID is required' }, { status: 400 })
    }

    const note = await prisma.note.update({
      where: { id },
      data: {
        title: data.title,
        slug: data.slug,
        contentMd: data.contentMd,
        excerpt: data.excerpt,
        status: data.status,
        categoryId: data.categoryId,
      },
      include: {
        category: true,
        tags: { include: { tag: true } },
      },
    })

    return NextResponse.json(note)
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')

  if (!id) {
    return NextResponse.json({ error: 'ID is required' }, { status: 400 })
  }

  await prisma.note.delete({ where: { id } })

  return NextResponse.json({ success: true })
}

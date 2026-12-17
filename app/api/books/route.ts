import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const bookSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  author: z.string().max(200).optional().nullable(),
  description: z.string().max(2000).optional().nullable(),
  categoryId: z.string().optional().nullable(),
  tags: z.array(z.string().max(50)).optional().default([]),
})

// GET: список книг
export async function GET() {
  try {
    const books = await prisma.book.findMany({
      orderBy: { createdAt: 'desc' },
      include: { category: true },
    })

    return NextResponse.json(books)
  } catch (error) {
    console.error('GET /api/books error:', error)
    return NextResponse.json({ error: 'Failed to fetch books' }, { status: 500 })
  }
}

// POST: создание книги
export async function POST(request: NextRequest) {
  try {
    const data = bookSchema.parse(await request.json())

    if (data.categoryId) {
      const category = await prisma.category.findUnique({ where: { id: data.categoryId } })
      if (!category) {
        return NextResponse.json({ error: 'Category not found' }, { status: 400 })
      }
    }

    const book = await prisma.book.create({
      data: {
        title: data.title,
        author: data.author ?? null,
        description: data.description ?? null,
        categoryId: data.categoryId ?? null,
        tags: data.tags,
      },
      include: { category: true },
    })

    return NextResponse.json(book, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.errors },
        { status: 400 }
      )
    }

    console.error('POST /api/books error:', error)
    return NextResponse.json({ error: 'Failed to create book' }, { status: 500 })
  }
}
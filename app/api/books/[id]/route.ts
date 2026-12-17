import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

type RouteContext = { params: { id: string } }

const updateBookSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  author: z.string().max(200).optional().nullable(),
  description: z.string().max(2000).optional().nullable(),
  categoryId: z.string().optional().nullable(),
  tags: z.array(z.string().max(50)).optional(),
})

// GET /api/books/[id]
export async function GET(_request: NextRequest, { params }: RouteContext) {
  try {
    const book = await prisma.book.findUnique({
      where: { id: params.id },
      include: { category: true },
    })

    if (!book) {
      return NextResponse.json({ error: 'Book not found' }, { status: 404 })
    }

    return NextResponse.json(book)
  } catch (error) {
    console.error('GET /api/books/[id] error:', error)
    return NextResponse.json({ error: 'Failed to fetch book' }, { status: 500 })
  }
}

// PUT /api/books/[id]
export async function PUT(request: NextRequest, { params }: RouteContext) {
  try {
    const data = updateBookSchema.parse(await request.json())

    const existing = await prisma.book.findUnique({ where: { id: params.id } })
    if (!existing) {
      return NextResponse.json({ error: 'Book not found' }, { status: 404 })
    }

    if (data.categoryId) {
      const category = await prisma.category.findUnique({ where: { id: data.categoryId } })
      if (!category) {
        return NextResponse.json({ error: 'Category not found' }, { status: 400 })
      }
    }

    const book = await prisma.book.update({
      where: { id: params.id },
      data: {
        title: data.title,
        author: data.author,
        description: data.description,
        categoryId: data.categoryId,
        tags: data.tags,
      },
      include: { category: true },
    })

    return NextResponse.json(book)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.errors },
        { status: 400 }
      )
    }

    console.error('PUT /api/books/[id] error:', error)
    return NextResponse.json({ error: 'Failed to update book' }, { status: 500 })
  }
}

// DELETE /api/books/[id]
export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  try {
    await prisma.book.delete({ where: { id: params.id } })

    return NextResponse.json({ success: true })
  } catch (error) {
    if (
      error instanceof Object &&
      'code' in error &&
      (error as { code: string }).code === 'P2025'
    ) {
      return NextResponse.json({ error: 'Book not found' }, { status: 404 })
    }

    console.error('DELETE /api/books/[id] error:', error)
    return NextResponse.json({ error: 'Failed to delete book' }, { status: 500 })
  }
}
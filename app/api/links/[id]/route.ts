import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

type RouteContext = { params: { id: string } }

const updateLinkSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  url: z.string().min(1).max(2000).optional(),
  description: z.string().max(2000).optional().nullable(),
  categoryId: z.string().optional().nullable(),
  tags: z.array(z.string().max(50)).optional(),
})

// GET /api/links/[id]
export async function GET(_request: NextRequest, { params }: RouteContext) {
  try {
    const link = await prisma.link.findUnique({
      where: { id: params.id },
      include: { category: true },
    })

    if (!link) {
      return NextResponse.json({ error: 'Link not found' }, { status: 404 })
    }

    return NextResponse.json(link)
  } catch (error) {
    console.error('GET /api/links/[id] error:', error)
    return NextResponse.json({ error: 'Failed to fetch link' }, { status: 500 })
  }
}

// PUT /api/links/[id]
export async function PUT(request: NextRequest, { params }: RouteContext) {
  try {
    const data = updateLinkSchema.parse(await request.json())

    const existing = await prisma.link.findUnique({ where: { id: params.id } })
    if (!existing) {
      return NextResponse.json({ error: 'Link not found' }, { status: 404 })
    }

    if (data.categoryId) {
      const category = await prisma.category.findUnique({ where: { id: data.categoryId } })
      if (!category) {
        return NextResponse.json({ error: 'Category not found' }, { status: 400 })
      }
    }

    const link = await prisma.link.update({
      where: { id: params.id },
      data: {
        title: data.title,
        url: data.url,
        description: data.description,
        categoryId: data.categoryId,
        tags: data.tags,
      },
      include: { category: true },
    })

    return NextResponse.json(link)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.errors },
        { status: 400 }
      )
    }

    console.error('PUT /api/links/[id] error:', error)
    return NextResponse.json({ error: 'Failed to update link' }, { status: 500 })
  }
}

// DELETE /api/links/[id]
export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  try {
    await prisma.link.delete({ where: { id: params.id } })

    return NextResponse.json({ success: true })
  } catch (error) {
    if (
      error instanceof Object &&
      'code' in error &&
      (error as { code: string }).code === 'P2025'
    ) {
      return NextResponse.json({ error: 'Link not found' }, { status: 404 })
    }

    console.error('DELETE /api/links/[id] error:', error)
    return NextResponse.json({ error: 'Failed to delete link' }, { status: 500 })
  }
}
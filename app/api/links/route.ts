import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const linkSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  url: z.string().min(1, 'URL is required').max(2000),
  description: z.string().max(2000).optional().nullable(),
  categoryId: z.string().optional().nullable(),
  tags: z.array(z.string().max(50)).optional().default([]),
})

// GET: список ссылок
export async function GET() {
  try {
    const links = await prisma.link.findMany({
      orderBy: { createdAt: 'desc' },
      include: { category: true },
    })

    return NextResponse.json(links)
  } catch (error) {
    console.error('GET /api/links error:', error)
    return NextResponse.json({ error: 'Failed to fetch links' }, { status: 500 })
  }
}

// POST: создание ссылки
export async function POST(request: NextRequest) {
  try {
    const data = linkSchema.parse(await request.json())

    if (data.categoryId) {
      const category = await prisma.category.findUnique({ where: { id: data.categoryId } })
      if (!category) {
        return NextResponse.json({ error: 'Category not found' }, { status: 400 })
      }
    }

    const link = await prisma.link.create({
      data: {
        title: data.title,
        url: data.url,
        description: data.description ?? null,
        categoryId: data.categoryId ?? null,
        tags: data.tags,
      },
      include: { category: true },
    })

    return NextResponse.json(link, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.errors },
        { status: 400 }
      )
    }

    console.error('POST /api/links error:', error)
    return NextResponse.json({ error: 'Failed to create link' }, { status: 500 })
  }
}
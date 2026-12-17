import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { Prisma } from '@prisma/client'
import { z } from 'zod'
import { transliterate } from '@/lib/transliterate'

type RouteContext = { params: { id: string } }

// Генерация уникального slug (исключая текущую категорию)
async function generateUniqueSlug(name: string, excludeId?: string): Promise<string> {
  let baseSlug = transliterate(name)

  if (!baseSlug) {
    baseSlug = 'category-' + Date.now().toString(36)
  }

  let slug = baseSlug
  let counter = 1

  while (
    await prisma.category.findFirst({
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

// Схема валидации для обновления категории
const updateCategorySchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
})

// PUT /api/categories/[id] — переименовать категорию, пересчитать slug
export async function PUT(request: NextRequest, { params }: RouteContext) {
  try {
    const body = await request.json()
    const data = updateCategorySchema.parse(body)

    const existing = await prisma.category.findUnique({ where: { id: params.id } })

    if (!existing) {
      return NextResponse.json({ error: 'Category not found' }, { status: 404 })
    }

    const slug = await generateUniqueSlug(data.name, existing.id)

    const updated = await prisma.category.update({
      where: { id: params.id },
      data: { name: data.name, slug },
    })

    return NextResponse.json(updated)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.errors },
        { status: 400 }
      )
    }

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      return NextResponse.json({ error: 'Category slug already exists' }, { status: 409 })
    }

    console.error('PUT /api/categories/[id] error:', error)
    return NextResponse.json({ error: 'Failed to update category' }, { status: 500 })
  }
}

// DELETE /api/categories/[id] — удалить категорию, отвязав заметки (categoryId = null)
export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  try {
    const existing = await prisma.category.findUnique({ where: { id: params.id } })

    if (!existing) {
      return NextResponse.json({ error: 'Category not found' }, { status: 404 })
    }

    // Безопасный вариант: сначала отвязываем заметки, потом удаляем категорию
    await prisma.$transaction([
      prisma.note.updateMany({
        where: { categoryId: params.id },
        data: { categoryId: null },
      }),
      prisma.category.delete({ where: { id: params.id } }),
    ])

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('DELETE /api/categories/[id] error:', error)
    return NextResponse.json({ error: 'Failed to delete category' }, { status: 500 })
  }
}
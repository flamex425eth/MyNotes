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

// Проверка: не создаёт ли parentId цикл в дереве (родитель не может быть потомком)
async function hasCycle(categoryId: string, parentId: string | null): Promise<boolean> {
  if (!parentId) return false

  let current: string | null = parentId
  const visited = new Set<string>()

  while (current) {
    if (current === categoryId) return true
    if (visited.has(current)) return true
    visited.add(current)

    const parent: { parentId: string | null } | null = await prisma.category.findUnique({
      where: { id: current },
      select: { parentId: true },
    })
    current = parent?.parentId ?? null
  }

  return false
}

const updateCategorySchema = z.object({
  name: z.string().min(1, 'Name is required').max(100).optional(),
  parentId: z.string().optional().nullable(),
})

// PUT /api/categories/[id] — переименовать и/или перенести в другую родительскую категорию
export async function PUT(request: NextRequest, { params }: RouteContext) {
  try {
    const body = await request.json()
    const data = updateCategorySchema.parse(body)

    const existing = await prisma.category.findUnique({ where: { id: params.id } })

    if (!existing) {
      return NextResponse.json({ error: 'Category not found' }, { status: 404 })
    }

    const updateData: Prisma.CategoryUpdateInput = {}

    if (data.name !== undefined) {
      updateData.name = data.name
      updateData.slug = await generateUniqueSlug(data.name, existing.id)
    }

    if (data.parentId !== undefined) {
      const parentId = data.parentId || null

      if (parentId) {
        const parent = await prisma.category.findUnique({ where: { id: parentId } })
        if (!parent) {
          return NextResponse.json({ error: 'Parent category not found' }, { status: 400 })
        }

        if (await hasCycle(existing.id, parentId)) {
          return NextResponse.json(
            { error: 'Category cannot be moved inside its own subtree' },
            { status: 400 }
          )
        }
      }

      updateData.parent = parentId ? { connect: { id: parentId } } : { disconnect: true }
    }

    const updated = await prisma.category.update({
      where: { id: params.id },
      data: updateData,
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

// DELETE /api/categories/[id] — отвязать заметки/файлы/книги/ссылки и удалить категорию
export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  try {
    const existing = await prisma.category.findUnique({ where: { id: params.id } })

    if (!existing) {
      return NextResponse.json({ error: 'Category not found' }, { status: 404 })
    }

    await prisma.$transaction([
      prisma.note.updateMany({
        where: { categoryId: params.id },
        data: { categoryId: null },
      }),
      prisma.file.updateMany({
        where: { categoryId: params.id },
        data: { categoryId: null },
      }),
      prisma.book.updateMany({
        where: { categoryId: params.id },
        data: { categoryId: null },
      }),
      prisma.link.updateMany({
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
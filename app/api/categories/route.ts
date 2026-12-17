import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { Prisma } from '@prisma/client'
import { z } from 'zod'
import { transliterate } from '@/lib/transliterate'

// Генерация уникального slug для категории
async function generateUniqueSlug(name: string): Promise<string> {
  let baseSlug = transliterate(name)

  if (!baseSlug) {
    baseSlug = 'category-' + Date.now().toString(36)
  }

  let slug = baseSlug
  let counter = 1

  while (await prisma.category.findUnique({ where: { slug } })) {
    slug = `${baseSlug}-${counter}`
    counter++
  }

  return slug
}

// Схема валидации для создания категории
const createCategorySchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
})

// GET: список категорий
export async function GET(_request: NextRequest) {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { name: 'asc' },
    })

    return NextResponse.json(categories)
  } catch (error) {
    console.error('GET /api/categories error:', error)
    return NextResponse.json({ error: 'Failed to fetch categories' }, { status: 500 })
  }
}

// POST: создание категории с уникальным slug
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const data = createCategorySchema.parse(body)

    const slug = await generateUniqueSlug(data.name)

    const category = await prisma.category.create({
      data: { name: data.name, slug },
    })

    return NextResponse.json(category, { status: 201 })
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

    console.error('POST /api/categories error:', error)
    return NextResponse.json({ error: 'Failed to create category' }, { status: 500 })
  }
}
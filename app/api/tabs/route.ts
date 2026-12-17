import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { TabType, Prisma } from '@prisma/client'
import { z } from 'zod'
import { tabSlugSchema, validateTabConfig } from '@/lib/tab-config'

const createTabSchema = z.object({
  title: z.string().min(1).max(200),
  slug: tabSlugSchema,
  type: z.nativeEnum(TabType),
  order: z.number().int().default(0),
  config: z.record(z.unknown()).optional(),
})

// GET: список вкладок, отсортированных по order
export async function GET() {
  try {
    const tabs = await prisma.tab.findMany({
      orderBy: { order: 'asc' },
    })

    return NextResponse.json(tabs)
  } catch (error) {
    console.error('GET /api/tabs error:', error)
    return NextResponse.json({ error: 'Failed to fetch tabs' }, { status: 500 })
  }
}

// POST: создание вкладки (config валидируется по типу)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const data = createTabSchema.parse(body)

    const config = validateTabConfig(data.type, data.config ?? {})

    const tab = await prisma.tab.create({
      data: {
        title: data.title,
        slug: data.slug,
        type: data.type,
        order: data.order,
        config: config as Prisma.InputJsonValue,
      },
    })

    return NextResponse.json(tab, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ errors: error.errors }, { status: 400 })
    }

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      return NextResponse.json({ error: 'Tab slug already exists' }, { status: 409 })
    }

    console.error('POST /api/tabs error:', error)
    return NextResponse.json({ error: 'Failed to create tab' }, { status: 500 })
  }
}

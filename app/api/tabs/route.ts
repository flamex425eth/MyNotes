import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { TabType, Prisma } from '@prisma/client'
import { z } from 'zod'

const createTabSchema = z.object({
  title: z.string().min(1).max(200),
  slug: z.string().min(1).max(200).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  type: z.nativeEnum(TabType),
  config: z.record(z.unknown()).optional(),
})

export async function GET() {
  const tabs = await prisma.tab.findMany({
    orderBy: { title: 'asc' },
  })

  return NextResponse.json(tabs)
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const data = createTabSchema.parse(body)

    const tab = await prisma.tab.create({
      data: {
        title: data.title,
        slug: data.slug,
        type: data.type,
        config: (data.config ?? {}) as Prisma.InputJsonValue,
      },
    })

    return NextResponse.json(tab, { status: 201 })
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

    const tab = await prisma.tab.update({
      where: { id },
      data: {
        title: data.title,
        slug: data.slug,
        type: data.type,
        config: data.config ? (data.config as Prisma.InputJsonValue) : undefined,
      },
    })

    return NextResponse.json(tab)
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

  await prisma.tab.delete({ where: { id } })

  return NextResponse.json({ success: true })
}

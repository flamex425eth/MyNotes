import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { TabType, Prisma } from '@prisma/client'
import { z } from 'zod'
import { tabSlugSchema, validateTabConfig } from '@/lib/tab-config'

type RouteContext = { params: { id: string } }

const updateTabSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  slug: tabSlugSchema.optional(),
  type: z.nativeEnum(TabType).optional(),
  order: z.number().int().optional(),
  config: z.record(z.unknown()).optional(),
})

// GET /api/tabs/[id] — вкладка по id
export async function GET(_request: NextRequest, { params }: RouteContext) {
  try {
    const tab = await prisma.tab.findUnique({ where: { id: params.id } })

    if (!tab) {
      return NextResponse.json({ error: 'Tab not found' }, { status: 404 })
    }

    return NextResponse.json(tab)
  } catch (error) {
    console.error('GET /api/tabs/[id] error:', error)
    return NextResponse.json({ error: 'Failed to fetch tab' }, { status: 500 })
  }
}

// PUT /api/tabs/[id] — частичное обновление (config валидируется по итоговому типу)
export async function PUT(request: NextRequest, { params }: RouteContext) {
  try {
    const body = await request.json()
    const data = updateTabSchema.parse(body)

    const existing = await prisma.tab.findUnique({ where: { id: params.id } })

    if (!existing) {
      return NextResponse.json({ error: 'Tab not found' }, { status: 404 })
    }

    const type = data.type ?? existing.type
    const updateData: Prisma.TabUpdateInput = {}

    if (data.title !== undefined) updateData.title = data.title
    if (data.slug !== undefined) updateData.slug = data.slug
    if (data.type !== undefined) updateData.type = data.type
    if (data.order !== undefined) updateData.order = data.order
    if (data.config !== undefined) {
      updateData.config = validateTabConfig(type, data.config) as Prisma.InputJsonValue
    }

    const tab = await prisma.tab.update({
      where: { id: params.id },
      data: updateData,
    })

    return NextResponse.json(tab)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ errors: error.errors }, { status: 400 })
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        return NextResponse.json({ error: 'Tab slug already exists' }, { status: 409 })
      }
      if (error.code === 'P2025') {
        return NextResponse.json({ error: 'Tab not found' }, { status: 404 })
      }
    }

    console.error('PUT /api/tabs/[id] error:', error)
    return NextResponse.json({ error: 'Failed to update tab' }, { status: 500 })
  }
}

// DELETE /api/tabs/[id] — удалить вкладку
export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  try {
    await prisma.tab.delete({ where: { id: params.id } })

    return NextResponse.json({ success: true })
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2025'
    ) {
      return NextResponse.json({ error: 'Tab not found' }, { status: 404 })
    }

    console.error('DELETE /api/tabs/[id] error:', error)
    return NextResponse.json({ error: 'Failed to delete tab' }, { status: 500 })
  }
}
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { Prisma } from '@prisma/client'
import { z } from 'zod'
import { unlink } from 'fs/promises'
import path from 'path'

export const runtime = 'nodejs'

type RouteContext = { params: { id: string } }

// GET /api/files/[id] — метаданные файла
export async function GET(_request: NextRequest, { params }: RouteContext) {
  try {
    const file = await prisma.file.findUnique({
      where: { id: params.id },
      include: {
        category: true,
        notes: {
          include: {
            note: { select: { id: true, title: true, slug: true } },
          },
        },
      },
    })

    if (!file) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 })
    }

    return NextResponse.json(file)
  } catch (error) {
    console.error('GET /api/files/[id] error:', error)
    return NextResponse.json({ error: 'Failed to fetch file' }, { status: 500 })
  }
}

const updateFileSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  isPublic: z.boolean().optional(),
  categoryId: z.string().optional().nullable(),
  tags: z.array(z.string().max(50)).optional(),
})

// PUT /api/files/[id] — редактирование метаданных (имя в БД, публичность, категория, теги)
export async function PUT(request: NextRequest, { params }: RouteContext) {
  try {
    const data = updateFileSchema.parse(await request.json())

    const existing = await prisma.file.findUnique({ where: { id: params.id } })
    if (!existing) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 })
    }

    if (data.categoryId) {
      const category = await prisma.category.findUnique({ where: { id: data.categoryId } })
      if (!category) {
        return NextResponse.json({ error: 'Category not found' }, { status: 400 })
      }
    }

    const updateData: Prisma.FileUpdateInput = {}
    if (data.name !== undefined) updateData.name = data.name
    if (data.isPublic !== undefined) updateData.isPublic = data.isPublic
    if (data.tags !== undefined) updateData.tags = data.tags
    if (data.categoryId !== undefined) {
      updateData.category =
        data.categoryId === null
          ? { disconnect: true }
          : { connect: { id: data.categoryId } }
    }

    const file = await prisma.file.update({
      where: { id: params.id },
      data: updateData,
      include: { category: true },
    })

    return NextResponse.json(file)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.errors },
        { status: 400 }
      )
    }

    console.error('PUT /api/files/[id] error:', error)
    return NextResponse.json({ error: 'Failed to update file' }, { status: 500 })
  }
}

// DELETE /api/files/[id] — удаление записи и физического файла
export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  try {
    const file = await prisma.file.findUnique({ where: { id: params.id } })

    if (!file) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 })
    }

    // Чистим связи NoteFile (на случай, если каскад не сработал) и запись File
    await prisma.$transaction([
      prisma.noteFile.deleteMany({ where: { fileId: file.id } }),
      prisma.file.delete({ where: { id: file.id } }),
    ])

    // Удаляем физический файл из public/uploads, если он существует
    if (file.path.startsWith('/uploads/')) {
      const diskPath = path.join(process.cwd(), 'public', file.path.replace(/^\/+/, ''))

      try {
        await unlink(diskPath)
      } catch (unlinkError) {
        const code = (unlinkError as NodeJS.ErrnoException | null)?.code
        if (code !== 'ENOENT') {
          console.warn(`Failed to delete file on disk: ${diskPath}`, unlinkError)
        }
      }
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('DELETE /api/files/[id] error:', error)
    return NextResponse.json({ error: 'Failed to delete file' }, { status: 500 })
  }
}
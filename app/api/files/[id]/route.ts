import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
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
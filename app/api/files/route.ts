import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { mkdir, unlink, writeFile } from 'fs/promises'
import path from 'path'

export const runtime = 'nodejs'

const MAX_FILE_SIZE = 20 * 1024 * 1024 // 20MB
const UPLOADS_DIR = path.join(process.cwd(), 'public', 'uploads')

// Очистка имени файла: только латиница/цифры/дефисы, ограничение длины
function sanitizeFileName(originalName: string): string {
  const ext = path.extname(originalName).toLowerCase().slice(0, 10)
  const base = path
    .basename(originalName, path.extname(originalName))
    .normalize('NFKD')
    .replace(/[^\w\s.-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80)

  return `${base || 'file'}${ext}`
}

// GET: список файлов с пагинацией и фильтром isPublic
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)

    const page = Math.max(1, parseInt(searchParams.get('page') || '1'))
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '50')))
    const isPublicParam = searchParams.get('isPublic') ?? searchParams.get('public')

    const where: Record<string, unknown> = {}
    if (isPublicParam !== null) {
      where.isPublic = isPublicParam === 'true'
    }

    const skip = (page - 1) * limit

    const [items, total] = await Promise.all([
      prisma.file.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.file.count({ where }),
    ])

    return NextResponse.json({
      items,
      total,
      page,
      limit,
    })
  } catch (error) {
    console.error('GET /api/files error:', error)
    return NextResponse.json({ error: 'Failed to fetch files' }, { status: 500 })
  }
}

// POST: загрузка файла (multipart/form-data, поле file, опционально isPublic)
export async function POST(request: NextRequest) {
  let savedPath: string | null = null

  try {
    const formData = await request.formData()
    const uploaded = formData.get('file')

    if (!uploaded || typeof uploaded === 'string') {
      return NextResponse.json({ error: 'File is required' }, { status: 400 })
    }

    const file = uploaded as File

    if (file.size === 0) {
      return NextResponse.json({ error: 'File is empty' }, { status: 400 })
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: 'File too large (max 20MB)' }, { status: 413 })
    }

    const isPublic = formData.get('isPublic') === 'true' || formData.get('isPublic') === 'on'

    // Опциональные категория и теги
    const rawCategoryId = formData.get('categoryId')
    const categoryId = typeof rawCategoryId === 'string' && rawCategoryId ? rawCategoryId : null

    if (categoryId) {
      const category = await prisma.category.findUnique({ where: { id: categoryId } })
      if (!category) {
        return NextResponse.json({ error: 'Category not found' }, { status: 400 })
      }
    }

    const tags = String(formData.get('tags') ?? '')
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean)

    // Уникальное имя: timestamp + безопасное имя
    const uniqueName = `${Date.now()}-${sanitizeFileName(file.name)}`
    const diskPath = path.join(UPLOADS_DIR, uniqueName)
    savedPath = diskPath

    await mkdir(UPLOADS_DIR, { recursive: true })
    const buffer = Buffer.from(await file.arrayBuffer())
    await writeFile(diskPath, buffer)

    const created = await prisma.file.create({
      data: {
        name: file.name,
        path: `/uploads/${uniqueName}`,
        mime: file.type || 'application/octet-stream',
        size: file.size,
        isPublic,
        categoryId,
        tags,
      },
    })

    return NextResponse.json(created, { status: 201 })
  } catch (error) {
    // Если запись в БД не удалась — чистим физический файл
    if (savedPath) {
      try {
        await unlink(savedPath)
      } catch {
        // ignore
      }
    }

    console.error('POST /api/files error:', error)
    return NextResponse.json({ error: 'Failed to upload file' }, { status: 500 })
  }
}

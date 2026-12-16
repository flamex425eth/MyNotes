import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const isPublic = searchParams.get('public')

  const where: Record<string, unknown> = {}
  if (isPublic !== null) {
    where.isPublic = isPublic === 'true'
  }

  const files = await prisma.file.findMany({
    where,
    orderBy: { createdAt: 'desc' },
  })

  return NextResponse.json(files)
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    const file = await prisma.file.create({
      data: {
        name: body.name,
        path: body.path,
        mime: body.mime,
        size: body.size,
        isPublic: body.isPublic ?? false,
      },
    })

    return NextResponse.json(file, { status: 201 })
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

  await prisma.file.delete({ where: { id } })

  return NextResponse.json({ success: true })
}

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const q = searchParams.get('q')

  if (!q || q.trim().length < 2) {
    return NextResponse.json({ error: 'Query must be at least 2 characters' }, { status: 400 })
  }

  const query = q.trim()

  const notes = await prisma.note.findMany({
    where: {
      status: 'published',
      OR: [
        { title: { contains: query } },
        { contentMd: { contains: query } },
        { excerpt: { contains: query } },
      ],
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: {
      category: true,
      tags: { include: { tag: true } },
    },
  })

  const results = notes.map((note) => ({
    id: note.id,
    title: note.title,
    slug: note.slug,
    excerpt: note.excerpt,
    createdAt: note.createdAt,
    category: note.category,
    tags: note.tags.map((nt) => nt.tag),
  }))

  return NextResponse.json({ query, results, total: results.length })
}

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'
import { getSiteSettings } from '@/lib/settings'

const updateSettingsSchema = z.object({
  site_title: z.string().max(200).optional(),
  site_description: z.string().max(500).optional(),
})

// GET: текущие настройки сайта { site_title, site_description }
export async function GET() {
  try {
    const settings = await getSiteSettings()
    return NextResponse.json(settings)
  } catch (error) {
    console.error('GET /api/settings error:', error)
    return NextResponse.json({ error: 'Failed to fetch settings' }, { status: 500 })
  }
}

// PUT: обновить/создать записи Setting через upsert
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const data = updateSettingsSchema.parse(body)

    const entries: [string, string][] = []
    if (data.site_title !== undefined) entries.push(['site_title', data.site_title])
    if (data.site_description !== undefined) {
      entries.push(['site_description', data.site_description])
    }

    if (entries.length > 0) {
      await prisma.$transaction(
        entries.map(([key, value]) =>
          prisma.setting.upsert({
            where: { key },
            update: { value },
            create: { key, value },
          })
        )
      )
    }

    const settings = await getSiteSettings()
    return NextResponse.json(settings)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.errors },
        { status: 400 }
      )
    }

    console.error('PUT /api/settings error:', error)
    return NextResponse.json({ error: 'Failed to update settings' }, { status: 500 })
  }
}
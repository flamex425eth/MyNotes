import { prisma } from '@/lib/prisma'

export const SETTING_KEYS = ['site_title', 'site_description'] as const

export type SiteSettings = {
  site_title: string
  site_description: string
}

// Чтение настроек сайта из БД; при ошибке или отсутствии ключей — пустые строки
export async function getSiteSettings(): Promise<SiteSettings> {
  try {
    const rows = await prisma.setting.findMany({
      where: { key: { in: [...SETTING_KEYS] } },
    })

    const map = new Map(rows.map((row) => [row.key, row.value]))

    return {
      site_title: map.get('site_title') ?? '',
      site_description: map.get('site_description') ?? '',
    }
  } catch {
    // База может быть недоступна (например, при сборке) — отдаём дефолты
    return { site_title: '', site_description: '' }
  }
}
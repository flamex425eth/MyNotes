'use client'

import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'

// 3D-сцена только на клиенте (WebGL не рендерится на сервере)
const MotherboardPartsScene = dynamic(() => import('./MotherboardPartsScene'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center text-sm text-slate-400">
      Загрузка 3D-сцены…
    </div>
  ),
})

type PartKey = 'cpu' | 'ram' | 'gpu' | 'motherboard' | 'storage' | 'psu' | 'cooling'

const PART_LABELS: Record<PartKey, string> = {
  cpu: 'Процессор (CPU)',
  ram: 'Оперативная память (RAM)',
  gpu: 'Видеокарта (GPU)',
  motherboard: 'Материнская плата',
  storage: 'Накопители (Storage)',
  psu: 'Блок питания (PSU)',
  cooling: 'Охлаждение (Cooling)',
}

// Клик по компоненту → /notes?category=<categoryId подкатегории equipment-<part>>
export default function Motherboard3D() {
  const router = useRouter()
  const [hovered, setHovered] = useState<PartKey | null>(null)
  const [categoryIds, setCategoryIds] = useState<Partial<Record<PartKey, string>>>({})

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const res = await fetch('/api/categories')
        if (!res.ok) return
        const data = (await res.json()) as { id: string; slug: string }[]

        const bySlug = new Map(data.map((category) => [category.slug, category.id]))
        const map: Partial<Record<PartKey, string>> = {}

        for (const part of Object.keys(PART_LABELS) as PartKey[]) {
          const id = bySlug.get(`equipment-${part}`)
          if (id) map[part] = id
        }

        if (!cancelled) setCategoryIds(map)
      } catch {
        // Без категорий клик просто ведёт на /notes
      }
    }

    load()

    return () => {
      cancelled = true
    }
  }, [])

  function handleSelect(part: PartKey) {
    const categoryId = categoryIds[part]
    router.push(categoryId ? `/notes?category=${categoryId}` : '/notes')
  }

  return (
    <div className="relative h-[360px] overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-b from-slate-50 to-white sm:h-[440px] lg:h-[520px]">
      <MotherboardPartsScene hovered={hovered} onHover={setHovered} onSelect={handleSelect} />

      {hovered && (
        <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-white/95 px-4 py-1.5 text-sm text-slate-700 shadow ring-1 ring-slate-200">
          {PART_LABELS[hovered]}
        </div>
      )}
    </div>
  )
}
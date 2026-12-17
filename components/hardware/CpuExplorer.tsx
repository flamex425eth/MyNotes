'use client'

import { useState } from 'react'
import dynamic from 'next/dynamic'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import { cpuSections } from '@/data/cpuSections'
import 'katex/dist/katex.min.css'

// 3D-сцена только на клиенте, чтобы не ломать SSR
const MotherboardScene = dynamic(() => import('./MotherboardScene'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center text-sm text-slate-400">
      Загрузка 3D-сцены…
    </div>
  ),
})

type HoverablePart = 'cpu' | null

// Раздел, который открывается при клике на CPU
const CPU_CLICK_SECTION_ID = 'signals'

export default function CpuExplorer() {
  const [selectedSectionId, setSelectedSectionId] = useState(cpuSections[0]?.id ?? '')
  const [hoveredPart, setHoveredPart] = useState<HoverablePart>(null)

  const activeSection =
    cpuSections.find((section) => section.id === selectedSectionId) ?? cpuSections[0]

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="grid lg:grid-cols-[230px_1fr]">
        {/* Панель категорий: горизонтальная прокрутка на мобильных, колонка на десктопе */}
        <nav className="border-b border-slate-200 p-3 lg:border-b-0 lg:border-r">
          <ul className="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
            {cpuSections.map((section, index) => {
              const isActive = section.id === activeSection?.id

              return (
                <li key={section.id} className="shrink-0 lg:shrink">
                  <button
                    type="button"
                    onClick={() => setSelectedSectionId(section.id)}
                    className={`w-full rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                      isActive
                        ? 'border-sky-200 bg-sky-50 font-medium text-sky-700'
                        : 'border-transparent text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span className="mr-2 text-xs text-slate-400">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    {section.title}
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>

        {/* 3D-сцена и контент раздела */}
        <div>
          <div className="relative h-[320px] border-b border-slate-200 bg-gradient-to-b from-slate-50 to-white sm:h-[420px] lg:h-[500px]">
            <MotherboardScene
              onHoverPart={setHoveredPart}
              onSelectPart={() => setSelectedSectionId(CPU_CLICK_SECTION_ID)}
            />
            {hoveredPart === 'cpu' && (
              <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-white/90 px-3 py-1.5 text-xs text-slate-600 shadow-sm ring-1 ring-slate-200">
                Кликните по процессору, чтобы открыть разбор сигналов
              </div>
            )}
          </div>

          {activeSection && (
            <div className="p-5 sm:p-8">
              <h3 className="mb-4 text-xl font-semibold text-slate-900">{activeSection.title}</h3>
              <div className="markdown-body text-sm text-slate-700">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm, remarkMath]}
                  rehypePlugins={[rehypeKatex]}
                >
                  {activeSection.contentMd}
                </ReactMarkdown>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
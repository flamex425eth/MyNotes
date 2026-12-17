'use client'

type TagListProps = {
  tags: string[]
  activeTags?: string[]
  onTagClick?: (tag: string) => void
}

// Список тегов-чипов; при onTagClick теги кликабельны (фильтр)
export default function TagList({ tags, activeTags, onTagClick }: TagListProps) {
  if (tags.length === 0) return null

  if (!onTagClick) {
    return (
      <div className="flex flex-wrap gap-1.5">
        {tags.map((tag) => (
          <span
            key={tag}
            className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600"
          >
            #{tag}
          </span>
        ))}
      </div>
    )
  }

  return (
    <div className="flex flex-wrap gap-1.5">
      {tags.map((tag) => {
        const isActive = activeTags?.includes(tag) ?? false

        return (
          <button
            key={tag}
            type="button"
            onClick={() => onTagClick(tag)}
            className={`rounded-full px-2 py-0.5 text-xs transition-colors ${
              isActive
                ? 'bg-sky-100 font-medium text-sky-700 ring-1 ring-sky-200'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            #{tag}
          </button>
        )
      })}
    </div>
  )
}
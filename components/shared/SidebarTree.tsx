'use client'

import { useState } from 'react'
import type { CategoryNode } from '@/lib/category-tree'

type SidebarTreeProps = {
  nodes: CategoryNode[]
  selectedId?: string | null
  onSelect: (id: string | null) => void
  onAddChild?: (parentId: string | null) => void
  onRename?: (node: CategoryNode) => void
  onDelete?: (node: CategoryNode) => void
}

// Рекурсивное дерево категорий с expand/collapse и подсветкой выбранного
export default function SidebarTree({
  nodes,
  selectedId,
  onSelect,
  onAddChild,
  onRename,
  onDelete,
}: SidebarTreeProps) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set())

  function toggle(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => onSelect(null)}
        className={`mb-1 w-full rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
          !selectedId
            ? 'border-sky-200 bg-sky-50 font-medium text-sky-700'
            : 'border-transparent text-slate-600 hover:bg-slate-50'
        }`}
      >
        Все
      </button>

      <ul className="space-y-0.5">
        {nodes.map((node) => (
          <li key={node.id}>
            <TreeItem
              node={node}
              depth={0}
              selectedId={selectedId ?? null}
              expanded={expanded}
              onToggle={toggle}
              onSelect={onSelect}
              onAddChild={onAddChild}
              onRename={onRename}
              onDelete={onDelete}
            />
          </li>
        ))}
      </ul>
    </div>
  )
}

function TreeItem({
  node,
  depth,
  selectedId,
  expanded,
  onToggle,
  onSelect,
  onAddChild,
  onRename,
  onDelete,
}: {
  node: CategoryNode
  depth: number
  selectedId: string | null
  expanded: Set<string>
  onToggle: (id: string) => void
  onSelect: (id: string | null) => void
  onAddChild?: (parentId: string | null) => void
  onRename?: (node: CategoryNode) => void
  onDelete?: (node: CategoryNode) => void
}) {
  const hasChildren = node.children.length > 0
  const isOpen = expanded.has(node.id)
  const isSelected = node.id === selectedId

  return (
    <div>
      <div
        className={`group flex items-center gap-1 rounded-lg px-2 py-1.5 transition-colors ${
          isSelected ? 'bg-sky-50 text-sky-700' : 'hover:bg-slate-50'
        }`}
        style={{ paddingLeft: `${depth * 14 + 8}px` }}
      >
        <button
          type="button"
          onClick={() => hasChildren && onToggle(node.id)}
          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded text-slate-400 hover:bg-slate-200 ${
            hasChildren ? 'visible' : 'invisible'
          }`}
          aria-label={isOpen ? 'Свернуть' : 'Развернуть'}
        >
          {isOpen ? '▾' : '▸'}
        </button>

        <button
          type="button"
          onClick={() => onSelect(node.id)}
          className={`flex-1 truncate text-left text-sm ${
            isSelected ? 'font-medium' : 'text-slate-700'
          }`}
          title={node.name}
        >
          {node.name}
        </button>

        {onAddChild && (
          <button
            type="button"
            onClick={() => onAddChild(node.id)}
            title="Добавить подкатегорию"
            className="hidden shrink-0 rounded px-1 text-xs text-slate-400 hover:bg-slate-200 hover:text-slate-600 group-hover:block"
          >
            +
          </button>
        )}
        {onRename && (
          <button
            type="button"
            onClick={() => onRename(node)}
            title="Переименовать"
            className="hidden shrink-0 rounded px-1 text-xs text-slate-400 hover:bg-slate-200 hover:text-slate-600 group-hover:block"
          >
            ✎
          </button>
        )}
        {onDelete && (
          <button
            type="button"
            onClick={() => onDelete(node)}
            title="Удалить"
            className="hidden shrink-0 rounded px-1 text-xs text-slate-400 hover:bg-red-100 hover:text-red-600 group-hover:block"
          >
            ✕
          </button>
        )}
      </div>

      {hasChildren && isOpen && (
        <div>
          {node.children.map((child) => (
            <TreeItem
              key={child.id}
              node={child}
              depth={depth + 1}
              selectedId={selectedId}
              expanded={expanded}
              onToggle={onToggle}
              onSelect={onSelect}
              onAddChild={onAddChild}
              onRename={onRename}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  )
}
export type FlatCategory = {
  id: string
  name: string
  slug: string
  parentId: string | null
}

export type CategoryNode = FlatCategory & {
  children: CategoryNode[]
}

// Строит дерево из плоского списка категорий (корни — без родителя)
export function buildCategoryTree(flat: FlatCategory[]): CategoryNode[] {
  const nodes = new Map<string, CategoryNode>()

  for (const item of flat) {
    nodes.set(item.id, { ...item, children: [] })
  }

  const roots: CategoryNode[] = []

  for (const node of Array.from(nodes.values())) {
    if (node.parentId && nodes.has(node.parentId)) {
      nodes.get(node.parentId)!.children.push(node)
    } else {
      roots.push(node)
    }
  }

  const sortRecursive = (list: CategoryNode[]) => {
    list.sort((a, b) => a.name.localeCompare(b.name))
    list.forEach((node) => sortRecursive(node.children))
  }
  sortRecursive(roots)

  return roots
}

// Множество id категории и всех её потомков
export function collectDescendantIds(flat: FlatCategory[], rootId: string): Set<string> {
  const byParent = new Map<string | null, FlatCategory[]>()
  for (const item of flat) {
    const list = byParent.get(item.parentId) ?? []
    list.push(item)
    byParent.set(item.parentId, list)
  }

  const ids = new Set<string>()
  const walk = (id: string) => {
    ids.add(id)
    for (const child of byParent.get(id) ?? []) walk(child.id)
  }
  walk(rootId)

  return ids
}

// Разрешает параметр ?category= как id или slug категории
export function resolveCategoryId(
  flat: FlatCategory[],
  value: string | null | undefined
): string | null {
  if (!value) return null
  const byId = flat.find((c) => c.id === value)
  if (byId) return byId.id
  const bySlug = flat.find((c) => c.slug === value)
  return bySlug?.id ?? null
}
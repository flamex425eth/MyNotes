// Общие классы кнопок/бейджей для публичных страниц со встроенным редактированием
export const btnPrimary =
  'rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-700 disabled:opacity-50'

export const btnSecondary =
  'rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50'

export const editBtn =
  'rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-600 transition-colors hover:bg-slate-50'

export const deleteBtn =
  'rounded-lg border border-red-200 px-2.5 py-1 text-xs text-red-600 transition-colors hover:bg-red-50'

export const statusBadge: Record<string, string> = {
  published: 'rounded bg-green-100 px-2 py-0.5 text-green-700',
  draft: 'rounded bg-yellow-100 px-2 py-0.5 text-yellow-700',
  private: 'rounded bg-red-100 px-2 py-0.5 text-red-700',
}
import { TabType } from '@prisma/client'
import { z } from 'zod'

// Slug вкладки: латиница, цифры и дефисы (kebab-case)
export const tabSlugSchema = z
  .string()
  .min(1)
  .max(200)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug: латиница, цифры и дефисы (kebab-case)')

const notesListConfigSchema = z.object({
  categorySlug: z.string().max(200).optional(),
  tagSlug: z.string().max(200).optional(),
})

const markdownPageConfigSchema = z.object({
  content: z.string(),
})

const filesGalleryConfigSchema = z.object({
  tagSlug: z.string().max(200).optional(),
})

// Валидация config в зависимости от типа вкладки
export function validateTabConfig(type: TabType, config: unknown) {
  if (type === TabType.notes_list) {
    return notesListConfigSchema.parse(config ?? {})
  }

  if (type === TabType.markdown_page) {
    return markdownPageConfigSchema.parse(config ?? {})
  }

  return filesGalleryConfigSchema.parse(config ?? {})
}
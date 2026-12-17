import type { Metadata } from 'next'
import './globals.css'
import { getSiteSettings } from '@/lib/settings'

export async function generateMetadata(): Promise<Metadata> {
  const { site_title, site_description } = await getSiteSettings()

  return {
    title: site_title || 'My Notes',
    description: site_description || 'Personal notes and knowledge base',
  }
}

// Шапка и футер вынесены в app/(public)/layout.tsx (светлая тема публичной части)
export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ru">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  )
}

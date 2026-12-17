'use client'

import { signOut } from 'next-auth/react'

export default function LogoutButton() {
  return (
    <button
      onClick={() => signOut({ callbackUrl: '/login' })}
      className="w-full px-3 py-2 rounded-lg border border-[var(--destructive)] text-[var(--destructive)] text-sm font-medium hover:bg-[var(--destructive)] hover:text-white transition-colors"
    >
      Выйти
    </button>
  )
}
import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { dictionaries, defaultLocale } from '@/i18n'
import './globals.css'

const { title, description } = dictionaries[defaultLocale]
export const metadata: Metadata = { title, description }

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang={defaultLocale}>
      <body>{children}</body>
    </html>
  )
}

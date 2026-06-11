import type { Metadata, Viewport } from 'next'
import { Space_Grotesk, Space_Mono, Newsreader } from 'next/font/google'
import './globals.css'
import { SafetyBanner } from '@/components/SafetyBanner'
import { SiteNav } from '@/components/SiteNav'

const spaceGrotesk = Space_Grotesk({
  variable: '--font-sans',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
})

const spaceMono = Space_Mono({
  variable: '--font-mono',
  subsets: ['latin'],
  weight: ['400', '700'],
})

const newsreader = Newsreader({
  variable: '--font-display',
  subsets: ['latin'],
  weight: ['400', '500'],
  style: ['normal', 'italic'],
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Expiry: Medical Reversal Radar',
  description:
    'A clinical decision tool that flags treatments whose evidence has been reversed by updated guidelines, helping clinicians stay current.',
}

// Demo is locked to the light theme; declare it so native controls
// (the cohort domain select, scrollbars) render with the correct palette.
export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#fcfcfd',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${spaceMono.variable} ${newsreader.variable} h-full antialiased`}
    >
      <body className="bg-clinical min-h-full flex flex-col">
        <SafetyBanner />
        <SiteNav />
        {children}
      </body>
    </html>
  )
}

import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { Providers } from './providers'
import { SessionTimeout } from '@/components/session-timeout'
import { cn } from '@/lib/utils'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Clinic Management System',
  description: 'Secure healthcare practice management system with HIPAA compliance',
  keywords: ['clinic', 'healthcare', 'management', 'HIPAA', 'medical'],
  authors: [{ name: 'Clinic Management Team' }],
  robots: 'noindex, nofollow', // For security in production
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#06b6d4',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta httpEquiv="X-Content-Type-Options" content="nosniff" />
        <meta httpEquiv="X-Frame-Options" content="DENY" />
        <meta httpEquiv="X-XSS-Protection" content="1; mode=block" />
        <meta name="referrer" content="strict-origin-when-cross-origin" />
      </head>
      <body className={cn(inter.className, "min-h-screen bg-background font-sans antialiased")}>
        <Providers>
          <div className="relative flex min-h-screen flex-col">
            {children}
          </div>
          <SessionTimeout />
        </Providers>
      </body>
    </html>
  )
}
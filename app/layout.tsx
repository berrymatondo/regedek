import { Analytics } from '@vercel/analytics/next'
import { Geist, Geist_Mono } from 'next/font/google'
import type { Metadata, Viewport } from 'next'
import './globals.css'

const _geistSans = Geist({ subsets: ['latin'], variable: '--font-geist-sans' })
const _geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })

export const metadata: Metadata = {
  title: 'REGEDEK SmartWaste — Régie de Gestion des Déchets de Kinshasa',
  description: 'Plateforme d’aide à la décision de la REGEDEK (Régie de Gestion des Déchets de Kinshasa) : simulation économique, planification territoriale et pilotage des points de collecte.',
  generator: 'v0.app',
  icons: {
    icon: [{ url: '/icon-light-32x32.png', type: 'image/png', sizes: '32x32' }, { url: '/regedek-mark.png', type: 'image/png', sizes: '256x256' }],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#f3f7f5',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="fr" className="bg-background">
      <body className={`antialiased font-sans ${_geistSans.variable} ${_geistMono.variable}`}>
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}

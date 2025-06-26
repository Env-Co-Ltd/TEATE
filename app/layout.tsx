import type { Metadata, Viewport } from 'next'
import { Inter, Noto_Sans_JP } from 'next/font/google'
import './globals.css'
import { SupabaseProvider } from './providers/SupabaseProvider'
import { LanguageProvider } from './providers/LanguageProvider'
import { Footer } from './components/Footer'
import { NavigationHandler } from './components/NavigationHandler'

const inter = Inter({ subsets: ['latin'] })
const notoSansJP = Noto_Sans_JP({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
})

export const metadata: Metadata = {
  title: 'TE・A・TE - あなたに寄り添うAIウェルネスパートナー',
  description:
    'TE・A・TEは、あなたの毎日に優しく寄り添うAIウェルネス・メンタルヘルス支援アプリです。うさぎの「てあて」との対話やマインドフルネスで、心のセルフケアを始めましょう。',
  keywords: [
    'TEATE',
    'TE・A・TE',
    'てあて',
    'AI',
    'メンタルヘルス',
    'セルフケア',
    'うさぎ',
    '対話',
  ],
  manifest: '/manifest.json',
  icons: {
    icon: '/favicon.ico',
    apple: '/icon-192x192.png',
  },
  openGraph: {
    title: 'TE・A・TE - あなたに寄り添うAIウェルネスパートナー',
    description:
      'あなたの毎日に優しく寄り添うAIウェルネス・メンタルヘルス支援アプリです。',
    url: 'https://teate-app.vercel.app',
    siteName: 'TE・A・TE',
    images: [
      {
        url: 'https://teate-app.vercel.app/TEATE.png',
        width: 512,
        height: 512,
      },
    ],
    locale: 'ja_JP',
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: 'TE・A・TE - あなたに寄り添うAIウェルネスパートナー',
    description:
      'あなたの毎日に優しく寄り添うAIウェルネス・メンタルヘルス支援アプリです。',
    images: ['https://teate-app.vercel.app/TEATE.png'],
  },
  other: {
    'mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-status-bar-style': 'default',
    'apple-mobile-web-app-title': 'TE・A・TE',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#a6daf4',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="ja">
      <body
        className={`${inter.className} ${notoSansJP.className} min-h-screen flex flex-col`}
        suppressHydrationWarning={true}
      >
        <SupabaseProvider>
          <LanguageProvider>
            <NavigationHandler />
            <div className="flex-1">
              {children}
            </div>
            <Footer />
          </LanguageProvider>
        </SupabaseProvider>
      </body>
    </html>
  )
}
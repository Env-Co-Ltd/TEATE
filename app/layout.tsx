import type { Metadata, Viewport } from 'next'
import { Inter, Noto_Sans_JP } from 'next/font/google'
import './globals.css'
import { Toaster } from 'react-hot-toast'
import { SupabaseProvider } from './providers/SupabaseProvider'
import { LanguageProvider, translations, Language } from './providers/LanguageProvider'
import { cookies } from 'next/headers'

const inter = Inter({ subsets: ['latin'] })
const notoSansJP = Noto_Sans_JP({ 
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700']
})

export async function generateMetadata(): Promise<Metadata> {
  const cookieStore = await cookies()
  const langCookie = cookieStore.get('preferred_language')
  const lang = (langCookie?.value as Language) || 'ja'

  const title = translations['meta.title']?.[lang] || 'TE・A・TE'
  const description = translations['meta.description']?.[lang] || 'A Wellness App that Gently Stays by Your Side'

  return {
    title: title,
    description: description,
    keywords: ['TEATE', 'TE・A・TE', 'てあて', 'AI', 'メンタルヘルス', 'セルフケア', 'うさぎ', '対話'],
    manifest: '/manifest.json',
    icons: {
      icon: '/favicon.ico',
      apple: '/icon-192x192.png',
    },
    openGraph: {
      title: title,
      description: description,
      url: 'https://teate-app.vercel.app',
      siteName: title,
      images: [
        {
          url: 'https://teate-app.vercel.app/logo.png', // OGP画像のパスを更新
          width: 512,
          height: 512,
        },
      ],
      locale: lang,
      type: 'website',
    },
    twitter: {
      card: 'summary',
      title: title,
      description: description,
      images: ['https://teate-app.vercel.app/logo.png'], // OGP画像のパスを更新
    },
    appleWebApp: {
      capable: true,
      statusBarStyle: 'default',
      title: 'TE・A・TE',
    }
  }
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#a6daf4'
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const cookieStore = await cookies()
  const langCookie = cookieStore.get('preferred_language')
  const lang = (langCookie?.value as Language) || 'ja'

  return (
    <html lang={lang}>
      <body 
        className={`${inter.className} ${notoSansJP.className}`}
        suppressHydrationWarning={true}
      >
        <SupabaseProvider>
          <LanguageProvider>
            {children}
          </LanguageProvider>
        </SupabaseProvider>
      </body>
    </html>
  )
}
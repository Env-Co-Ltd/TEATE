import type { Metadata, Viewport } from 'next'
import { Inter, Noto_Sans_JP } from 'next/font/google'
import './globals.css'
import { Toaster } from 'react-hot-toast'
import { SupabaseProvider } from './providers/SupabaseProvider'
import { LanguageProvider } from './providers/LanguageProvider'

const inter = Inter({ subsets: ['latin'] })
const notoSansJP = Noto_Sans_JP({ 
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700']
})

export const metadata: Metadata = {
  title: 'TE・A・TE - ウェルネス・メンタルヘルス支援',
  description: 'うさぎのキャラクターと一緒に、心の健康をサポートするアプリ',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'TE・A・TE'
  }
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#a6daf4'
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body 
        className={`${inter.className} ${notoSansJP.className}`}
        suppressHydrationWarning={true}
      >
        <SupabaseProvider>
          <LanguageProvider>
            {children}
            <Toaster 
              position="top-center"
              toastOptions={{
                duration: 3000,
                style: {
                  background: 'rgba(255, 255, 255, 0.95)',
                  color: '#567194',
                  border: '1px solid #a6daf4',
                  borderRadius: '12px',
                  backdropFilter: 'blur(10px)'
                }
              }}
            />
          </LanguageProvider>
        </SupabaseProvider>
      </body>
    </html>
  )
}
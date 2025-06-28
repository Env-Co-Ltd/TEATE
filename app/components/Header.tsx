'use client'

import { useState, useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { useLanguage } from '../providers/LanguageProvider'
import { useSupabase } from '../providers/SupabaseProvider'
import Image from 'next/image'
import Link from 'next/link'
import { Settings, Globe, ChevronDown, Home, Download, X, CornerDownLeft } from 'lucide-react'
import { UserMenu } from './UserMenu'
import { NotificationManager } from './NotificationManager'
import type { Language } from '../providers/LanguageProvider'

interface User {
  id: string;
  email?: string;
}

export function Header() {
  const { isConnected, user } = useSupabase()
  const { t, language, setLanguage } = useLanguage()
  const router = useRouter()
  const [openMenu, setOpenMenu] = useState<null | 'user' | 'language' | 'notification'>(null)
  const [showInstallPrompt, setShowInstallPrompt] = useState(false)
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null)
  const pathname = usePathname()

  const languages = [
    { code: 'ja', label: 'Japanese', native: '日本語' },
    { code: 'en', label: 'English', native: 'English' },
    { code: 'zh', label: '中文', native: '中文' },
    { code: 'ko', label: '한국어', native: '한국어' },
    { code: 'es', label: 'Español', native: 'Español' },
    { code: 'fr', label: 'Français', native: 'Français' },
    { code: 'de', label: 'Deutsch', native: 'Deutsch' },
    { code: 'hi', label: 'हिन्दी', native: 'हिन्दी' },
    { code: 'ar', label: 'العربية', native: 'العربية' }
  ]

  const getCurrentLanguage = () => {
    return languages.find(lang => lang.code === language) || languages[0]
  }

  // ホームページ以外で戻るボタンを表示
  const showBackButton = pathname !== '/'

  useEffect(() => {
    // PWAインストールプロンプトの検出
    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault()
      setDeferredPrompt(e)
      setShowInstallPrompt(true)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    }
  }, [])



  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt()
      const { outcome } = await deferredPrompt.userChoice
      if (outcome === 'accepted') {
        setShowInstallPrompt(false)
        setDeferredPrompt(null)
      }
    }
  }

  const handleDismissInstall = () => {
    setShowInstallPrompt(false)
    setDeferredPrompt(null)
  }

  const handleReturnHome = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault()
    window.location.href = '/'
  }

  const handleLanguageChange = (newLanguage: Language) => {
    setLanguage(newLanguage)
    setOpenMenu(null)
  }

  const handleLanguageMenuToggle = () => {
    setOpenMenu(openMenu === 'language' ? null : 'language')
  }

  return (
    <>
      {/* PWAインストールプロンプト */}
      {showInstallPrompt && (
        <div className="bg-blue-50 border-b border-blue-200 px-4 py-2">
          <div className="flex items-center justify-between max-w-4xl mx-auto">
            <div className="flex items-center space-x-2">
              <Link href="/settings" className="
              idden">
                <Download className="w-4 h-4 text-blue-600" />
              </Link>
              <span className="sm:hidden text-xs text-blue-800">
                {t('header.download_recommend_mobile')}
              </span>
              <span className="hidden sm:inline text-sm text-blue-800">
                {t('header.download_recommend')}
              </span>
              <button
                onClick={handleInstallClick}
                className="hidden sm:inline-block px-3 py-1 bg-blue-600 text-white text-xs rounded-md hover:bg-blue-700 transition-colors"
              >
                <span className="hidden sm:inline">{t('header.install_button')}</span>
              </button>
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={handleDismissInstall}
                className="text-blue-600 hover:text-blue-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      <header className="sticky top-0 z-[100] bg-[#3a4664] text-white w-full py-0 flex items-center justify-between shadow-lg">
        <div className="flex items-center h-full p-0 m-0">
          {/* Logo */}
          <Link href="/" aria-label="ホームへ戻る" className="h-full p-0 m-0 flex items-center">
            <Image
              src="/TEATE.png"
              alt="TEATE ロゴ"
              width={56}
              height={56}
              className="h-10 w-10 sm:h-16 sm:w-16 object-contain p-0 m-0"
              priority
            />
          </Link>
          
          {/* Back Button - ホームページ以外で表示 */}
          {showBackButton && (
            <button
              onClick={handleReturnHome}
              className="flex items-center text-white p-2 rounded-md hover:bg-black/20 transition-colors"
              aria-label="戻る"
            >
              <CornerDownLeft size={16} className="w-4 h-4 sm:w-7 sm:h-7" />
            </button>
          )}
        </div>
        
        {/* Icons */}
        <div className="flex items-center gap-1 sm:gap-2 pr-2">
          {/* Home Icon & Language Dropdown */}
          <div className="flex items-center">
              {/* Home Icon */}
              <Link href="/" className="flex items-center text-white p-2 rounded-l-md hover:bg-black/20 transition-colors" aria-label="ホーム">
                  <Home size={16} className="w-4 h-4 sm:w-7 sm:h-7" />
              </Link>
              <div className="w-px h-5 bg-white/20 mx-1"></div>
              {/* Language Dropdown */}
              <div className="relative language-dropdown" onClick={(e) => e.stopPropagation()}>
                <button
                  onClick={handleLanguageMenuToggle}
                  className="flex items-center text-white bg-transparent border-none cursor-pointer p-2 rounded-r-md hover:bg-black/20 transition-colors"
                >
                  <Globe size={16} className="w-4 h-4 sm:w-7 sm:h-7" />
                  <span className="ml-3 text-xs hidden sm:inline">{getCurrentLanguage().native}</span>
                  <ChevronDown size={12} className="ml-3 sm:w-5 sm:h-5"/>
                </button>
                {openMenu === 'language' && (
                  <div className="absolute top-full right-0 mt-2 min-w-[140px] bg-[#3a4664] border border-[#2d3548] rounded-lg shadow-lg z-[110] max-h-[300px] overflow-y-auto">
                    {languages.map((lang) => (
                      <button
                        key={lang.code}
                        onClick={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          handleLanguageChange(lang.code as Language)
                        }}
                        className={`block w-full px-3 py-2.5 text-left text-xs cursor-pointer ${language === lang.code ? 'text-white bg-[#2d3548]' : 'text-gray-200 hover:bg-[#7e8eba] hover:text-white'}`}
                      >
                        {lang.native}
                      </button>
                    ))}
                  </div>
                )}

              </div>
              {/* PC時のみ表示する設定ボタン */}
              <Link href="/settings" className="hidden sm:inline-flex items-center ml-2 p-2 rounded-md hover:bg-black/20 transition-colors">
                <Settings size={16} className="w-4 h-4 sm:w-7 sm:h-7" />
                <span className="ml-1 text-xs">{t('header.settings')}</span>
              </Link>
          </div>

          {/* 挨拶・ユーザー名・通知アイコンを横並びに */}
          <div className="flex items-center gap-1 sm:gap-2">
            <UserMenu 
              open={openMenu === 'user'} 
              onOpen={() => setOpenMenu('user')} 
              onClose={() => {
                if (openMenu === 'user') {
                  setOpenMenu(null)
                }
              }} 
            />
            <NotificationManager 
              open={openMenu === 'notification'} 
              onOpen={() => setOpenMenu('notification')} 
              onClose={() => {
                if (openMenu === 'notification') {
                  setOpenMenu(null)
                }
              }} 
            />
          </div>
        </div>
      </header>
    </>
  )
}
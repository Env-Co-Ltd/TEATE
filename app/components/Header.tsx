'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useLanguage } from '../providers/LanguageProvider'
import { useSupabase } from '../providers/SupabaseProvider'
import Image from 'next/image'
import Link from 'next/link'
import { Settings, Globe, ChevronDown, Home, Download, X } from 'lucide-react'
import { UserMenu } from './UserMenu'
import { NotificationManager } from './NotificationManager'
import type { Language } from '../providers/LanguageProvider'

export function Header() {
  const { language, setLanguage } = useLanguage()
  const { user, loading } = useSupabase()
  const [isLanguageDropdownOpen, setIsLanguageDropdownOpen] = useState(false)
  const [showInstallPrompt, setShowInstallPrompt] = useState(false)
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null)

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
  const { t } = useLanguage()
  const router = useRouter()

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

  return (
    <>
      {/* PWAインストールプロンプト */}
      {showInstallPrompt && (
        <div className="bg-blue-50 border-b border-blue-200 px-4 py-2">
          <div className="flex items-center justify-between max-w-4xl mx-auto">
            <div className="flex items-center space-x-2">
              <Download className="w-4 h-4 text-blue-600" />
              <span className="text-sm text-blue-800">
                アプリをインストールして、より快適にご利用ください
              </span>
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={handleInstallClick}
                className="px-3 py-1 bg-blue-600 text-white text-xs rounded-md hover:bg-blue-700 transition-colors"
              >
                インストール
              </button>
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

      <header className="bg-[#3a4664] text-white w-full h-14 flex items-center justify-between ">
        <div className="flex items-center gap-2">
          {/* Logo */}
          <Link href="/" aria-label="ホームへ戻る">
            <Image
              src="/TEATE.png"
              alt="TEATE ロゴ"
              width={56}
              height={56}
              className="h-14 w-auto"
              priority
            />
          </Link>
        </div>
        
        {/* Icons */}
        <div className="flex items-center gap-2 pr-2">
          {/* Home Icon & Language Dropdown */}
          <div className="flex items-center">
              {/* Home Icon */}
              <Link href="/" className="flex items-center text-white p-2 rounded-l-md hover:bg-black/20 transition-colors" aria-label="ホーム">
                  <Home size={16} />
              </Link>

              {/* Separator */}
              <div className="w-px h-5 bg-white/20"></div>
              
              {/* Language Dropdown */}
              <div className="relative">
                <button
                  onClick={() => setIsLanguageDropdownOpen(!isLanguageDropdownOpen)}
                  className="flex items-center text-white bg-transparent border-none cursor-pointer p-2 rounded-r-md hover:bg-black/20 transition-colors"
                >
                  <Globe size={16} />
                  <span className="ml-1.5 text-xs">{getCurrentLanguage().native}</span>
                  <ChevronDown size={12}/>
                </button>
                
                {isLanguageDropdownOpen && (
                  <div className="absolute top-full right-0 mt-2 min-w-[140px] bg-[#3a4664] border border-[#2d3548] rounded-lg shadow-lg z-50 max-h-[300px] overflow-y-auto">
                    {languages.map((lang) => (
                      <button
                        key={lang.code}
                        onClick={() => {
                          setLanguage(lang.code as Language)
                          setIsLanguageDropdownOpen(false)
                        }}
                        className={`block w-full px-3 py-2.5 text-left text-xs ${language === lang.code ? 'text-white bg-[#2d3548]' : 'text-gray-200 hover:bg-[#7e8eba] hover:text-white'}`}
                      >
                        {lang.native}
                      </button>
                    ))}
                  </div>
                )}
              </div>
          </div>

          {/* Settings */}
          <Link href="/settings" className="flex items-center text-white p-2 rounded-md hover:bg-black/20 transition-colors">
            <Settings size={16} />
            <span className="ml-1.5 text-xs">
              {t('header.settings')}
            </span>
          </Link>

          {/* 挨拶・ユーザー名・通知アイコンを横並びに */}
          <div className="flex items-center gap-2">
            <UserMenu />
            <NotificationManager />
          </div>
        </div>
      </header>
    </>
  )
}
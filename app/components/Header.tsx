'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useLanguage } from '../providers/LanguageProvider'
import { useSupabase } from '../providers/SupabaseProvider'
import Image from 'next/image'
import Link from 'next/link'
import { Settings, Globe, User, ChevronDown } from 'lucide-react'
import type { Language } from '../providers/LanguageProvider'

export function Header() {
  const { language, setLanguage } = useLanguage()
  const { user } = useSupabase()
  const [isLanguageDropdownOpen, setIsLanguageDropdownOpen] = useState(false)

  const languages = [
    { code: 'ja', label: '日本語', native: '日本語' },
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

  return (
    <header className="bg-[#3a4664] text-white w-full h-14 flex items-center justify-between">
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
      
      {/* Icons */}
      <div className="flex items-center gap-4">
        {/* Language Dropdown */}
        <div className="relative">
          <button
            onClick={() => setIsLanguageDropdownOpen(!isLanguageDropdownOpen)}
            className="flex items-center text-white bg-transparent border-none cursor-pointer p-2 rounded-md hover:bg-black/20 transition-colors"
          >
            <Globe className="w-4 h-4" strokeWidth={1.5} />
            <span className="ml-1.5 text-xs">{getCurrentLanguage().native}</span>
            <ChevronDown 
              className={`w-3 h-3 ml-1.5 transition-transform duration-200 ${isLanguageDropdownOpen ? 'rotate-180' : 'rotate-0'}`}
              strokeWidth={1.5} 
            />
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

        {/* Settings */}
        <Link href="/settings" className="flex items-center text-white p-2 rounded-md hover:bg-black/20 transition-colors">
          <Settings className="w-4 h-4" strokeWidth={1.5} />
          <span className="ml-1.5 text-xs">
            {t('header.settings')}
          </span>
        </Link>

        {/* Profile/Login */}
        <Link href={user ? '/profile' : '/login'} className="flex items-center text-white p-2 rounded-md hover:bg-black/20 transition-colors">
          <User className="w-4 h-4" strokeWidth={1.5} />
          <span className="ml-1.5 text-xs">
            {user ? (user.email?.split('@')[0] || 'User') : (t('header.guest'))}
          </span>
        </Link>
      </div>
    </header>
  )
}

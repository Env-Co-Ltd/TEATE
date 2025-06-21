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
  const router = useRouter()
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

  return (
    <header 
      className="bg-[#3a4664] text-white w-full px-4"
      style={{ 
        height: '56px', 
        display: 'flex', 
        alignItems: 'center',
        minHeight: '56px',
        maxHeight: '56px'
      }}
    >
      <div 
        style={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between', 
          width: '100%',
          height: '56px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', height: '56px' }}>
          <Link href="/" aria-label="ホームへ戻る">
            <Image
              src="/TEATE.png"
              alt="TEATE ロゴ"
              width={56}
              height={56}
              style={{ height: '56px', width: 'auto', marginTop:'5px' }}
              priority
            />
          </Link>
        </div>
        <div 
          style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '24px',
            height: '56px',
            marginRight: '12px'
          }}
        >
          {/* Language Dropdown */}
          <div style={{ position: 'relative' }}>
            <button
              onClick={() => setIsLanguageDropdownOpen(!isLanguageDropdownOpen)}
              style={{ 
                display: 'flex', 
                alignItems: 'center', 
                height: '56px', 
                color: 'white',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer'
              }}
            >
              <Globe style={{ width: '16px', height: '16px' }} strokeWidth={1.5} />
              <span style={{ marginLeft: '4px', fontSize: '12px', color: 'white' }}>
                {getCurrentLanguage().native}
              </span>
              <ChevronDown 
                style={{ 
                  width: '12px', 
                  height: '12px', 
                  marginLeft: '4px',
                  transform: isLanguageDropdownOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.2s ease'
                }} 
                strokeWidth={1.5} 
              />
            </button>
            
            {isLanguageDropdownOpen && (
              <div
                style={{
                  position: 'absolute',
                  top: '100%',
                  right: '0',
                  backgroundColor: '#3a4664',
                  border: '1px solid #2d3548',
                  borderRadius: '8px',
                  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
                  zIndex: 1000,
                  minWidth: '140px',
                  marginTop: '4px',
                  maxHeight: '300px',
                  overflowY: 'auto'
                }}
              >
                {languages.map((lang, index) => (
                  <button
                    key={lang.code}
                    onClick={() => {
                      setLanguage(lang.code as Language)
                      setIsLanguageDropdownOpen(false)
                    }}
                    style={{
                      display: 'block',
                      width: '100%',
                      padding: '10px 12px',
                      textAlign: 'left',
                      fontSize: '12px',
                      color: language === lang.code ? '#ffffff' : '#e2e8f0',
                      backgroundColor: language === lang.code ? '#2d3548' : 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      borderRadius: index === 0 ? '8px 8px 0 0' : index === languages.length - 1 ? '0 0 8px 8px' : '0'
                    }}
                    onMouseEnter={(e) => {
                      if (language !== lang.code) {
                        e.currentTarget.style.backgroundColor = '#7e8eba'
                        e.currentTarget.style.color = '#ffffff'
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (language !== lang.code) {
                        e.currentTarget.style.backgroundColor = 'transparent'
                        e.currentTarget.style.color = '#e2e8f0'
                      }
                    }}
                  >
                    {lang.native}
                  </button>
                ))}
              </div>
            )}
          </div>

          <Link 
            href="/settings" 
            style={{ display: 'flex', alignItems: 'center', height: '56px', color: 'white' }}
          >
            <Settings style={{ width: '16px', height: '16px' }} strokeWidth={1.5} />
            <span style={{ marginLeft: '4px', fontSize: '12px' }}>
              {language === 'ja' ? '設定' : 'Settings'}
            </span>
          </Link>

          <Link 
            href={user ? '/profile' : '/login'} 
            style={{ display: 'flex', alignItems: 'center', height: '56px', color: 'white' }}
          >
            <User style={{ width: '16px', height: '16px' }} strokeWidth={1.5} />
            <span style={{ marginLeft: '4px', fontSize: '12px' }}>
              {user ? (user.email?.split('@')[0] || 'User') : (language === 'ja' ? 'ゲスト' : 'Guest')}
            </span>
          </Link>
        </div>
      </div>
    </header>
  )
}
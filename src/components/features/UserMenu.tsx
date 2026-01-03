'use client'

import { useState, useEffect, useRef } from 'react'
import { useLanguage } from '../../providers/LanguageProvider'
import { useRouter } from 'next/navigation'
import { User, ChevronDown, LogOut, Settings, UserCircle } from 'lucide-react'

export function UserMenu({ open, onOpen, onClose }: { open?: boolean, onOpen?: () => void, onClose?: () => void } = {}) {
  const { t } = useLanguage()
  const router = useRouter()
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false)
  const userDropdownRef = useRef<HTMLDivElement>(null)
  const [userName, setUserName] = useState<string | null>(null)

  useEffect(() => {
    // Get user name from local storage
    const storedName = localStorage.getItem('userName')
    setUserName(storedName)
  }, [])

  // 外部制御と同期
  useEffect(() => {
    if (typeof open === 'boolean') {
      setIsUserDropdownOpen(open)
    }
  }, [open])

  const handleLogout = async () => {
    if (confirm(t('settings.delete_account_confirm') || 'Are you sure you want to reset all data?')) {
      try {
        // Clear all local storage
        localStorage.clear()

        // Close dropdown
        setIsUserDropdownOpen(false)

        // Redirect to onboarding
        window.location.href = '/onboarding'
      } catch (error) {
        console.error('Error resetting data:', error)
        window.location.href = '/onboarding'
      }
    }
  }

  const handleProfile = () => {
    router.push('/profile')
    setIsUserDropdownOpen(false)
  }

  const handleSettings = () => {
    router.push('/settings')
    setIsUserDropdownOpen(false)
  }

  const handleOpen = () => {
    setIsUserDropdownOpen(true)
    if (onOpen) onOpen()
  }
  const handleClose = () => {
    setIsUserDropdownOpen(false)
    if (onClose) onClose()
  }

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userDropdownRef.current && !userDropdownRef.current.contains(event.target as Node)) {
        handleClose()
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  return (
    <div className="relative" ref={userDropdownRef}>
      <button
        onClick={() => isUserDropdownOpen ? handleClose() : handleOpen()}
        className="flex items-center text-white p-2 rounded-md hover:bg-black/20 transition-colors"
        aria-label={t('header.user_menu')}
      >
        <User className="w-4 h-4 sm:w-6 sm:h-6" strokeWidth={1.5} />
        <span className="ml-1.5 text-xs hidden sm:inline max-w-[100px] truncate">
          {userName || t('header.guest')}
        </span>
        <ChevronDown
          className={`w-3 h-3 ml-1.5 transition-transform duration-200 ${isUserDropdownOpen ? 'rotate-180' : 'rotate-0'}`}
          strokeWidth={1.5}
        />
      </button>

      {isUserDropdownOpen && (
        <div className="absolute top-full right-0 mt-2 w-48 bg-[#3a4664] border border-[#2d3548] rounded-lg shadow-lg z-50">
          <div className="px-3 py-2 border-b border-[#2d3548]">
            <p className="text-xs font-semibold truncate text-white" title={userName || ''}>
              {userName || t('header.guest')}
            </p>
          </div>

          <button
            onClick={handleProfile}
            className="flex items-center w-full px-3 py-2.5 text-left text-xs text-gray-200 hover:bg-[#7e8eba] hover:text-white"
          >
            <UserCircle className="w-4 h-4 mr-2" />
            {t('header.profile') || 'Profile'}
          </button>

          <button
            onClick={handleSettings}
            className="flex items-center w-full px-3 py-2.5 text-left text-xs text-gray-200 hover:bg-[#7e8eba] hover:text-white sm:hidden"
          >
            <Settings className="w-4 h-4 mr-2" />
            {t('header.settings')}
          </button>

          <div className="border-t border-[#2d3548]">
            <button
              onClick={handleLogout}
              className="flex items-center w-full px-3 py-2.5 text-left text-xs text-red-400 hover:bg-[#7e8eba] hover:text-white rounded-b-lg"
            >
              <LogOut className="w-4 h-4 mr-2" />
              {t('header.logout') || 'Reset Data'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
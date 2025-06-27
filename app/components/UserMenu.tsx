'use client'

import { useState, useEffect, useRef } from 'react'
import { useLanguage } from '../providers/LanguageProvider'
import { useSupabase } from '../providers/SupabaseProvider'
import { useRouter } from 'next/navigation'
import { User, ChevronDown, LogOut, Settings, UserCircle } from 'lucide-react'

export function UserMenu({ open, onOpen, onClose }: { open?: boolean, onOpen?: () => void, onClose?: () => void } = {}) {
  const { t } = useLanguage()
  const { supabase, user, isConnected } = useSupabase()
  const router = useRouter()
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false)
  const userDropdownRef = useRef<HTMLDivElement>(null)

  // 外部制御と同期
  useEffect(() => {
    if (typeof open === 'boolean') {
      setIsUserDropdownOpen(open)
    }
  }, [open])

  const handleLogin = () => {
    console.log('Login button clicked, navigating to /login')
    try {
      router.push('/login')
      console.log('Navigation initiated')
    } catch (error) {
      console.error('Navigation error:', error)
      // フォールバック: window.locationを使用
      window.location.href = '/login'
    }
  }

  const handleLogout = async () => {
    try {
      if (isConnected && user) {
        // Supabaseユーザーの場合は通常のサインアウト
        await supabase.auth.signOut()
      // ローカルストレージもクリア
      localStorage.removeItem('auth_method')
      localStorage.removeItem('user_id')
      setIsUserDropdownOpen(false)
      router.push('/')
      } else {
        // ゲストユーザーの場合は即座にリダイレクト
        console.log('Guest logout: clearing localStorage and redirecting immediately')
        
        // ローカルストレージをクリア
        localStorage.removeItem('auth_method')
        localStorage.removeItem('user_id')
        localStorage.removeItem('onboarding_completed')
        
        // ドロップダウンを閉じる
        setIsUserDropdownOpen(false)
        
        // 即座にオンボーディングページへリダイレクト（認証チェックを回避）
        window.location.href = '/onboarding'
      }
    } catch (error) {
      console.error('Error logging out:', error)
      // エラーが発生した場合も安全にオンボーディングにリダイレクト
      localStorage.removeItem('auth_method')
      localStorage.removeItem('user_id')
      localStorage.removeItem('onboarding_completed')
      window.location.href = '/onboarding'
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

  // ゲストユーザーかどうかを判定
  const isGuest = !user && localStorage.getItem('auth_method') === 'guest'

  return (
    <div className="relative" ref={userDropdownRef}>
      <button
        onClick={() => isUserDropdownOpen ? handleClose() : handleOpen()}
        className="flex items-center text-white p-2 rounded-md hover:bg-black/20 transition-colors"
        aria-label={t('header.user_menu')}
      >
        {user?.user_metadata?.avatar_url ? (
          <img 
            src={user.user_metadata.avatar_url} 
            alt="Profile" 
            className="w-6 h-6 rounded-full object-cover"
          />
        ) : (
          <User className="w-4 h-4 sm:w-6 sm:h-6" strokeWidth={1.5} />
        )}
        <span className="ml-1.5 text-xs hidden sm:inline max-w-[100px] truncate">
          {user ? (
            user.user_metadata?.full_name || 
            user.email?.split('@')[0] || 
            t('header.user')
          ) : isGuest ? (
            t('header.guest')
          ) : (
            t('header.guest')
          )}
        </span>
        <ChevronDown 
          className={`w-3 h-3 ml-1.5 transition-transform duration-200 ${isUserDropdownOpen ? 'rotate-180' : 'rotate-0'}`}
          strokeWidth={1.5} 
        />
      </button>

      {isUserDropdownOpen && (
        <div className="absolute top-full right-0 mt-2 w-48 bg-[#3a4664] border border-[#2d3548] rounded-lg shadow-lg z-50">
          {user ? (
            <>
              <div className="px-3 py-2 border-b border-[#2d3548]">
                <p className="text-xs font-semibold truncate text-white" title={user.user_metadata?.full_name || user.email}>
                  {user.user_metadata?.full_name || user.email}
                </p>
                <p className="text-xs text-gray-300 truncate">{user.email}</p>
              </div>
              
              <button
                onClick={handleProfile}
                className="flex items-center w-full px-3 py-2.5 text-left text-xs text-gray-200 hover:bg-[#7e8eba] hover:text-white"
              >
                <UserCircle className="w-4 h-4 mr-2" />
                プロフィール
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
                  {t('header.logout')}
                </button>
              </div>
            </>
          ) : (
            <>
              <button
                onClick={handleLogin}
                className="flex items-center w-full px-3 py-2.5 text-left text-xs text-gray-200 hover:bg-[#7e8eba] hover:text-white rounded-t-lg"
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="16" height="16" className="mr-2">
                  <path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24s8.955,20,20,20s20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z"/>
                  <path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z"/>
                  <path fill="#4CAF50" d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.222,0-9.618-3.657-11.283-8.591l-6.522,5.025C9.505,39.556,16.227,44,24,44z"/>
                  <path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.574l6.19,5.238C42.022,34.818,44,29.838,44,24C44,22.659,43.862,21.35,43.611,20.083z"/>
                </svg>
                {t('header.login_with_google')}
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
                  {t('header.logout_guest')}
                    </button>
                  </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
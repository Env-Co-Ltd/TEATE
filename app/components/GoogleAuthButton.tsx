'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { useSupabase } from '../providers/SupabaseProvider'
import { useRouter } from 'next/navigation'

interface GoogleAuthButtonProps {
  mode?: 'signin' | 'signup'
  redirectTo?: string
  className?: string
}

export function GoogleAuthButton({ 
  mode = 'signin', 
  redirectTo = '/',
  className = ''
}: GoogleAuthButtonProps) {
  const { supabase, isConnected } = useSupabase()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  const handleGoogleAuth = async () => {
    if (!isConnected) {
      setError('Supabaseに接続できません。オフラインモードでご利用ください。')
      return
    }

    try {
      setIsLoading(true)
      setError(null)

      // デバッグ: authIntentを設定
      console.log('Setting authIntent to google in sessionStorage')
      sessionStorage.setItem('authIntent', 'google')

      // Supabase関連のCookieをクリア（PKCEエラー対策）
      try {
        const cookies = document.cookie.split(';')
        cookies.forEach(cookie => {
          const [name] = cookie.split('=')
          if (name.trim().startsWith('sb-')) {
            document.cookie = `${name.trim()}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`
          }
        })
        console.log('Cleared Supabase cookies')
      } catch (cookieError) {
        console.log('Could not clear cookies:', cookieError)
      }

      // より基本的な認証フロー（PKCEエラーを防ぐため）
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback?authIntent=google`,
        },
      })

      if (error) {
        throw error
      }

      console.log('OAuth redirect initiated, authIntent should be preserved')
      // OAuth リダイレクトが発生するため、ここには到達しない
    } catch (error: any) {
      console.error('Google authentication error:', error)
      
      // エラー時はauthIntentをクリア
      sessionStorage.removeItem('authIntent')
      
      // より詳細なエラーハンドリング
      if (error.message?.includes('Email not confirmed')) {
        setError('メールアドレスの確認が必要です。メールをご確認ください。')
      } else if (error.message?.includes('Invalid login credentials')) {
        setError('ログイン情報が正しくありません。')
      } else if (error.message?.includes('Too many requests')) {
        setError('リクエストが多すぎます。しばらく待ってから再試行してください。')
      } else {
        setError(error.message || 'ログインに失敗しました')
      }
    } finally {
      setIsLoading(false)
    }
  }

  // オフラインモードの場合は表示しない
  if (!isConnected) {
    return null
  }

  return (
    <div className="w-full">
      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={handleGoogleAuth}
        disabled={isLoading}
        className={`
          w-full flex items-center justify-center space-x-3 
          bg-white border border-gray-300 rounded-lg px-6 py-3
          hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
          disabled:opacity-50 disabled:cursor-not-allowed
          transition-all duration-200 shadow-sm
          ${className}
        `}
      >
        {isLoading ? (
          <div className="w-5 h-5 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin" />
        ) : (
          <svg className="w-5 h-5" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
        )}
        <span className="text-gray-700 font-medium">
          {isLoading 
            ? 'ログイン中...' 
            : mode === 'signin' 
              ? 'Googleでログイン' 
              : 'Googleでアカウント作成'
          }
        </span>
      </motion.button>

      {error && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg"
        >
          <p className="text-sm text-red-600">{error}</p>
        </motion.div>
      )}
    </div>
  )
}
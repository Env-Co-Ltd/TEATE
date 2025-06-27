'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { useRouter, useSearchParams } from 'next/navigation'
import { useSupabase } from '../providers/SupabaseProvider'
import { useLanguage } from '../providers/LanguageProvider'
import { GoogleAuthButton } from '../components/GoogleAuthButton'
import { Header } from '../components/Header'
import { Shield, Globe, Heart, AlertCircle } from 'lucide-react'

export default function LoginPage() {
  const { loading, isConnected, authState } = useSupabase()
  const { t } = useLanguage()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isClient, setIsClient] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fromOnboarding, setFromOnboarding] = useState(false)
  const [isReturningUser, setIsReturningUser] = useState(false)

  useEffect(() => {
    setIsClient(true)
    
    // URLパラメータからエラーを取得
    const errorParam = searchParams.get('error')
    const messageParam = searchParams.get('message')
    
    // オンボーディングからの遷移を検出
    const fromParam = searchParams.get('from')
    const returningParam = searchParams.get('returning')
    
    setFromOnboarding(fromParam === 'onboarding')
    setIsReturningUser(returningParam === 'true')
    
    if (errorParam && messageParam) {
      setError(decodeURIComponent(messageParam))
    }
  }, [searchParams, router])

  useEffect(() => {
    // 認証状態に基づいてリダイレクト
    if (!loading && authState.shouldRedirect && authState.redirectTo) {
      router.push(authState.redirectTo)
    }
  }, [authState, loading, router])

  const handleGuestLogin = () => {
    localStorage.setItem('auth_method', 'guest')
    localStorage.setItem('user_id', `guest_${Date.now()}`)
    // ゲストログイン時はオンボーディングを完了済みとしてマーク
    localStorage.setItem('onboarding_completed', 'true')
    // 認証状態を再チェックしてからリダイレクト
    setTimeout(() => {
      window.location.href = '/'
    }, 100)
  }

  const clearError = () => {
    setError(null)
    // エラーパラメータをURLから削除
    const newUrl = new URL(window.location.href)
    newUrl.searchParams.delete('error')
    newUrl.searchParams.delete('message')
    router.replace(newUrl.pathname)
  }

  if (!isClient || loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/20 via-background to-secondary/20 flex items-center justify-center">
        <div className="animate-pulse space-y-4 text-center">
          <div className="w-16 h-16 bg-primary/20 rounded-full mx-auto"></div>
          <div className="h-4 bg-primary/20 rounded w-32 mx-auto"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/20 via-background to-secondary/20">
      <Header />
      
      <div className="flex items-center justify-center min-h-[calc(100vh-3.5rem)] p-4">
        <div className="relative w-full max-w-md">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white rounded-2xl shadow-xl p-8"
          >
            {/* Header */}
            <div className="text-center mb-8">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.3, type: "spring", stiffness: 200 }}
                className="w-16 h-16 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center mx-auto mb-4"
              >
                <img src="/app_images/rabbit-stay.png" alt="TE・A・TE" className="w-10 h-10" />
              </motion.div>
              
              <h1 className="text-2xl font-bold text-text mb-2">
                {fromOnboarding && isReturningUser 
                  ? t('login.returning_user_title')
                  : t('login.welcome')
                }
              </h1>
              <p className="text-text/70">
                {fromOnboarding && isReturningUser 
                  ? t('login.returning_user_subtitle')
                  : t('login.subtitle')
                }
              </p>
              
              {/* 返却ユーザー向けの追加説明 */}
              {fromOnboarding && isReturningUser && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                  className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg"
                >
                  <p className="text-sm text-blue-700">
                    {t('login.returning_user_explanation')}
                  </p>
                </motion.div>
              )}
            </div>

            {/* Error Message */}
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg"
              >
                <div className="flex items-start space-x-3">
                  <AlertCircle className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" />
                  <div className="flex-1">
                    <p className="text-sm text-red-700 mb-2">{error}</p>
                    {error.includes('code challenge') && (
                      <p className="text-xs text-red-600 mb-2">
                        {t('login.error.cookie_issue')}
                      </p>
                    )}
                    {error.includes('redirect_uri_mismatch') && (
                      <p className="text-xs text-red-600 mb-2">
                        {t('login.error.config_issue')}
                      </p>
                    )}
                    {error.includes('popup_closed') && (
                      <p className="text-xs text-red-600 mb-2">
                        {t('login.error.popup_closed')}
                      </p>
                    )}
                    {/* モバイル向けのトラブルシューティング */}
                    {/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) && (
                      <div className="text-xs text-red-600 mb-2">
                        <p className="font-medium mb-1">{t('login.error.mobile_troubleshooting')}:</p>
                        <ul className="list-disc list-inside space-y-1">
                          <li>{t('login.error.mobile_cookie')}</li>
                          <li>{t('login.error.mobile_private')}</li>
                          <li>{t('login.error.mobile_update')}</li>
                          <li>{t('login.error.mobile_browser')}</li>
                        </ul>
                      </div>
                    )}
                    <button
                      onClick={clearError}
                      className="text-xs text-red-600 hover:text-red-800 underline"
                    >
                      {t('login.error.close')}
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Login Options */}
            <div className="space-y-4">
              {/* Google Login - Supabase接続時のみ表示 */}
              {isConnected && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                >
                  <GoogleAuthButton mode="signin" />
                </motion.div>
              )}

              {/* Divider - Supabase接続時かつ返却ユーザーでない場合のみ表示 */}
              {isConnected && !(fromOnboarding && isReturningUser) && (
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gray-300" />
                  </div>
                  <div className="relative flex justify-center text-sm">
                    <span className="px-2 bg-white text-gray-500">{t('login.or')}</span>
                  </div>
                </div>
              )}

              {/* Guest Login Button - 返却ユーザーの場合は非表示 */}
              {!(fromOnboarding && isReturningUser) && (
                <motion.button
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                  onClick={handleGuestLogin}
                  className="w-full bg-gray-100 hover:bg-gray-200 text-gray-800 font-medium py-3 px-4 rounded-lg transition-colors duration-200"
                >
                  {t('login.continue_as_guest')}
                </motion.button>
              )}
            </div>

            {/* Features */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="mt-8 pt-6 border-t border-gray-200"
            >
              <div className="space-y-3">
                <div className="flex items-center space-x-3 text-sm text-gray-600">
                  <Shield className="w-4 h-4 text-green-500" />
                  <span>{t('login.feature.security')}</span>
                </div>
                <div className="flex items-center space-x-3 text-sm text-gray-600">
                  <Globe className="w-4 h-4 text-blue-500" />
                  <span>{t('login.feature.languages')}</span>
                </div>
                <div className="flex items-center space-x-3 text-sm text-gray-600">
                  <Heart className="w-4 h-4 text-red-500" />
                  <span>{t('login.feature.support')}</span>
                </div>
              </div>
            </motion.div>

            {/* Privacy Note */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
              className="mt-6 text-center"
            >
              <p className="text-xs text-gray-500">
                {t('login.privacy_notice')}
                <a href="/privacy" className="text-primary hover:underline">{t('login.privacy_policy')}</a>
                {t('login.privacy_and')}
                <a href="/terms" className="text-primary hover:underline">{t('login.terms_of_service')}</a>
                {t('login.privacy_agreement')}
              </p>
            </motion.div>
          </motion.div>

          {/* Additional Info */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
            className="mt-6 text-center"
          >
            <p className="text-sm text-text/60">
              {isConnected 
                ? t('login.account_creation')
                : t('login.offline_data')
              }
            </p>
          </motion.div>
        </div>
      </div>
    </div>
  )
} 
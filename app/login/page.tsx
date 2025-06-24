'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { useRouter, useSearchParams } from 'next/navigation'
import { useSupabase } from '../providers/SupabaseProvider'
import { useLanguage } from '../providers/LanguageProvider'
import { GoogleAuthButton } from '../components/GoogleAuthButton'
import { Header } from '../components/Header'
import { ArrowLeft, Shield, Globe, Heart, AlertCircle } from 'lucide-react'

export default function LoginPage() {
  const { user, loading, isConnected, authState } = useSupabase()
  const { t } = useLanguage()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isClient, setIsClient] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setIsClient(true)
    
    // オンボーディング未完了ならリダイレクト
    if (typeof window !== 'undefined' && !localStorage.getItem('onboarding_completed')) {
      router.push('/onboarding')
      return
    }
    // URLパラメータからエラーを取得
    const errorParam = searchParams.get('error')
    const messageParam = searchParams.get('message')
    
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
    if (!localStorage.getItem('onboarding_completed')) {
      router.push('/onboarding')
    } else {
      router.push('/')
    }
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
        <div className="w-full max-w-md">
          {/* Back Button */}
          <motion.button
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            onClick={() => router.back()}
            className="flex items-center space-x-2 text-text/70 hover:text-text mb-6 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="text-sm">戻る</span>
          </motion.button>

          {/* Main Card */}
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
                <img src="/rabbit-stay.png" alt="TE・A・TE" className="w-10 h-10" />
              </motion.div>
              
              <h1 className="text-2xl font-bold text-text mb-2">
                TE・A・TEへようこそ
              </h1>
              <p className="text-text/70">
                あなたの心に寄り添うパートナー
              </p>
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
                        このエラーは通常、ブラウザのCookie設定やセッションの問題が原因です。
                      </p>
                    )}
                    {error.includes('redirect_uri_mismatch') && (
                      <p className="text-xs text-red-600 mb-2">
                        認証設定の問題です。開発者にお問い合わせください。
                      </p>
                    )}
                    {error.includes('popup_closed') && (
                      <p className="text-xs text-red-600 mb-2">
                        認証ウィンドウが閉じられました。ポップアップブロッカーを無効にしてから再試行してください。
                      </p>
                    )}
                    {/* モバイル向けのトラブルシューティング */}
                    {/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) && (
                      <div className="text-xs text-red-600 mb-2">
                        <p className="font-medium mb-1">モバイルでのトラブルシューティング:</p>
                        <ul className="list-disc list-inside space-y-1">
                          <li>ブラウザの設定でCookieを有効にしてください</li>
                          <li>プライベートブラウジングモードを無効にしてください</li>
                          <li>ブラウザを最新版に更新してください</li>
                          <li>別のブラウザで試してみてください</li>
                        </ul>
                      </div>
                    )}
                    <button
                      onClick={clearError}
                      className="text-xs text-red-600 hover:text-red-800 underline"
                    >
                      エラーを閉じる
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

              {/* Divider - Supabase接続時のみ表示 */}
              {isConnected && (
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gray-300" />
                  </div>
                  <div className="relative flex justify-center text-sm">
                    <span className="px-2 bg-white text-gray-500">または</span>
                  </div>
                </div>
              )}

              {/* Guest Login */}
              <motion.button
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: isConnected ? 0.5 : 0.4 }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleGuestLogin}
                className="w-full flex items-center justify-center space-x-3 bg-gray-100 hover:bg-gray-200 rounded-lg px-6 py-3 transition-colors"
              >
                <Shield className="w-5 h-5 text-gray-600" />
                <span className="text-gray-700 font-medium">
                  {isConnected ? 'ゲストとして続行' : 'アプリを開始'}
                </span>
              </motion.button>

              {/* Offline Notice */}
              {!isConnected && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                  className="p-3 bg-orange-50 border border-orange-200 rounded-lg"
                >
                  <p className="text-sm text-orange-700 text-center">
                    現在オフラインモードで動作しています。<br />
                    すべての基本機能をご利用いただけます。
                  </p>
                </motion.div>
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
                  <span>データは安全に暗号化されて保存されます</span>
                </div>
                <div className="flex items-center space-x-3 text-sm text-gray-600">
                  <Globe className="w-4 h-4 text-blue-500" />
                  <span>9言語対応でグローバルにアクセス可能</span>
                </div>
                <div className="flex items-center space-x-3 text-sm text-gray-600">
                  <Heart className="w-4 h-4 text-red-500" />
                  <span>24/7 メンタルヘルスサポート</span>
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
                ログインすることで、
                <a href="/privacy" className="text-primary hover:underline">プライバシーポリシー</a>
                と
                <a href="/terms" className="text-primary hover:underline">利用規約</a>
                に同意したものとみなされます。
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
                ? 'アカウントをお持ちでない場合、Googleログインで自動的にアカウントが作成されます'
                : 'オフラインモードでは、データはデバイスにローカル保存されます'
              }
            </p>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
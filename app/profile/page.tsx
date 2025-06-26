'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { useSupabase } from '../providers/SupabaseProvider'
import { useLanguage } from '../providers/LanguageProvider'
import { Header } from '../components/Header'
import { ArrowLeft, User, Mail, Calendar, Shield, LogOut, Trash2, Download } from 'lucide-react'
import { ProfileLanguageProvider, useProfileLanguage } from '../providers/ProfileLanguageProvider'

function ProfileContent() {
  const { user, supabase, loading } = useSupabase()
  const { t, language: mainLanguage } = useLanguage()
  const router = useRouter()
  const [loadingStates, setLoadingStates] = useState({
    export: false,
    logout: false,
    delete: false
  })
  const [userStats, setUserStats] = useState({
    totalMoodLogs: 0,
    totalBreathingSessions: 0,
    totalGratitudeLogs: 0,
    joinDate: null as string | null,
    streakDays: 0
  })
  const { t: tProfile, language } = useProfileLanguage()

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login')
    }
  }, [user, loading, router])

  useEffect(() => {
    if (user) {
      fetchUserStats()
    }
  }, [user])

  const fetchUserStats = async () => {
    if (!user) return

    try {
      // 気分ログの統計
      const { count: moodCount } = await supabase
        .from('mood_logs')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)

      // 呼吸セッションの統計
      const { count: breathingCount } = await supabase
        .from('breathing_sessions')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)

      // 感謝ログの統計
      const { count: gratitudeCount } = await supabase
        .from('gratitude_logs')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)

      // 連続記録日数の計算
      const { data: recentLogs } = await supabase
        .from('mood_logs')
        .select('date')
        .eq('user_id', user.id)
        .order('date', { ascending: false })
        .limit(30)

      // ローカルストレージからも記録を取得
      const allRecordedDates = new Set<string>()
      
      // Supabaseの記録を追加
      if (recentLogs) {
        recentLogs.forEach(log => allRecordedDates.add(log.date))
      }
      
      // ローカルストレージの記録を追加
      for (let i = 0; i < 30; i++) {
        const date = new Date()
        date.setDate(date.getDate() - i)
        const dateStr = date.toISOString().split('T')[0]
        
        // 気分記録をチェック
        const moodValue = localStorage.getItem(`mood_${dateStr}`)
        const trainingMoods = localStorage.getItem(`training_moods_${dateStr}`)
        const gratitudeText = localStorage.getItem(`gratitude_${dateStr}`)
        
        if (moodValue || trainingMoods || gratitudeText) {
          allRecordedDates.add(dateStr)
        }
      }

      let streak = 0
        const today = new Date()
        const todayStr = today.toISOString().split('T')[0]
        
      // 今日から過去に向かって連続記録をカウント
      for (let i = 0; i < 30; i++) {
        const checkDate = new Date(today)
        checkDate.setDate(today.getDate() - i)
        const checkDateStr = checkDate.toISOString().split('T')[0]
            
        if (allRecordedDates.has(checkDateStr)) {
              streak++
            } else {
              break
        }
      }

      setUserStats({
        totalMoodLogs: moodCount || 0,
        totalBreathingSessions: breathingCount || 0,
        totalGratitudeLogs: gratitudeCount || 0,
        joinDate: user.created_at,
        streakDays: streak
      })
    } catch (error) {
      console.error('Error fetching user stats:', error)
    }
  }

  const handleLogout = async () => {
    setLoadingStates(prev => ({ ...prev, logout: true }))
    try {
      await supabase.auth.signOut()
      router.push('/')
    } catch (error) {
      console.error('Logout error:', error)
    } finally {
      setLoadingStates(prev => ({ ...prev, logout: false }))
    }
  }

  const handleDeleteAccount = async () => {
    if (!confirm(tProfile('confirm_delete_account'))) {
      return
    }

    // 追加確認
    const finalConfirm = confirm(tProfile('final_delete_confirmation') || '本当にアカウントを削除しますか？この操作は取り消せません。')
    if (!finalConfirm) {
      return
    }

    setLoadingStates(prev => ({ ...prev, delete: true }))
    try {
      console.log('Starting account deletion process...')
      
      // 認証トークンを取得
      const { data: { session } } = await supabase.auth.getSession()
      const headers: Record<string, string> = {
        'Content-Type': 'application/json'
      }
      
      // アクセストークンがある場合はAuthorizationヘッダーに追加
      if (session?.access_token) {
        headers['Authorization'] = `Bearer ${session.access_token}`
        console.log('Adding Authorization header to request')
      }
      
      // サーバーサイドのAPIエンドポイントを呼び出し
      const response = await fetch('/api/delete-user', {
        method: 'DELETE',
        headers,
      })

      let result
      try {
        result = await response.json()
      } catch (parseError) {
        console.error('Failed to parse response:', parseError)
        throw new Error('Server response was not valid JSON')
      }

      console.log('Account deletion response:', {
        status: response.status,
        ok: response.ok,
        result
      })

      if (!response.ok) {
        const errorMessage = result.error || `HTTP ${response.status}: ${response.statusText}`
        const errorDetails = result.details ? ` (${result.details})` : ''
        throw new Error(`${errorMessage}${errorDetails}`)
      }

      // 削除の詳細情報をログに出力
      if (result.summary) {
        console.log('Deletion summary:', result.summary)
      }

      // ローカルストレージをクリア
      if (typeof window !== 'undefined') {
        console.log('Clearing local storage...')
        localStorage.clear()
      }

      // 成功メッセージを表示（詳細情報含む）
      let successMessage = tProfile('account_deleted_success') || 'アカウントが削除されました。'
      if (result.summary && !result.summary.adminDeletion) {
        successMessage += '\n\n注意: データは削除されましたが、アカウント自体の削除は管理者権限が必要です。'
      }
      
      alert(successMessage)
      
      // ホームページにリダイレクト
      console.log('Redirecting to home page...')
      window.location.href = '/'
      
    } catch (error) {
      console.error('Delete account error:', error)
      
      // 詳細なエラーメッセージを作成
      let errorMessage = tProfile('delete_account_failed') || 'アカウントの削除に失敗しました。'
      
      if (error instanceof Error) {
        errorMessage += '\n\n詳細: ' + error.message
      }
      
      errorMessage += '\n\n管理者にお問い合わせください。'
      
      alert(errorMessage)
    } finally {
      setLoadingStates(prev => ({ ...prev, delete: false }))
    }
  }

  const handleExportData = async () => {
    if (!user) return

    setLoadingStates(prev => ({ ...prev, export: true }))
    try {
      // 全データの取得
      const [moodLogs, breathingSessions, gratitudeLogs, panicLogs] = await Promise.all([
        supabase.from('mood_logs').select('*').eq('user_id', user.id),
        supabase.from('breathing_sessions').select('*').eq('user_id', user.id),
        supabase.from('gratitude_logs').select('*').eq('user_id', user.id),
        supabase.from('panic_attack_logs').select('*').eq('user_id', user.id)
      ])

      const exportData = {
        user: {
          id: user.id,
          email: user.email,
          created_at: user.created_at
        },
        mood_logs: moodLogs.data || [],
        breathing_sessions: breathingSessions.data || [],
        gratitude_logs: gratitudeLogs.data || [],
        panic_attack_logs: panicLogs.data || [],
        exported_at: new Date().toISOString()
      }

      // JSONファイルとしてダウンロード
      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `teate-data-${new Date().toISOString().split('T')[0]}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Export data error:', error)
      alert(tProfile('export_data_failed'))
    } finally {
      setLoadingStates(prev => ({ ...prev, export: false }))
    }
  }

  if (loading || !user) {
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
      <div className="relative max-w-4xl mx-auto p-4 pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Profile Info */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="lg:col-span-1"
          >
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <div className="text-center">
                <div className="w-20 h-20 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center mx-auto mb-4">
                  {user.user_metadata?.avatar_url ? (
                    <img 
                      src={user.user_metadata.avatar_url} 
                      alt="Profile" 
                      className="w-full h-full rounded-full object-cover"
                    />
                  ) : (
                    <User className="w-10 h-10 text-white" />
                  )}
                </div>
                
                <h2 className="text-xl font-bold text-text mb-1">
                  {user.user_metadata?.full_name || user.email?.split('@')[0] || t('settings.profile')}
                </h2>
                
                <div className="flex items-center justify-center space-x-2 text-sm text-text/70 mb-4">
                  <Mail className="w-4 h-4" />
                  <span>{user.email}</span>
                </div>

                {userStats.joinDate && (
                  <div className="flex items-center justify-center space-x-2 text-sm text-text/70">
                    <Calendar className="w-4 h-4" />
                    <span>
                      {(() => {
                        const date = new Date(userStats.joinDate);
                        const localeMap: { [key: string]: string } = {
                          'ja': 'ja-JP',
                          'en': 'en-US',
                          'zh': 'zh-CN',
                          'ko': 'ko-KR',
                          'es': 'es-ES',
                          'fr': 'fr-FR',
                          'de': 'de-DE',
                          'hi': 'hi-IN',
                          'ar': 'ar-SA'
                        };
                        const locale = localeMap[language] || 'en-US';
                        const formattedDate = date.toLocaleDateString(locale, {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                        });
                        return `${formattedDate} ${tProfile('member_since')}`;
                      })()}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </motion.div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-2"
          >
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h3 className="text-lg font-bold text-text mb-6">{tProfile('stats_title')}</h3>
              

              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center p-4 bg-blue-50 rounded-xl">
                  <div className="text-2xl font-bold text-blue-600">{userStats.totalMoodLogs}</div>
                  <div className="text-sm text-blue-700">{tProfile('mood_logs')}</div>
                </div>
                
                <div className="text-center p-4 bg-green-50 rounded-xl">
                  <div className="text-2xl font-bold text-green-600">{userStats.totalBreathingSessions}</div>
                  <div className="text-sm text-green-700">{tProfile('breathing_sessions')}</div>
                </div>
                
                <div className="text-center p-4 bg-purple-50 rounded-xl">
                  <div className="text-2xl font-bold text-purple-600">{userStats.totalGratitudeLogs}</div>
                  <div className="text-sm text-purple-700">{tProfile('gratitude_logs')}</div>
                </div>
                
                <div className="text-center p-4 bg-orange-50 rounded-xl">
                  <div className="text-2xl font-bold text-orange-600">{userStats.streakDays}</div>
                  <div className="text-sm text-orange-700">{tProfile('streak_days')}</div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mt-6"
        >
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <h3 className="text-lg font-bold text-text mb-6">{tProfile('account_management')}</h3>
            
            <div className="space-y-4">
              {/* Export Data */}
              <button
                onClick={handleExportData}
                disabled={loadingStates.export}
                className="w-full flex items-center justify-center space-x-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-6 py-3 transition-colors disabled:opacity-50"
              >
                <Download className="w-5 h-5" />
                <span>{loadingStates.export ? tProfile('exporting') : tProfile('export_data')}</span>
              </button>

              {/* Logout */}
              <button
                onClick={handleLogout}
                disabled={loadingStates.logout}
                className="w-full flex items-center justify-center space-x-3 bg-gray-600 hover:bg-gray-700 text-white rounded-lg px-6 py-3 transition-colors disabled:opacity-50"
              >
                <LogOut className="w-5 h-5" />
                <span>{loadingStates.logout ? tProfile('logging_out') : t('header.logout')}</span>
              </button>

              {/* Diagnostic Button (Development only) */}
              {process.env.NODE_ENV === 'development' && (
                <button
                  onClick={async () => {
                    try {
                      const { data: { session } } = await supabase.auth.getSession()
                      const headers: Record<string, string> = {}
                      
                      if (session?.access_token) {
                        headers['Authorization'] = `Bearer ${session.access_token}`
                      }
                      
                      const response = await fetch('/api/delete-user', {
                        method: 'GET',
                        headers,
                      })
                      const data = await response.json()
                      console.log('Diagnostic result:', data)
                      alert('診断結果をコンソールで確認してください')
                    } catch (error) {
                      console.error('Diagnostic error:', error)
                      alert('診断に失敗しました')
                    }
                  }}
                  className="w-full flex items-center justify-center space-x-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-6 py-3 transition-colors"
                >
                  <span>🔍 アカウント削除診断</span>
                </button>
              )}

              {/* Delete Account */}
              <button
                onClick={handleDeleteAccount}
                disabled={loadingStates.delete}
                className="w-full flex items-center justify-center space-x-3 bg-red-600 hover:bg-red-700 text-white rounded-lg px-6 py-3 transition-colors disabled:opacity-50"
              >
                <Trash2 className="w-5 h-5" />
                <span>{loadingStates.delete ? tProfile('deleting') : tProfile('delete_account')}</span>
              </button>
            </div>

            {/* Privacy Notice */}
            <div className="mt-6 p-4 bg-gray-50 rounded-lg">
              <div className="flex items-start space-x-3">
                <Shield className="w-5 h-5 text-gray-600 mt-0.5" />
                <div className="text-sm text-gray-600">
                  <p className="font-medium mb-1">{tProfile('privacy_security')}</p>
                  <p>
                    {tProfile('privacy_notice')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}

export default function ProfilePage() {
  return (
    <ProfileLanguageProvider>
      <ProfileContent />
    </ProfileLanguageProvider>
  );
}
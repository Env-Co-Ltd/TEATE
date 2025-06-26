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
  const [isLoading, setIsLoading] = useState(false)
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

  useEffect(() => {
    console.log('ProfileContent - Main language:', mainLanguage);
    console.log('ProfileContent - Profile language:', language);
    console.log('ProfileContent - tProfile function:', typeof tProfile);
    console.log('ProfileContent - Test translation stats_title:', tProfile('stats_title'));
    console.log('ProfileContent - Test translation privacy_security:', tProfile('privacy_security'));
  }, [mainLanguage, language, tProfile]);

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

      let streak = 0
      if (recentLogs && recentLogs.length > 0) {
        const today = new Date()
        const todayStr = today.toISOString().split('T')[0]
        
        if (recentLogs[0].date === todayStr) {
          streak = 1
          for (let i = 1; i < recentLogs.length; i++) {
            const expectedDate = new Date(today)
            expectedDate.setDate(today.getDate() - i)
            const expectedDateStr = expectedDate.toISOString().split('T')[0]
            
            if (recentLogs[i].date === expectedDateStr) {
              streak++
            } else {
              break
            }
          }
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
    setIsLoading(true)
    try {
      await supabase.auth.signOut()
      router.push('/')
    } catch (error) {
      console.error('Logout error:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleDeleteAccount = async () => {
    if (!confirm(tProfile('confirm_delete_account'))) {
      return
    }

    setIsLoading(true)
    try {
      // ユーザーデータの削除（RLSにより自動的に関連データも削除される）
      const { error } = await supabase.auth.admin.deleteUser(user!.id)
      
      if (error) throw error
      
      router.push('/')
    } catch (error) {
      console.error('Delete account error:', error)
      alert(tProfile('delete_account_failed'))
    } finally {
      setIsLoading(false)
    }
  }

  const handleExportData = async () => {
    if (!user) return

    setIsLoading(true)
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
      setIsLoading(false)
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
              
              {/* Debug info */}
              <div className="mb-4 p-2 bg-red-100 text-red-800 text-xs">
                <p>Debug: Main Language = {mainLanguage}</p>
                <p>Debug: Profile Language = {language}</p>
                <p>Debug: stats_title = {tProfile('stats_title')}</p>
                <p>Debug: tProfile type = {typeof tProfile}</p>
              </div>
              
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
                disabled={isLoading}
                className="w-full flex items-center justify-center space-x-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-6 py-3 transition-colors disabled:opacity-50"
              >
                <Download className="w-5 h-5" />
                <span>{tProfile('export_data')}</span>
              </button>

              {/* Logout */}
              <button
                onClick={handleLogout}
                disabled={isLoading}
                className="w-full flex items-center justify-center space-x-3 bg-gray-600 hover:bg-gray-700 text-white rounded-lg px-6 py-3 transition-colors disabled:opacity-50"
              >
                <LogOut className="w-5 h-5" />
                <span>{t('header.logout')}</span>
              </button>

              {/* Delete Account */}
              <button
                onClick={handleDeleteAccount}
                disabled={isLoading}
                className="w-full flex items-center justify-center space-x-3 bg-red-600 hover:bg-red-700 text-white rounded-lg px-6 py-3 transition-colors disabled:opacity-50"
              >
                <Trash2 className="w-5 h-5" />
                <span>{tProfile('delete_account')}</span>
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
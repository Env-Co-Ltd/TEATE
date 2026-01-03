'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { useLanguage } from '../../providers/LanguageProvider'
import { Header } from '../../components/layout/Header'
import { ArrowLeft, User, Mail, Calendar, Shield, LogOut, Trash2, Download } from 'lucide-react'
import { ProfileLanguageProvider, useProfileLanguage } from '../../providers/ProfileLanguageProvider'
import { db } from '@/lib/db'

function ProfileContent() {
  const { t, language: mainLanguage } = useLanguage()
  const router = useRouter()
  const [loadingStates, setLoadingStates] = useState({
    export: false,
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
  const [userName, setUserName] = useState('あなた')
  const [rabbitName, setRabbitName] = useState('ぴょん')

  useEffect(() => {
    fetchUserStats()
    const storedUserName = localStorage.getItem('userName')
    const storedRabbitName = localStorage.getItem('rabbitName')
    if (storedUserName) setUserName(storedUserName)
    if (storedRabbitName) setRabbitName(storedRabbitName)
  }, [])

  const fetchUserStats = async () => {
    try {
      const moodCount = await db.moodLogs.count()
      const breathingCount = await db.breathingSessions.count()
      const gratitudeCount = await db.gratitudeLogs.count()

      // Streak calculation
      const recentLogs = await db.moodLogs.orderBy('date').reverse().limit(30).toArray()
      const allRecordedDates = new Set<string>()
      recentLogs.forEach(log => allRecordedDates.add(log.date))

      // Also check local storage for legacy data if needed, but we assume Dexie is primary now.
      // We can iterate 30 days back.
      let streak = 0
      const today = new Date()

      for (let i = 0; i < 30; i++) {
        const checkDate = new Date(today)
        checkDate.setDate(today.getDate() - i)
        const checkDateStr = checkDate.toISOString().split('T')[0]

        if (allRecordedDates.has(checkDateStr)) {
          streak++
        } else {
          // Check localStorage as fallback if needed, but for now strict Dexie
          break
        }
      }

      // Join date - maybe from first log?
      const firstLog = await db.moodLogs.orderBy('created_at').first()

      setUserStats({
        totalMoodLogs: moodCount,
        totalBreathingSessions: breathingCount,
        totalGratitudeLogs: gratitudeCount,
        joinDate: firstLog ? firstLog.created_at : new Date().toISOString(),
        streakDays: streak
      })
    } catch (error) {
      console.error('Error fetching user stats:', error)
    }
  }

  const handleDeleteAccount = async () => {
    if (!confirm(tProfile('confirm_delete_account'))) {
      return
    }

    const finalConfirm = confirm(tProfile('final_delete_confirmation') || '本当にすべてのデータを削除しますか？この操作は取り消せません。')
    if (!finalConfirm) {
      return
    }

    setLoadingStates(prev => ({ ...prev, delete: true }))
    try {
      console.log('Starting data deletion process...')

      await db.moodLogs.clear()
      await db.breathingSessions.clear()
      await db.gratitudeLogs.clear()
      await db.panicAttackLogs.clear()
      await db.chatLogs.clear()

      localStorage.clear()

      alert(tProfile('account_deleted_success') || '全データが削除されました。')
      router.push('/onboarding')

    } catch (error) {
      console.error('Delete data error:', error)
      alert(tProfile('delete_account_failed') || 'データの削除に失敗しました。')
    } finally {
      setLoadingStates(prev => ({ ...prev, delete: false }))
    }
  }

  const handleExportData = async () => {
    setLoadingStates(prev => ({ ...prev, export: true }))
    try {
      const [moodLogs, breathingSessions, gratitudeLogs, panicLogs, chatLogs] = await Promise.all([
        db.moodLogs.toArray(),
        db.breathingSessions.toArray(),
        db.gratitudeLogs.toArray(),
        db.panicAttackLogs.toArray(),
        db.chatLogs.toArray()
      ])

      const exportData = {
        user: {
          name: userName,
          rabbitName: rabbitName,
          exported_at: new Date().toISOString()
        },
        mood_logs: moodLogs,
        breathing_sessions: breathingSessions,
        gratitude_logs: gratitudeLogs,
        panic_attack_logs: panicLogs,
        chat_logs: chatLogs
      }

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
                  <User className="w-10 h-10 text-white" />
                </div>

                <h2 className="text-xl font-bold text-text mb-1">
                  {userName}
                </h2>

                <div className="flex items-center justify-center space-x-2 text-sm text-text/70 mb-4">
                  <div className="w-4 h-4 text-xs font-bold bg-primary/20 rounded-full flex items-center justify-center">🐰</div>
                  <span>{rabbitName}</span>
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

              {/* Delete Data */}
              <button
                onClick={handleDeleteAccount}
                disabled={loadingStates.delete}
                className="w-full flex items-center justify-center space-x-3 bg-red-600 hover:bg-red-700 text-white rounded-lg px-6 py-3 transition-colors disabled:opacity-50"
              >
                <Trash2 className="w-5 h-5" />
                <span>{loadingStates.delete ? tProfile('deleting') : tProfile('delete_account')} / {t('settings.reset_all_data') || 'データ削除'}</span>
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
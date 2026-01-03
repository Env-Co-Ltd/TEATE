'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useLanguage } from '../../providers/LanguageProvider'
import { TrendingUp, Calendar, Trash2 } from 'lucide-react'
import { useMoodLogs } from '../../hooks/useMoodLogs'
import { createPortal } from 'react-dom'

export function MoodSlider({
  onMoodChange,
  onLogStatusChange
}: {
  onMoodChange?: (mood: number) => void;
  onLogStatusChange?: (hasLogged: boolean) => void;
}) {
  const { t, language } = useLanguage()
  const [mood, setMood] = useState(3)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const { todayLog, weeklyLogs, saveMood, resetTodayMood } = useMoodLogs()

  // Derived state from hook data
  const hasLoggedToday = !!todayLog
  const todayLogTime = todayLog?.time || null

  // Notify parent component about changes
  useEffect(() => {
    if (onLogStatusChange) {
      onLogStatusChange(hasLoggedToday)
    }
  }, [hasLoggedToday, onLogStatusChange])

  useEffect(() => {
    if (todayLog) {
      setMood(todayLog.score)
      if (onMoodChange) {
        onMoodChange(todayLog.score)
      }
    }
  }, [todayLog, onMoodChange])

  // Calculate stats from weekly logs
  const calculateStats = () => {
    if (!weeklyLogs || weeklyLogs.length === 0) return { average: null, streak: 0 }

    const average = weeklyLogs.reduce((sum, log) => sum + log.score, 0) / weeklyLogs.length

    // Simple streak calculation (just for demonstration based on available weekly logs)
    // For a real streak, you might need to query further back or keep a separate streak counter
    // Here we just count consecutive days backwards from today
    let currentStreak = 0
    const today = new Date()
    // Sort descending
    const sorted = [...weeklyLogs].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

    for (let i = 0; i < sorted.length; i++) {
      const logDate = new Date(sorted[i].date)
      const expectedDate = new Date(today)
      expectedDate.setDate(today.getDate() - i)

      // Compare YYYY-MM-DD
      if (logDate.toISOString().split('T')[0] === expectedDate.toISOString().split('T')[0]) {
        currentStreak++
      } else {
        break
      }
    }

    return {
      average: Math.round(average * 10) / 10,
      streak: currentStreak
    }
  }

  const { average: weeklyAverage, streak } = calculateStats()

  const handleMoodChange = (newMood: number) => {
    setMood(newMood)
    if (onMoodChange) onMoodChange(newMood)
  }

  const handleSaveMood = async () => {
    if (hasLoggedToday) return
    await saveMood(mood)
  }

  const handleResetMood = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault()
      e.stopPropagation()
    }
    setShowDeleteConfirm(true)
  }

  const executeReset = async () => {
    await resetTodayMood()
    setMood(3)
    setShowDeleteConfirm(false)
  }

  const getMoodEmoji = (value: number) => {
    if (value === 1) return '😢'
    if (value === 2) return '😕'
    if (value === 3) return '😐'
    if (value === 4) return '🙂'
    return '😊'
  }

  const getMoodText = (value: number) => {
    if (value === 1) return t('mood.very_bad')
    if (value === 2) return t('mood.bad')
    if (value === 3) return t('mood.normal')
    if (value === 4) return t('mood.good')
    return t('mood.very_good')
  }

  const getMoodColor = (value: number) => {
    if (value === 1) return '#2980b9'
    if (value === 2) return '#3498db'
    if (value === 3) return '#1abc9c'
    if (value === 4) return '#e67e22'
    return '#f383d9ff'
  }

  const sliderPercentage = ((mood - 1) / 4) * 100
  const sliderTrackColor = getMoodColor(mood)

  const sliderStyle = {
    background: `linear-gradient(to right, ${sliderTrackColor} ${sliderPercentage}%, #e2e8f0 ${sliderPercentage}%)`,
    '--thumb-color': '#ffffff',
  } as React.CSSProperties

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl sm:rounded-3xl px-1 sm:px-4 py-2 sm:py-4 lg:p-8 w-full"
    >
      {/* ... (existing UI code for slider and stats) ... */}

      <div className="flex justify-center mb-4 sm:mb-6">
        <motion.div
          className="relative px-4 sm:px-6 lg:px-8 py-3 sm:py-4 lg:py-6 rounded-3xl w-full max-w-4xl lg:max-w-5xl flex items-center gap-3 sm:gap-4 lg:gap-6"
          style={{
            background: `radial-gradient(circle, ${getMoodColor(mood)}1A 0%, ${getMoodColor(mood)}0D 50%, transparent 100%)`,
            border: `1px solid ${getMoodColor(mood)}40`,
            justifyContent: 'center'
          }}
        >
          <motion.div
            key={mood}
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 400, damping: 15 }}
            className="text-2xl sm:text-4xl flex-shrink-0"
          >
            {getMoodEmoji(mood)}
          </motion.div>
          <div className="flex-1 min-w-0 flex flex-col items-center gap-2 lg:gap-3">
            <span className="text-sm sm:text-base lg:text-lg font-semibold whitespace-nowrap" style={{ color: getMoodColor(mood) }}>
              {getMoodText(mood)}
            </span>
            <div className="flex justify-center w-full max-w-none">
              <input
                id="mood-slider"
                type="range"
                min="1"
                max="5"
                step="1"
                value={mood}
                onChange={(e) => handleMoodChange(parseInt(e.target.value))}
                disabled={hasLoggedToday}
                className="h-2 sm:h-4 rounded-lg appearance-none cursor-pointer mood-slider mx-auto w-full max-w-xs sm:max-w-sm md:max-w-md lg:max-w-lg xl:max-w-xl"
                style={sliderStyle}
              />
            </div>
          </div>
          <button
            onClick={handleSaveMood}
            disabled={hasLoggedToday}
            className={`relative flex-shrink-0 border-none ml-1 transition-colors duration-200 ease-in-out disabled:opacity-50 disabled:cursor-not-allowed
              ${hasLoggedToday ? 'bg-pink-500' : 'bg-gray-300'}
              rounded-full
              w-9 h-5 sm:w-10 sm:h-5
            `}
            style={{ minWidth: 36 }}
            aria-label={hasLoggedToday ? t('mood.logged_today') : t('mood.save')}
          >
            <span
              className={`absolute top-0.5 left-0.5 transition-all duration-200 rounded-full bg-white shadow
                ${hasLoggedToday ? 'translate-x-4 sm:translate-x-7' : 'translate-x-0'}
                w-4 h-4 sm:w-4 sm:h-4
              `}
            />
          </button>
        </motion.div>
      </div>

      {(weeklyAverage !== null || streak > 0) && (
        <div className="flex justify-center mb-4 sm:mb-6">
          <div
            className="p-3 sm:p-4 rounded-2xl"
            style={{
              backgroundColor: '#f5fffcff',
              minWidth: '280px',
              display: 'flex',
              alignItems: 'center',
              gap: '16px'
            }}
          >
            {weeklyAverage !== null && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div className="w-4 h-4 sm:w-5 sm:h-5 text-primary" style={{ flexShrink: 0 }}>
                  <TrendingUp size={undefined} />
                </div>
                <div>
                  <p className="text-xs sm:text-sm text-text/70">{t('mood.weekly_average')}</p>
                  <p className="text-sm sm:text-base font-semibold text-primary">{weeklyAverage}</p>
                </div>
              </div>
            )}

            {weeklyAverage !== null && streak > 0 && (
              <div style={{ width: '1px', height: '32px', backgroundColor: 'rgba(0,0,0,0.2)' }}></div>
            )}

            {streak > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div className="w-4 h-4 sm:w-5 sm:h-5 text-secondary-dark" style={{ flexShrink: 0 }}>
                  <Calendar size={undefined} />
                </div>
                <div>
                  <p className="text-xs sm:text-sm text-text/70">{t('mood.streak_record')}</p>
                  <p className="text-sm sm:text-base font-semibold text-secondary-dark">{streak}{t('mood.days_unit')}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {hasLoggedToday && (
        <div className="mt-2 text-center">
          <p className="text-sm text-text/70">{t('home.logged_time')}</p>
          <div className="flex items-center justify-center gap-2">
            <p className="text-lg font-bold" style={{ color: 'rgb(58, 70, 100)' }}>
              {todayLogTime ? new Date(todayLogTime).toLocaleTimeString(language, {
                hour: 'numeric',
                minute: '2-digit',
                hour12: true
              }) : t('home.logged_time')}
            </p>
            <button onClick={handleResetMood} className="text-red-500 hover:text-red-700 p-1">
              <Trash2 size={16} />
            </button>
          </div>
        </div>
      )}

      {showDeleteConfirm && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          onClick={() => setShowDeleteConfirm(false)}>
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="bg-white rounded-2xl p-6 shadow-2xl max-w-sm w-full text-center"
            onClick={e => e.stopPropagation()}
          >
            <div className="mx-auto w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mb-4 text-red-500">
              <Trash2 size={24} />
            </div>
            <h3 className="text-lg font-bold text-gray-800 mb-2">{t('log.delete_confirm') || t('mood.reset_confirm') || '削除しますか？'}</h3>
            <p className="text-sm text-gray-500 mb-6">{t('mood.reset_confirm') || '本日の記録を削除します。よろしいですか？'}</p>

            <div className="flex gap-3 justify-center">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="px-5 py-2.5 rounded-xl bg-gray-100 text-gray-700 font-medium hover:bg-gray-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={executeReset}
                className="px-5 py-2.5 rounded-xl bg-red-500 text-white font-medium hover:bg-red-600 transition-colors shadow-lg shadow-red-500/30"
              >
                Delete
              </button>
            </div>
          </motion.div>
        </div>,
        document.body
      )}
    </motion.div>
  )
}
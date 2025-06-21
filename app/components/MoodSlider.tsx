'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useLanguage } from '../providers/LanguageProvider'
import { useSupabase } from '../providers/SupabaseProvider'
import { Heart, TrendingUp, Calendar } from 'lucide-react'

export function MoodSlider() {
  const { t } = useLanguage()
  const { supabase } = useSupabase()
  const [mood, setMood] = useState(3)
  const [hasLoggedToday, setHasLoggedToday] = useState(false)
  const [isConnected, setIsConnected] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [weeklyAverage, setWeeklyAverage] = useState<number | null>(null)
  const [streak, setStreak] = useState(0)

  useEffect(() => {
    checkSupabaseConnection()
    checkTodaysMoodLog()
    calculateWeeklyStats()
  }, [])

  const checkSupabaseConnection = async () => {
    try {
      const { data, error } = await supabase.from('mood_logs').select('count').limit(1)
      if (!error) {
        setIsConnected(true)
      }
    } catch (error) {
      console.log('Supabase not connected, using localStorage')
      setIsConnected(false)
    }
  }

  const checkTodaysMoodLog = async () => {
    const today = new Date().toISOString().split('T')[0]
    const userId = localStorage.getItem('userId') || 'anonymous'
    
    if (isConnected) {
      try {
        const { data } = await supabase
          .from('mood_logs')
          .select('*')
          .eq('user_id', userId)
          .eq('date', today)
          .single()
        
        if (data) {
          setMood(data.score)
          setHasLoggedToday(true)
        }
      } catch (error) {
        // No mood logged today
      }
    } else {
      // Use localStorage fallback
      const savedMood = localStorage.getItem(`mood_${today}`)
      if (savedMood) {
        setMood(parseInt(savedMood))
        setHasLoggedToday(true)
      }
    }
  }

  const calculateWeeklyStats = async () => {
    const userId = localStorage.getItem('userId') || 'anonymous'
    const today = new Date()
    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)
    
    if (isConnected) {
      try {
        const { data } = await supabase
          .from('mood_logs')
          .select('score, date')
          .eq('user_id', userId)
          .gte('date', weekAgo.toISOString().split('T')[0])
          .order('date', { ascending: false })
        
        if (data && data.length > 0) {
          const average = data.reduce((sum, log) => sum + log.score, 0) / data.length
          setWeeklyAverage(Math.round(average * 10) / 10)
          
          // Calculate streak
          let currentStreak = 0
          const sortedData = data.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
          
          for (let i = 0; i < sortedData.length; i++) {
            const logDate = new Date(sortedData[i].date)
            const expectedDate = new Date(today.getTime() - i * 24 * 60 * 60 * 1000)
            
            if (logDate.toDateString() === expectedDate.toDateString()) {
              currentStreak++
            } else {
              break
            }
          }
          
          setStreak(currentStreak)
        }
      } catch (error) {
        console.error('Error calculating weekly stats:', error)
      }
    }
  }

  const handleMoodChange = (newMood: number) => {
    setMood(newMood)
  }

  const handleSaveMood = async () => {
    setIsLoading(true)
    
    const today = new Date().toISOString().split('T')[0]
    const userId = localStorage.getItem('userId') || 'anonymous'
    
    if (isConnected) {
      try {
        const { error } = await supabase
          .from('mood_logs')
          .upsert({
            user_id: userId,
            date: today,
            score: mood,
            created_at: new Date().toISOString()
          }, {
            onConflict: 'user_id,date'
          })
        
        if (error) {
          throw error
        }
        
        setHasLoggedToday(true)
        calculateWeeklyStats()
      } catch (error) {
        console.error('Error saving mood:', error)
        localStorage.setItem(`mood_${today}`, mood.toString())
        setHasLoggedToday(true)
      }
    } else {
      localStorage.setItem(`mood_${today}`, mood.toString())
      setHasLoggedToday(true)
    }
    
    setIsLoading(false)
  }

  const getMoodEmoji = (value: number) => {
    if (value === 1) return '😢'
    if (value === 2) return '😕'
    if (value === 3) return '😐'
    if (value === 4) return '🙂'
    return '😊'
  }

  const getMoodText = (value: number) => {
    if (value === 1) return 'とても調子悪い'
    if (value === 2) return '調子悪い'
    if (value === 3) return 'ふつう'
    if (value === 4) return '調子いい'
    return 'とても調子いい'
  }

  const getMoodColor = (value: number) => {
    if (value === 1) return '#2980b9'
    if (value === 2) return '#3498db'
    if (value === 3) return '#1abc9c'
    if (value === 4) return '#e67e22'
    return '#e74c3c'
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl sm:rounded-3xl p-4 sm:p-6 lg:p-8 w-full"
    >

      {/* タイトル */}
      <div className="text-center mb-4 sm:mb-6">
        <h3 className="text-base sm:text-lg lg:text-xl font-medium text-text mb-2">
          今日の調子はどう？
        </h3>
      </div>
      {/* 顔文字とスライダー統合 - 横並びレイアウト */}
      <div className="flex justify-center mb-4 sm:mb-6">
        <motion.div
          className="relative p-4 sm:p-6 rounded-3xl w-full max-w-2xl"
          style={{ 
            background: `radial-gradient(circle, ${getMoodColor(mood)}15 0%, ${getMoodColor(mood)}05 50%, transparent 100%)`,
            border: `2px solid ${getMoodColor(mood)}30`,
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            gap: '12px'
          }}
          animate={{ 
            scale: [1, 1.02, 1],
          }}
          transition={{ 
            duration: 0.6,
            ease: "easeInOut"
          }}
        >
          {/* 顔文字 */}
          <motion.div
            className="text-6xl sm:text-7xl lg:text-8xl"
            style={{ flexShrink: 0, paddingLeft: '16px' }}
            animate={{ 
              rotate: mood > 4 ? [0, 5, -5, 0] : [0]
            }}
            transition={{ 
              duration: 0.6,
              ease: "easeInOut"
            }}
          >
            {getMoodEmoji(mood)}
          </motion.div>

          {/* Mood Text */}
          <motion.div
            key={mood}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            style={{ flexShrink: 0, width: '120px', textAlign: 'left' }}
          >
            <p 
              className="text-xs sm:text-sm lg:text-base font-medium"
              style={{ 
                color: getMoodColor(mood),
                whiteSpace: 'nowrap',
                transition: 'color 0.3s ease-in-out'
              }}
            >
              {getMoodText(mood)}
            </p>
          </motion.div>
          
          {/* スライダー部分 */}
          <div style={{ flex: 1, minWidth: 0, marginLeft: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <input
              type="range"
              min="1"
              max="5"
              value={mood}
              onChange={(e) => handleMoodChange(parseInt(e.target.value))}
              className="mood-slider"
              style={{ 
                width: '120px',
                transition: 'all 0.2s ease-in-out'
              }}
              disabled={isLoading}
            />
            {/* 記録ボタン/完了メッセージ */}
            <AnimatePresence mode="wait">
              {hasLoggedToday ? (
                <motion.div
                  key="completed"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}
                >
                  <Heart className="w-3 h-3 text-success" />
                  <span className="text-xs text-success font-medium whitespace-nowrap">
                    記録完了
                  </span>
                </motion.div>
              ) : (
                <motion.button
                  key="button"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleSaveMood}
                  disabled={isLoading}
                  className="text-xs font-medium px-3 py-1 rounded-full whitespace-nowrap"
                  style={{
                    backgroundColor: 'teal',
                    color: 'white',
                    border: 'none',
                    cursor: isLoading ? 'not-allowed' : 'pointer',
                    opacity: isLoading ? 0.6 : 1,
                    borderRadius: "8px",
                    flexShrink: 0,
                    margin: "5px",
                    padding: "0px 5px",
                    height: "14px",
                    minWidth: "60px"
                  }}
                >
                  {isLoading ? 'saving' : '決定'}
                </motion.button>
              )}
            </AnimatePresence>
          </div>
          
          {/* Mood particles */}
          {mood > 4 && (
            <motion.div
              className="absolute inset-0 pointer-events-none"
              animate={{ rotate: 360 }}
              transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
            >
              {[...Array(8)].map((_, i) => (
                <motion.div
                  key={i}
                  className="absolute w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full"
                  style={{
                    background: getMoodColor(mood),
                    left: '50%',
                    top: '50%',
                    transformOrigin: `0 ${40 + i * 5}px`,
                    transform: `rotate(${i * 45}deg) translateY(-${40 + i * 5}px)`
                  }}
                  animate={{
                    opacity: [0, 1, 0],
                    scale: [0, 1, 0]
                  }}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                    delay: i * 0.25
                  }}
                />
              ))}
            </motion.div>
          )}
        </motion.div>
      </div>
      

      {/* Stats - 横並びレイアウト */}
      {(weeklyAverage !== null || streak > 0) && (
        <div className="flex justify-center mb-4 sm:mb-6">
          <div 
            className="p-3 sm:p-4 rounded-2xl"
            style={{ 
              backgroundColor: '#fce7f3',
              minWidth: '280px',
              display: 'flex',
              alignItems: 'center',
              gap: '16px'
            }}
          >
          {weeklyAverage !== null && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-primary" style={{ flexShrink: 0 }} />
                <div>
              <p className="text-xs sm:text-sm text-text/70">週平均</p>
                  <p className="text-sm sm:text-base font-semibold text-primary">{weeklyAverage}</p>
                </div>
            </div>
          )}
            
            {weeklyAverage !== null && streak > 0 && (
              <div style={{ width: '1px', height: '32px', backgroundColor: 'rgba(0,0,0,0.2)' }}></div>
            )}
          
          {streak > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Calendar className="w-4 h-4 sm:w-5 sm:h-5 text-secondary-dark" style={{ flexShrink: 0 }} />
                <div>
              <p className="text-xs sm:text-sm text-text/70">連続記録</p>
                  <p className="text-sm sm:text-base font-semibold text-secondary-dark">{streak}日</p>
                </div>
            </div>
          )}
          </div>
        </div>
      )}
      

      
      {!isConnected && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex items-center justify-center space-x-2 p-2 bg-gradient-to-r from-warning/10 to-warning/5 rounded-lg sm:rounded-xl"
        >
          <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-warning rounded-full animate-pulse" />
          <span className="text-xs text-warning">
            オフラインモード（ローカル保存）
          </span>
        </motion.div>
      )}
    </motion.div>
  )
}
'use client'

import { useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { motion } from 'framer-motion'
import { useLanguage } from '../providers/LanguageProvider'
import { useSupabase } from '../providers/SupabaseProvider'
import { Heart, TrendingUp, Calendar } from 'lucide-react'

export function MoodSlider() {
  const { t, language } = useLanguage()
  const { supabase } = useSupabase()
  const pathname = usePathname()
  const [mood, setMood] = useState(5)
  const [hasLoggedToday, setHasLoggedToday] = useState(false)
  const [isConnected, setIsConnected] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [weeklyAverage, setWeeklyAverage] = useState<number | null>(null)
  const [streak, setStreak] = useState(0)
  const [todayLogTime, setTodayLogTime] = useState<string | null>(null)

  useEffect(() => {
    checkSupabaseConnection()
    checkTodaysMoodLog()
    calculateWeeklyStats()
  }, [pathname])

  const checkSupabaseConnection = async () => {
    try {
      const { data, error } = await supabase.from('mood_logs').select('count').limit(1)
      if (!error) setIsConnected(true)
    } catch (error) {
      setIsConnected(false)
    }
  }

  const checkTodaysMoodLog = async () => {
    const today = new Date().toISOString().split('T')[0]
    const userId = localStorage.getItem('userId') || 'anonymous'
    
    console.log('=== MoodSlider checkTodaysMoodLog ===')
    console.log('Today:', today)
    console.log('UserId:', userId)
    console.log('IsConnected:', isConnected)
    
    let latestTime: string | null = null
    let logged = false

    if (isConnected) {
      try {
        const { data } = await supabase.from('mood_logs').select('score, created_at').eq('user_id', userId).eq('date', today).order('created_at', { ascending: false }).limit(1)
        console.log('Supabase data:', data)
        if (data && data.length > 0) {
          setMood(data[0].score)
          latestTime = data[0].created_at
          logged = true
          console.log('Using Supabase data:', { score: data[0].score, time: data[0].created_at })
        }
      } catch (error) {
        console.error('Supabase error:', error)
      }
    }
    
    // LocalStorageもチェックして、より新しい記録があれば更新する
    const homeMoodTime = localStorage.getItem(`mood_time_${today}`)
    console.log('Home mood time from localStorage:', homeMoodTime)
    if (homeMoodTime && (!latestTime || new Date(homeMoodTime) > new Date(latestTime))) {
        const savedMood = localStorage.getItem(`mood_${today}`);
        console.log('Home mood from localStorage:', savedMood)
        if(savedMood) {
            setMood(parseInt(savedMood));
            latestTime = homeMoodTime;
            logged = true;
            console.log('Using home mood from localStorage:', { score: savedMood, time: homeMoodTime })
        }
    }

    const trainingMoodsRaw = localStorage.getItem(`training_mood_${today}`);
    console.log('Training moods raw from localStorage:', trainingMoodsRaw)
    if (trainingMoodsRaw) {
        const trainingMoods = JSON.parse(trainingMoodsRaw);
        console.log('Parsed training moods:', trainingMoods)
        if (trainingMoods.length > 0) {
            const latestTrainingMood = trainingMoods[trainingMoods.length - 1];
            console.log('Latest training mood:', latestTrainingMood)
            if (!latestTime || new Date(latestTrainingMood.created_at) > new Date(latestTime)) {
                setMood(latestTrainingMood.score);
                latestTime = latestTrainingMood.created_at;
                logged = true;
                console.log('Using training mood from localStorage:', { score: latestTrainingMood.score, time: latestTrainingMood.created_at })
            }
        }
    }

    console.log('Final result:', { logged, latestTime, mood })
    setHasLoggedToday(logged);
    setTodayLogTime(latestTime);
  }

  const calculateWeeklyStats = async () => {
    const userId = localStorage.getItem('userId') || 'anonymous'
    const today = new Date()
    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)
    
    if (isConnected) {
      try {
        const { data } = await supabase.from('mood_logs').select('score, date').eq('user_id', userId).gte('date', weekAgo.toISOString().split('T')[0]).order('date', { ascending: false })
        
        if (data && data.length > 0) {
          const average = data.reduce((sum, log) => sum + log.score, 0) / data.length
          setWeeklyAverage(Math.round(average * 10) / 10)
          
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
    const now = new Date().toISOString()
    const userId = localStorage.getItem('userId') || 'anonymous'
    
    if (isConnected) {
      try {
        const { error } = await supabase.from('mood_logs').upsert({ 
          user_id: userId, 
          date: today, 
          score: mood, 
          created_at: now,
          source: 'home'
        }, { onConflict: 'user_id,date' })
        if (error) throw error
        setHasLoggedToday(true)
        setTodayLogTime(now)
        calculateWeeklyStats()
      } catch (error) {
        localStorage.setItem(`mood_${today}`, mood.toString())
        localStorage.setItem(`mood_time_${today}`, now)
        setHasLoggedToday(true)
        setTodayLogTime(now)
      }
    } else {
      localStorage.setItem(`mood_${today}`, mood.toString())
      localStorage.setItem(`mood_time_${today}`, now)
      setHasLoggedToday(true)
      setTodayLogTime(now)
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
    return '#e74c3c'
  }

  const sliderPercentage = ((mood - 1) / 4) * 100
  const sliderTrackColor = getMoodColor(mood)
  const buttonColor = 'rgb(58, 70, 100)'
  
  const sliderStyle = {
    background: `linear-gradient(to right, ${sliderTrackColor} ${sliderPercentage}%, #e2e8f0 ${sliderPercentage}%)`,
    '--thumb-color': '#ffffff',
  } as React.CSSProperties

  const getLocaleString = (lang: string) => {
    switch (lang) {
      case 'en':
        return 'en-US'
      case 'es':
        return 'es-ES'
      case 'fr':
        return 'fr-FR'
      case 'de':
        return 'de-DE'
      case 'it':
        return 'it-IT'
      case 'ja':
        return 'ja-JP'
      case 'zh':
        return 'zh-CN'
      default:
        return 'en-US'
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl sm:rounded-3xl p-4 sm:p-6 lg:p-8 w-full"
    >
      <div className="flex justify-center mb-4 sm:mb-6">
        <motion.div
          className="relative p-4 sm:p-6 rounded-3xl w-full max-w-2xl"
          style={{ 
            background: `radial-gradient(circle, ${getMoodColor(mood)}1A 0%, ${getMoodColor(mood)}0D 50%, transparent 100%)`,
            border: `1px solid ${getMoodColor(mood)}40`,
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            gap: '16px'
          }}
        >
          <motion.div 
            key={mood}
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 400, damping: 15 }}
            className="text-4xl sm:text-5xl"
          >
            {getMoodEmoji(mood)}
          </motion.div>
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
             <span className="text-sm font-semibold whitespace-nowrap" style={{ color: getMoodColor(mood) }}>
              {getMoodText(mood)}
            </span>
            <input
              id="mood-slider"
              type="range"
              min="1"
              max="5"
              step="1"
              value={mood}
              onChange={(e) => handleMoodChange(parseInt(e.target.value))}
              disabled={hasLoggedToday}
              className="w-full h-2 rounded-lg appearance-none cursor-pointer mood-slider"
              style={sliderStyle}
            />
          </div>
          <button
            onClick={handleSaveMood}
            disabled={hasLoggedToday || isLoading}
            className="px-4 py-2 rounded-lg text-sm font-semibold transition-colors duration-200 ease-in-out disabled:opacity-50 disabled:cursor-not-allowed"
            style={{
              backgroundColor: buttonColor,
              color: 'white',
            }}
          >
            {isLoading ? (
              <div className="w-4 h-4 border-2 border-white border-solid border-t-transparent rounded-full animate-spin" />
            ) : (
              hasLoggedToday ? t('mood.logged_today') : t('mood.set')
            )}
          </button>
        </motion.div>
      </div>
      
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
                <div className="w-4 h-4 sm:w-5 sm:h-5 text-primary" style={{ flexShrink: 0 }}>
                  <TrendingUp size={undefined} />
                </div>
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
                <div className="w-4 h-4 sm:w-5 sm:h-5 text-secondary-dark" style={{ flexShrink: 0 }}>
                  <Calendar size={undefined} />
                </div>
                <div>
              <p className="text-xs sm:text-sm text-text/70">連続記録</p>
                  <p className="text-sm sm:text-base font-semibold text-secondary-dark">{streak}日</p>
                </div>
            </div>
          )}
          </div>
        </div>
      )}
      
      {todayLogTime && (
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
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div className="w-4 h-4 sm:w-5 sm:h-5 text-primary" style={{ flexShrink: 0 }}>
                <Heart size={undefined} />
              </div>
              <div>
                <p className="text-xs sm:text-sm text-text/70">{t('mood.today_log_time')}</p>
                <p className="text-sm sm:text-base font-semibold text-primary">
                  {new Date(todayLogTime).toLocaleTimeString(getLocaleString(language), { 
                    hour: '2-digit', 
                    minute: '2-digit' 
                  })}
                </p>
              </div>
            </div>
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
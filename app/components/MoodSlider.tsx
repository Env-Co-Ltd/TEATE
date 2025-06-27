'use client'

import { useState, useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { motion } from 'framer-motion'
import { useLanguage } from '../providers/LanguageProvider'
import { useSupabase } from '../providers/SupabaseProvider'
import { TrendingUp, Calendar, Trash2, Check } from 'lucide-react'

const getLocalDateString = (date: Date): string => {
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export function MoodSlider({
  onMoodChange,
  onLogStatusChange
}: {
  onMoodChange?: (mood: number) => void;
  onLogStatusChange?: (hasLogged: boolean) => void;
}) {
  const { t, language } = useLanguage()
  const { supabase, user } = useSupabase()
  const pathname = usePathname()
  const [mood, setMood] = useState(3)
  const [hasLoggedToday, setHasLoggedToday] = useState(false)
  const [isConnected, setIsConnected] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [weeklyAverage, setWeeklyAverage] = useState<number | null>(null)
  const [streak, setStreak] = useState(0)
  const [todayLogTime, setTodayLogTime] = useState<string | null>(null)
  const lastDateRef = useRef(getLocalDateString(new Date()));

  // ユーザーIDを取得する関数（ゲストモード対応）
  const getUserId = (): string => {
    let userId = user?.id || localStorage.getItem('userId')
    
    // ゲストモードの場合、一意なIDを生成・保存
    if (!userId) {
      userId = localStorage.getItem('guestUserId')
      if (!userId) {
        userId = 'guest_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9)
        localStorage.setItem('guestUserId', userId)
        console.log('Generated new guest user ID:', userId)
      }
    }
    
    return userId
  }

  useEffect(() => {
    // 即座にローカルストレージから読み込み
    checkTodaysMoodLog()
    
    // その後Supabaseコネクションをチェック
    checkSupabaseConnection()
    calculateWeeklyStats()

    const intervalId = setInterval(() => {
      const todayStr = getLocalDateString(new Date());
      if (todayStr !== lastDateRef.current) {
        lastDateRef.current = todayStr;
        checkTodaysMoodLog();
        calculateWeeklyStats();
      }
    }, 1000 * 10); // 10秒ごとに日付をチェック

    return () => clearInterval(intervalId);
  }, [pathname])

  // ユーザー認証状態が変更された時に気分ログを再確認
  useEffect(() => {
    if (user) {
      console.log('User authenticated, reloading mood logs for user:', user.id)
      // 少し遅延を入れてSupabaseの準備を待つ
      setTimeout(() => {
        checkSupabaseConnection()
        checkTodaysMoodLog()
        calculateWeeklyStats()
      }, 500)
    }
  }, [user])

  // 気分データのリフレッシュイベントをリッスン
  useEffect(() => {
    const handleRefreshMoodData = () => {
      console.log('Refreshing mood data due to custom event')
      checkSupabaseConnection()
      checkTodaysMoodLog()
      calculateWeeklyStats()
    }

    window.addEventListener('refreshMoodData', handleRefreshMoodData)
    return () => window.removeEventListener('refreshMoodData', handleRefreshMoodData)
  }, [])

  // 気分が変更された時に親コンポーネントに通知
  useEffect(() => {
    if (onMoodChange) {
      onMoodChange(mood)
    }
  }, [mood, onMoodChange])

  // ログ状態が変更された時に親コンポーネントに通知
  useEffect(() => {
    if (onLogStatusChange) {
      onLogStatusChange(hasLoggedToday)
    }
  }, [hasLoggedToday, onLogStatusChange])

  const checkSupabaseConnection = async () => {
    try {
      const supabase = (await import('@supabase/supabase-js')).createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      )
      const { error } = await supabase.from('mood_logs').select('count').limit(1)

      if (error) {
        console.error('Supabase connection error:', error)
        setIsConnected(false)
      } else {
        setIsConnected(true)
      }
    } catch (err) {
      console.error('Supabase connection failed:', err)
      setIsConnected(false)
    }
  }

  const checkTodaysMoodLog = async () => {
    const today = getLocalDateString(new Date());
    const userId = getUserId()

    console.log('Checking today mood log:', { today, userId, isConnected })

    let logged = false
    let logTime: string | null = null
    let todaysMood: number | null = null

    // まずローカルストレージから確認（即座に利用可能）
    const homeMoodTime = localStorage.getItem(`mood_time_${userId}_${today}`)
    const savedMood = localStorage.getItem(`mood_${userId}_${today}`);
    console.log('Local storage check:', { homeMoodTime, savedMood, storageKey: `mood_${userId}_${today}` })
    if (homeMoodTime && savedMood) {
      todaysMood = parseInt(savedMood, 10);
      logTime = homeMoodTime;
      logged = true;
      console.log('Found mood in localStorage:', { todaysMood, logTime })
    }

    // Supabaseから今日の記録をチェック（上書きの可能性）
    if (isConnected) {
      try {
        const { data } = await supabase.from('mood_logs').select('score, created_at').eq('user_id', userId).eq('date', today).limit(1)
        console.log('Supabase mood check result:', data)
        if (data && data.length > 0) {
          todaysMood = data[0].score
          logTime = data[0].created_at
          logged = true
          console.log('Found mood in Supabase (overriding localStorage):', { todaysMood, logTime })
        }
      } catch (error) {
        console.error('Supabase error checking home mood:', error)
        // Supabaseエラーがあっても、ローカルストレージの結果を使用
      }
    }

    setHasLoggedToday(logged);
    if (logged && todaysMood !== null) {
      setMood(todaysMood)
      setTodayLogTime(logTime)
      // 親コンポーネントに記録された気分を通知
      if (onMoodChange) {
        onMoodChange(todaysMood)
      }
    } else {
      // ログがない場合は状態をリセット
      setMood(3); // 中立な気分にリセット
      setTodayLogTime(null);
    }
  }

  const calculateWeeklyStats = async () => {
    const userId = getUserId()
    const today = new Date()
    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)

    let weeklyData: Array<{score: number, date: string}> = []

    // まずローカルストレージから過去1週間のデータを取得
    for (let i = 0; i < 7; i++) {
      const checkDate = new Date(today.getTime() - i * 24 * 60 * 60 * 1000)
      const dateStr = getLocalDateString(checkDate)
      const savedMood = localStorage.getItem(`mood_${userId}_${dateStr}`)
      if (savedMood) {
        weeklyData.push({
          score: parseInt(savedMood, 10),
          date: dateStr
        })
      }
    }
    console.log('Local weekly data:', weeklyData, { userId, searchPattern: `mood_${userId}_*` })

    // Supabaseに接続されている場合は、データを上書き/補完
    if (isConnected) {
      try {
        const { data } = await supabase.from('mood_logs').select('score, date').eq('user_id', userId).gte('date', getLocalDateString(weekAgo)).order('date', { ascending: false })
        
        if (data && data.length > 0) {
          // Supabaseのデータでローカルデータを上書き/補完
          const supabaseMap = new Map(data.map(item => [item.date, item]))
          
          // 既存のローカルデータをSupabaseデータで更新
          weeklyData = weeklyData.map(localItem => {
            const supabaseItem = supabaseMap.get(localItem.date)
            return supabaseItem || localItem
          })
          
          // Supabaseにあってローカルにないデータを追加
          data.forEach(supabaseItem => {
            if (!weeklyData.some(item => item.date === supabaseItem.date)) {
              weeklyData.push(supabaseItem)
            }
          })
          
          console.log('Combined weekly data (Supabase + Local):', weeklyData)
        }
      } catch (error) {
        console.error('Error fetching from Supabase, using local data only:', error)
      }
    }

    // 統計を計算
    if (weeklyData.length > 0) {
      const average = weeklyData.reduce((sum, log) => sum + log.score, 0) / weeklyData.length
      setWeeklyAverage(Math.round(average * 10) / 10)

      // 連続記録を計算
      let currentStreak = 0
      const sortedData = weeklyData.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      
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
      
      console.log('Calculated stats:', { 
        average: Math.round(average * 10) / 10, 
        streak: currentStreak,
        dataCount: weeklyData.length 
      })
    } else {
      // データがない場合は0にリセット
      setWeeklyAverage(null)
      setStreak(0)
      console.log('No weekly data found, resetting stats')
    }
  }

  const handleMoodChange = (newMood: number) => {
    setMood(newMood)
  }

  const handleSaveMood = async () => {
    if (hasLoggedToday) {
      // console.log("すでに今日の気分は記録されています。")
      return
    }

    setIsLoading(true)
    const today = getLocalDateString(new Date());
    const now = new Date().toISOString()
    const userId = getUserId()

    // 最初にSupabaseに重複がないかチェック
    if (isConnected) {
      const { data: existing, error: checkError } = await supabase.from('mood_logs')
        .select('id')
        .eq('user_id', userId)
        .eq('date', today)
        .limit(1);

      if (checkError) {
        console.error("Error checking existing mood log:", checkError);
        // エラーがあってもローカルには保存を試みる
      } else if (existing && existing.length > 0) {
        // console.log("Supabaseには既に今日のホームの記録があります。")
        setHasLoggedToday(true); // 状態を同期
        setIsLoading(false);
        return;
      }
    }

    console.log('Saving mood:', { userId, today, mood, isConnected })
    
    if (isConnected) {
      try {
        const { error } = await supabase.from('mood_logs').insert({
          user_id: userId,
          date: today,
          score: mood,
          created_at: now
        })
        if (error) {
          console.error('Supabase mood save error:', error)
          // テーブルが存在しない場合のエラーをチェック
          if (error.code === '42P01' || error.message.includes('relation') || error.message.includes('does not exist')) {
            console.log('mood_logs table does not exist, saving to localStorage')
          }
          throw error
        }
        console.log('Mood saved to Supabase successfully')
        setHasLoggedToday(true)
        setTodayLogTime(now)
        calculateWeeklyStats()
        // ログページにデータ更新を通知
        window.dispatchEvent(new CustomEvent('refreshLogData'))
      } catch (error) {
        console.error('Error saving to Supabase, saving to localStorage:', error)
        console.log('Saving mood to localStorage:', { today, mood, now, userId })
        localStorage.setItem(`mood_${userId}_${today}`, mood.toString())
        localStorage.setItem(`mood_time_${userId}_${today}`, now)
        localStorage.setItem(`mood_source_${userId}_${today}`, 'home')
        console.log('localStorage save completed, verifying:', {
          mood: localStorage.getItem(`mood_${userId}_${today}`),
          time: localStorage.getItem(`mood_time_${userId}_${today}`),
          source: localStorage.getItem(`mood_source_${userId}_${today}`)
        })
        setHasLoggedToday(true)
        setTodayLogTime(now)
        // ログページにデータ更新を通知
        window.dispatchEvent(new CustomEvent('refreshLogData'))
      }
    } else {
      console.log('Supabase not connected, saving to localStorage')
      console.log('Saving mood to localStorage:', { today, mood, now, userId })
      localStorage.setItem(`mood_${userId}_${today}`, mood.toString())
      localStorage.setItem(`mood_time_${userId}_${today}`, now)
      localStorage.setItem(`mood_source_${userId}_${today}`, 'home')
      console.log('localStorage save completed, verifying:', {
        mood: localStorage.getItem(`mood_${userId}_${today}`),
        time: localStorage.getItem(`mood_time_${userId}_${today}`),
        source: localStorage.getItem(`mood_source_${userId}_${today}`)
      })
      setHasLoggedToday(true)
      setTodayLogTime(now)
      // ログページにデータ更新を通知
      window.dispatchEvent(new CustomEvent('refreshLogData'))
    }
    setIsLoading(false)
  }

  const handleResetMood = async () => {
    if (!window.confirm(t('mood.reset_confirm') || '本日の記録をリセットしますか？')) return;
    const today = getLocalDateString(new Date());
    const userId = getUserId()
    
    // ローカルストレージから削除
    localStorage.removeItem(`mood_${userId}_${today}`);
    localStorage.removeItem(`mood_time_${userId}_${today}`);
    localStorage.removeItem(`mood_source_${userId}_${today}`);
    
    // Supabaseからも削除
    if (isConnected) {
      try {
        await supabase.from('mood_logs')
          .delete()
          .eq('user_id', userId)
          .eq('date', today);
      } catch (e) {
        // エラーは無視
      }
    }
    setHasLoggedToday(false);
    setTodayLogTime(null);
    setMood(3);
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
      <div className="flex justify-center mb-4 sm:mb-6">
        <motion.div
          className="relative px-1 sm:px-4 py-2 sm:py-4 rounded-3xl w-full max-w-3xl flex items-center gap-2 sm:gap-4"
          style={{
            background: `radial-gradient(circle, ${getMoodColor(mood)}1A 0%, ${getMoodColor(mood)}0D 50%, transparent 100%)`,
            border: `1px solid ${getMoodColor(mood)}40`,
            justifyContent: 'center',
            paddingLeft: '8%',
            paddingRight: '8%'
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
          <div className="flex-1 min-w-0 flex flex-col items-center gap-2">
            <span className="text-xs font-semibold whitespace-nowrap" style={{ color: getMoodColor(mood) }}>
              {getMoodText(mood)}
            </span>
            <div className="flex justify-center w-full">
              <input
                id="mood-slider"
                type="range"
                min="1"
                max="5"
                step="1"
                value={mood}
                onChange={(e) => handleMoodChange(parseInt(e.target.value))}
                disabled={hasLoggedToday}
                className="h-2 sm:h-4 rounded-lg appearance-none cursor-pointer mood-slider w-28 sm:w-[98%] custom-mood-thumb-pc mx-auto"
                style={sliderStyle}
              />
            </div>
          </div>
          <button
            onClick={handleSaveMood}
            disabled={hasLoggedToday || isLoading}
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
'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Calendar, TrendingUp, Brain, MessageCircle, AlertTriangle, X } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { useSupabase } from '../providers/SupabaseProvider'
import { Header } from '../components/Header'
import { useLanguage } from '../providers/LanguageProvider'
import { userDataManager } from '../../lib/userDataManager'

interface LogData {
  date: string
  moods: {
    score: number
    time: string
    source: 'home' | 'training'
  }[]
  latestMood: number | null
  averageMood: number | null
  gratitude: boolean
  hasPanicAttack: boolean
  time?: string
  source?: 'home' | 'training'
  moodText?: string
  trainingCount?: number
  diaryText?: string
  breathingSessions?: { duration: number }[]
  trainingCompleted?: boolean
}

interface PanicLog {
  id: string
  created_at: string
  had_attack: boolean
  attack_strength: number | null
  took_medication: boolean | null
  recovery_time: number | null
}

interface MoodLog {
  id?: string
  mood: number
  created_at: string
  source?: 'home' | 'training'
  moodText?: string
}

interface GratitudeLog {
  id?: string
  created_at: string
  text?: string
}

interface BreathingSession {
  id?: string
  duration: number
  date?: string
  created_at: string
  activityType?: string
}

export default function LogPage() {
  const { supabase, user } = useSupabase()
  const { t, language } = useLanguage()
  const [activeTab, setActiveTab] = useState<'chart' | 'list'>('chart')
  const [logData, setLogData] = useState<LogData[]>([])
  const [panicLogs, setPanicLogs] = useState<PanicLog[]>([])
  const [, setLoading] = useState(true)
  const [timeRange, setTimeRange] = useState<'30d' | '90d' | 'all'>('all')
  const [selectedDiary, setSelectedDiary] = useState<{ date: string; text: string } | null>(null)
  const [stats, setStats] = useState({
    averageMood: 0,
    streakDays: 0,
    totalGratitude: 0,
  })

  // 統合管理システムを使用してユーザーIDを取得
  const getUserId = (): string => {
    return userDataManager.getUserId()
  }

  const getLocaleString = (lang: string): string => {
    const map: { [key: string]: string } = {
      ja: 'ja-JP',
      en: 'en-US',
      zh: 'zh-CN',
      ko: 'ko-KR',
      es: 'es-ES',
      fr: 'fr-FR',
      de: 'de-DE',
      hi: 'hi-IN',
      ar: 'ar-SA',
    };
    return map[lang] || 'ja-JP';
  };

  // JST（日本時間）で日付を返す
  const getLocalDateString = (d: Date | string): string => {
    const date = new Date(d);
    // JSTに変換
    const jst = new Date(date.getTime() + 9 * 60 * 60 * 1000);
    const year = jst.getUTCFullYear();
    const month = (jst.getUTCMonth() + 1).toString().padStart(2, '0');
    const day = jst.getUTCDate().toString().padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  useEffect(() => {
    fetchLogData()
  }, [timeRange])

  // ユーザー認証状態が変更された時にデータを再取得
  useEffect(() => {
    if (user) {
      console.log('User authenticated in log page, refetching data')
      fetchLogData()
    }
  }, [user])

  useEffect(() => {
    const handler = () => fetchLogData();
    window.addEventListener('refreshLogData', handler);
    return () => window.removeEventListener('refreshLogData', handler);
  }, []);

  const fetchLogData = async () => {
    setLoading(true)
    
    // 初回実行時に旧データを移行
    userDataManager.migrateLegacyData()
    
    let fromDate: string | undefined = undefined
    if (timeRange === '30d') {
      const date = new Date()
      date.setDate(date.getDate() - 30)
      fromDate = getLocalDateString(date)
    } else if (timeRange === '90d') {
      const date = new Date()
      date.setDate(date.getDate() - 90)
      fromDate = getLocalDateString(date)
    }
    
    try {
      // ローカルストレージから発作ログを取得
      let localPanicLogs: PanicLog[] = []
      try {
        const localData = localStorage.getItem('panic_attack_logs');
        if (localData) {
          localPanicLogs = JSON.parse(localData);
          if (fromDate) {
            const finalFromDate = fromDate;
            localPanicLogs = localPanicLogs.filter(log => new Date(log.created_at) >= new Date(finalFromDate));
          }
        }
      } catch (error) {
        console.error("Failed to parse local panic logs:", error);
      }
      
      let supabasePanicLogs: PanicLog[] = []
      let moodLogs: MoodLog[] = []
      let gratitudeLogs: GratitudeLog[] = []
      let supabaseBreathingSessions: BreathingSession[] = []
      const trainingCounts: {[date: string]: number} = {}

      // ローカルストレージから日付別のデータを取得
      let localMoodLogs: MoodLog[] = []
      let localGratitudeLogs: GratitudeLog[] = []

      const userId = getUserId()

      console.log('🔍 Log page user info:', { 
        hasUser: !!user, 
        userId: userId, 
        authMethod: user?.id ? 'supabase' : 'guest',
        userIdSource: user?.id ? 'supabase' : (localStorage.getItem('userId') ? 'localStorage' : 'guest'),
        localStorageUserId: localStorage.getItem('userId'),
        guestUserId: localStorage.getItem('guestUserId')
      })

      if (userId && !userId.startsWith('guest_')) {
        const createQuery = (table: string) => {
          let query = supabase.from(table).select('*').eq('user_id', userId);
          if (fromDate) {
            query = query.gte('created_at', fromDate);
          }
          return query;
        };

        // 各テーブルに対してエラーハンドリングを追加
        const { data: moodData, error: moodError } = await createQuery('mood_logs')
        const { data: gratitudeData, error: gratitudeError } = await createQuery('gratitude_logs')
        const { data: breathingData, error: breathingError } = await createQuery('breathing_sessions')
        
        console.log('Database query errors:', {
          moodError: moodError?.message,
          gratitudeError: gratitudeError?.message,
          breathingError: breathingError?.message
        })
        
        // パニック発作ログは404エラーを考慮して個別処理
        let panicData = null;
        try {
          const { data, error } = await createQuery('panic_attack_logs');
          if (error && error.code === 'PGRST116') {
            console.log('panic_attack_logs table not found, using local data only');
          } else if (error) {
            console.error('Error fetching panic logs:', error);
          } else {
            panicData = data;
          }
        } catch (err) {
          console.error('Failed to fetch panic logs:', err);
        }
        
        console.log('Supabase query results:', {
          moodData: moodData?.length || 0,
          moodError,
          gratitudeData: gratitudeData?.length || 0,
          panicData: panicData?.length || 0
        })
        
        // Supabaseの気分データを正しい形式に変換
        if (moodData && moodData.length > 0) {
          moodLogs = moodData.map(item => ({
            id: item.id,
            mood: item.score || item.mood, // scoreまたはmoodフィールドを使用
            created_at: item.created_at,
            source: 'home' // デフォルトでhomeとして扱う
          }))
          console.log('Converted Supabase mood logs:', moodLogs.length, 'first item:', moodLogs[0])
        }
        
        gratitudeLogs = gratitudeData || []
        supabasePanicLogs = (panicData as PanicLog[]) || []
        supabaseBreathingSessions = breathingData || []
      }
      
      try {
        // 日付別のローカルストレージから取得
        console.log('Scanning localStorage for mood data...')
        
        // まず全てのlocalStorageキーを表示
        const allKeys = Object.keys(localStorage);
        const moodKeys = allKeys.filter(key => key.includes('mood'));
        const trainingKeys = allKeys.filter(key => key.includes('training'));
        console.log('All localStorage keys with mood:', moodKeys);
        console.log('All localStorage keys with training:', trainingKeys);
        
        let foundMoodCount = 0;
        
        for (let i = 0; i < 365; i++) {
          const date = new Date();
          date.setDate(date.getDate() - i);
          const dateStr = getLocalDateString(date);
          
          // 今日と昨日の詳細ログ
          if (i < 2) {
            console.log(`Checking date ${dateStr} (${i === 0 ? 'today' : 'yesterday'}):`);
            console.log('  mood_' + userId + '_' + dateStr + ':', localStorage.getItem(`mood_${userId}_${dateStr}`));
            console.log('  mood_time_' + userId + '_' + dateStr + ':', localStorage.getItem(`mood_time_${userId}_${dateStr}`));
            console.log('  training_moods_' + dateStr + ':', localStorage.getItem(`training_moods_${dateStr}`));
            // 旧形式のキーも確認（マイグレーション用）
            console.log('  OLD mood_' + dateStr + ':', localStorage.getItem(`mood_${dateStr}`));
            console.log('  OLD mood_time_' + dateStr + ':', localStorage.getItem(`mood_time_${dateStr}`));
          }
          
          // ホームの気分ログ（新形式）
          let moodValue = localStorage.getItem(`mood_${userId}_${dateStr}`);
          let moodTime = localStorage.getItem(`mood_time_${userId}_${dateStr}`);
          let moodSource = localStorage.getItem(`mood_source_${userId}_${dateStr}`);
          
          // 新形式でデータがない場合、旧形式を確認（後方互換性）
          if (!moodValue) {
            moodValue = localStorage.getItem(`mood_${dateStr}`);
            moodTime = localStorage.getItem(`mood_time_${dateStr}`);
            moodSource = localStorage.getItem(`mood_source_${dateStr}`);
          }
          
          if (moodValue && moodTime) {
            foundMoodCount++;
            if (foundMoodCount <= 3) { // 最初の3件のみ詳細ログ
              console.log('Found local mood for', dateStr, ':', { moodValue, moodTime, moodSource })
            }
            localMoodLogs.push({
              mood: parseInt(moodValue),
              created_at: moodTime,
              source: (moodSource as 'home' | 'training') || 'home'
            });
          }
          
          // トレーニングの気分ログ（複数対応）
          const trainingMoods = localStorage.getItem(`training_moods_${dateStr}`);
          if (trainingMoods) {
            try {
              const trainingMoodArray = JSON.parse(trainingMoods);
              if (Array.isArray(trainingMoodArray)) {
                trainingMoodArray.forEach((moodEntry: any) => {
                  foundMoodCount++;
                  localMoodLogs.push({
                    mood: moodEntry.mood,
                    created_at: moodEntry.created_at,
                    source: 'training'
                  });
                });
                if (foundMoodCount <= 3) {
                  console.log('Found training moods for', dateStr, ':', trainingMoodArray.length, 'items')
                }
              }
            } catch (e) {
              console.error('Error parsing training moods for', dateStr, ':', e);
            }
          }
          
          // 感謝ログ（新形式）
          let gratitudeText = localStorage.getItem(`gratitude_${userId}_${dateStr}`);
          
          // 新形式でデータがない場合、旧形式を確認（後方互換性）
          if (!gratitudeText) {
            gratitudeText = localStorage.getItem(`gratitude_${dateStr}`);
          }
          
          if (gratitudeText) {
            localGratitudeLogs.push({
              created_at: moodTime || new Date(dateStr).toISOString(),
              text: gratitudeText
            });
          }
        }
        
        console.log('Local storage scan complete. Found', foundMoodCount, 'mood entries')
        console.log('Local mood logs array length:', localMoodLogs.length)
        
      } catch (error) {
        console.error("Failed to parse local logs:", error);
      }

      // 全データを統合
      const allMoodLogs = [...moodLogs, ...localMoodLogs]
      const allGratitudeLogs = [...gratitudeLogs, ...localGratitudeLogs]
      const allBreathingSessions = [...supabaseBreathingSessions]
      const allPanicLogs = [...localPanicLogs, ...supabasePanicLogs]

      console.log('Data integration summary:', {
        supabaseMoods: moodLogs.length,
        localMoods: localMoodLogs.length,
        totalMoods: allMoodLogs.length,
        supabaseGratitude: gratitudeLogs.length,
        localGratitude: localGratitudeLogs.length,
        totalGratitude: allGratitudeLogs.length
      })
      console.log('Sample mood log:', allMoodLogs[0])
      if (allMoodLogs.length > 1) {
        console.log('Second mood log:', allMoodLogs[1])
      }

      // データマップを作成
      const dataMap = new Map<string, LogData>()

      // 気分データを処理
      let processedMoodCount = 0;
      allMoodLogs.forEach((log: MoodLog) => {
        const date = getLocalDateString(log.created_at);
        if (processedMoodCount < 5) {  // 最初の5件のみログ出力
          console.log('Processing mood log for date:', date, 'mood:', log.mood, 'source:', log.source)
        }
        processedMoodCount++;
        
        if (!dataMap.has(date)) {
          dataMap.set(date, {
            date,
            moods: [],
            latestMood: null,
            averageMood: null,
            gratitude: false,
            hasPanicAttack: false,
            breathingSessions: [],
            trainingCompleted: false
          })
        }
        const dayData = dataMap.get(date)!
        dayData.moods.push({
          score: log.mood,
          time: new Date(log.created_at).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' }),
          source: log.source || 'home'
        })
      })
      
      console.log('Processed', processedMoodCount, 'mood logs into', dataMap.size, 'unique dates')

      // 感謝データを処理
      allGratitudeLogs.forEach((log: GratitudeLog) => {
        const date = getLocalDateString(log.created_at);
        if (!dataMap.has(date)) {
          dataMap.set(date, {
            date,
            moods: [],
            latestMood: null,
            averageMood: null,
            gratitude: false,
            hasPanicAttack: false,
            breathingSessions: [],
            trainingCompleted: false
          })
        }
        const dayData = dataMap.get(date)!
        dayData.gratitude = true
        if (log.text) {
          dayData.diaryText = log.text
        }
      })

      // パニック発作データを処理
      allPanicLogs.forEach(log => {
        if (log.had_attack) {
          const date = getLocalDateString(log.created_at);
          if (!dataMap.has(date)) {
            dataMap.set(date, {
              date,
              moods: [],
              latestMood: null,
              averageMood: null,
              gratitude: false,
              hasPanicAttack: false,
              breathingSessions: [],
              trainingCompleted: false
            })
          }
          const dayData = dataMap.get(date)!
          dayData.hasPanicAttack = true
        }
      })

      // 呼吸トレーニングデータを処理（Supabase）
      allBreathingSessions.forEach((session: BreathingSession) => {
        const date = session.date ? getLocalDateString(session.date) : getLocalDateString(session.created_at);
        if (!dataMap.has(date)) {
          dataMap.set(date, {
            date,
            moods: [],
            latestMood: null,
            averageMood: null,
            gratitude: false,
            hasPanicAttack: false,
            breathingSessions: [],
            trainingCompleted: false
          })
        }
        const dayData = dataMap.get(date)!
        if (!dayData.breathingSessions) dayData.breathingSessions = [];
        dayData.breathingSessions.push({ duration: session.duration || 0 });
      })

      // ローカルストレージの呼吸トレーニングデータも追加
      for (let i = 0; i < 365; i++) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateStr = getLocalDateString(date);
        const local = localStorage.getItem(`breathing_sessions_${dateStr}`);
        if (local) {
          try {
            const arr = JSON.parse(local);
            if (Array.isArray(arr)) {
              arr.forEach(s => {
                if (!dataMap.has(dateStr)) {
                  dataMap.set(dateStr, {
                    date: dateStr,
                    moods: [],
                    latestMood: null,
                    averageMood: null,
                    gratitude: false,
                    hasPanicAttack: false,
                    breathingSessions: [],
                    trainingCompleted: false
                  })
                }
                const dayData = dataMap.get(dateStr)!;
                if (!dayData.breathingSessions) dayData.breathingSessions = [];
                dayData.breathingSessions.push({ duration: s.duration || 0 });
              });
            } else if (typeof arr === 'object' && arr.duration) {
              if (!dataMap.has(dateStr)) {
                dataMap.set(dateStr, {
                  date: dateStr,
                  moods: [],
                  latestMood: null,
                  averageMood: null,
                  gratitude: false,
                  hasPanicAttack: false,
                  breathingSessions: [],
                  trainingCompleted: false
                })
              }
              const dayData = dataMap.get(dateStr)!;
              if (!dayData.breathingSessions) dayData.breathingSessions = [];
              dayData.breathingSessions.push({ duration: arr.duration });
            }
          } catch {}
        }
      }

      // データを配列に変換し、日付順にソート(昇順)
      const sortedData = Array.from(dataMap.values()).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      
      // 各日の最新気分と平均気分を設定（ホーム・トレーニング両方の気分入力を合算）
      sortedData.forEach(day => {
        if (day.moods.length > 0) {
          // 最新の気分を設定（時間順にソートして最新のものを取得）
          const sortedMoods = day.moods.sort((a, b) => {
            const timeA = a.time ? new Date(`2000-01-01T${a.time}`).getTime() : 0
            const timeB = b.time ? new Date(`2000-01-01T${b.time}`).getTime() : 0
            return timeB - timeA
          })
          day.latestMood = sortedMoods[0].score
          const totalScore = day.moods.reduce((sum, mood) => sum + mood.score, 0);
          day.averageMood = Math.round(totalScore / day.moods.length);
        } else {
          day.latestMood = null;
          day.averageMood = null;
        }
      })

      // SupabaseのbreathingSessionsを日付ごとにグループ化
      if (supabaseBreathingSessions && supabaseBreathingSessions.length > 0) {
        const breathingMap: { [date: string]: { duration: number }[] } = {};
        supabaseBreathingSessions.forEach((session: any) => {
          // session.dateまたはcreated_atをJST日付文字列に変換
          const dateStr = getLocalDateString(session.date || session.created_at);
          if (!breathingMap[dateStr]) breathingMap[dateStr] = [];
          breathingMap[dateStr].push({ duration: session.duration || 0 });
        });
        // logDataの日付ごとにマージ
        sortedData.forEach(day => {
          if (breathingMap[day.date]) {
            day.breathingSessions = breathingMap[day.date];
          }
        });
      }

      console.log('Chart data preparation complete:', {
        totalDays: sortedData.length,
        daysWithMoods: sortedData.filter(day => day.moods.length > 0).length,
        daysWithGratitude: sortedData.filter(day => day.gratitude).length,
        daysWithPanicAttacks: sortedData.filter(day => day.hasPanicAttack).length
      })
      console.log('Sample chart data (first 3 days):', sortedData.slice(0, 3).map(day => ({
        date: day.date,
        moodCount: day.moods.length,
        latestMood: day.latestMood,
        averageMood: day.averageMood,
        gratitude: day.gratitude
      })))
      
      setLogData(sortedData)
      setPanicLogs(allPanicLogs)
      
      // 統計を計算
      const validMoods = sortedData.filter(day => day.averageMood !== null)
      const averageMood = validMoods.length > 0 
        ? Math.round(validMoods.reduce((sum, day) => sum + day.averageMood!, 0) / validMoods.length * 10) / 10
        : 0
      
      const gratitudeCount = sortedData.filter(day => day.gratitude).length
      
      // 連続日数を計算
      const activityDates = new Set(
        sortedData
          .filter(day => day.moods.length > 0 || day.gratitude || day.hasPanicAttack)
          .map(day => getLocalDateString(day.date))
      );

      let streakDays = 0;
      if (activityDates.size > 0) {
        const currentDate = new Date();
        const todayStr = getLocalDateString(currentDate);

        // 最新の活動が今日でなければ昨日からチェック
        if (!activityDates.has(todayStr)) {
          currentDate.setDate(currentDate.getDate() - 1);
        }
        
        while (activityDates.has(getLocalDateString(currentDate))) {
              streakDays++;
          currentDate.setDate(currentDate.getDate() - 1);
        }
      }

      setStats({
        averageMood,
        streakDays,
        totalGratitude: gratitudeCount,
      })

    } catch (error) {
      console.error('Error fetching log data:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString(getLocaleString(language), { month: 'short', day: 'numeric' })
  }

  const getMoodColor = (mood: number) => {
    if (mood === 1) return '#2980b9' // blue
    if (mood === 2) return '#3498db' // lighter blue
    if (mood === 3) return '#1abc9c' // green/teal
    if (mood === 4) return '#e67e22' // orange
    return '#e74c3c'  // red
  }

  const getWeatherIcon = (date: string) => {
    // 日付に基づいてランダムな天気を生成（実際の実装では過去の天気データを使用）
    const day = new Date(date).getDate()
    const weatherTypes = ['☀️', '⛅', '☁️', '🌧️', '🌤️']
    const index = day % weatherTypes.length
    return weatherTypes[index]
  }

  const CustomDot = (props: { cx?: number; cy?: number; payload?: LogData; index?: number; data?: LogData[] }) => {
    const { cx, cy, payload } = props;
    if (!cx || !cy || !payload || payload.averageMood === null) return null;
    
    const mood = payload.averageMood
    const color = getMoodColor(mood)

    return (
      <circle
        key={`dot-${props.index}`}
        cx={cx}
        cy={cy}
        r={5}
        fill={color}
        stroke="#fff"
        strokeWidth={2}
      />
    )
  }

  const renderChart = () => {
    console.log('Chart rendering with data:', logData.length)
    console.log('Data with moods:', logData.filter(d => d.averageMood !== null).length)
    
    // 詳細なデータ状態をログ出力
    if (logData.length > 0) {
      console.log('Chart data sample (first 3 items):', logData.slice(0, 3).map(item => ({
        date: item.date,
        moods: item.moods.length,
        averageMood: item.averageMood,
        latestMood: item.latestMood,
        gratitude: item.gratitude
      })))
    } else {
      console.log('Chart data is empty - checking why...')
      // データが空の原因を調査
      const currentUserId = getUserId()
      console.log('Current user state:', { 
        hasUser: !!user, 
        userId: currentUserId,
        authMethod: user?.id ? 'supabase' : 'guest'
      })
      
      // 統合管理システムのデバッグ実行
      console.log('🧪 Running debug from log page...')
      userDataManager.debugAllMoodData()
    }
    
    return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        <div className="glass-effect rounded-2xl p-2 sm:p-4 text-center">
          <div className="text-blue-500 mx-auto mb-1 sm:mb-2 flex justify-center"><TrendingUp size={16} className="sm:w-6 sm:h-6" /></div>
          <p className="text-lg sm:text-2xl font-bold text-text">{stats.averageMood}</p>
          <p className="text-[10px] sm:text-sm text-text/70">{t('log.average_mood')}</p>
        </div>
        <div className="glass-effect rounded-2xl p-2 sm:p-4 text-center">
          <div className="text-green-500 mx-auto mb-1 sm:mb-2 flex justify-center"><Calendar size={16} className="sm:w-6 sm:h-6" /></div>
          <p className="text-lg sm:text-2xl font-bold text-text">{stats.streakDays}</p>
          <p className="text-[10px] sm:text-sm text-text/70">{t('log.streak_days')}</p>
        </div>
        <div className="glass-effect rounded-2xl p-2 sm:p-4 text-center">
          <div className="text-purple-500 mx-auto mb-1 sm:mb-2 flex justify-center"><Brain size={16} className="sm:w-6 sm:h-6" /></div>
          <p className="text-lg sm:text-2xl font-bold text-text">{stats.totalGratitude}</p>
          <p className="text-[10px] sm:text-sm text-text/70">{t('log.training')}</p>
        </div>
      </div>

      {/* Panic Attack Logs List */}
      <div className="bg-pink-50 rounded-2xl p-2 sm:p-6">
        <h3 className="text-base sm:text-lg font-medium text-text mb-2 sm:mb-4">{t('panic.log_list_title')}</h3>
        <div className="space-y-1 sm:space-y-2 max-h-40 overflow-y-auto pr-1 sm:pr-2">
          {panicLogs.filter(log => log.had_attack).length > 0 ? (
            panicLogs.filter(log => log.had_attack).slice().reverse().map(log => (
              <div key={log.id} className="px-1 py-2 sm:px-2 sm:py-3 bg-white/20 rounded-lg text-xs sm:text-sm flex items-center justify-between gap-1 sm:gap-2">
                <div className="font-semibold text-text whitespace-nowrap text-xs sm:text-sm">
                  {new Date(log.created_at).toLocaleDateString(getLocaleString(language), { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
                </div>
                <div className="flex items-center gap-1 sm:gap-2 text-[10px] sm:text-xs">
                  <div>
                    <span className="text-text/70">{t('panic.log_strength')}: </span>
                    <span className="font-bold text-xs sm:text-base">{log.attack_strength || '-'}</span>
                  </div>
                  <div className="flex items-center gap-0.5 sm:gap-1">
                    <span className="text-text/70">{t('panic.log_medication')}:</span>
                    {log.took_medication ? <span className="font-bold">💊</span> : null}
                  </div>
                  <div>
                    <span className="text-text/70">{t('panic.log_recovery')}: </span>
                    <span className="font-bold">{formatRecoveryTime(log.recovery_time)}</span>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <p className="text-text/70 text-center py-2 sm:py-4 text-xs sm:text-sm">{t('log.no_data')}</p>
          )}
        </div>
      </div>

      {/* Mood Chart */}
      <div className="glass-effect rounded-2xl p-6">
        <h3 className="text-lg font-medium text-text mb-4">{t('log.mood_chart_title')}</h3>
        <ResponsiveContainer width="100%" height={300} {...({} as any)}>
          <LineChart 
            data={logData}
            margin={{ top: 5, right: 20, left: -20, bottom: 45 }}
          >
            <CartesianGrid />
            <XAxis 
              dataKey="date" 
              tickFormatter={formatDate}
              interval="preserveStartEnd"
              height={60}
              tick={({ x, y, payload }: any) => {
                const entry = logData.find(d => d.date === payload.value);
                const avgMood = entry?.averageMood;
                return (
                  <g transform={`translate(${x},${y})`}>
                    <text x={0} y={0} dy={16} textAnchor="middle" fill="#567194" fontSize={12}>
                      {formatDate(payload.value)}
                    </text>
                    <text x={0} y={0} dy={32} textAnchor="middle" fontSize={16}>
                      {getWeatherIcon(payload.value)}
                    </text>
                    {avgMood && (
                      <text x={0} y={0} dy={48} textAnchor="middle" fontSize={12} fill={getMoodColor(avgMood)}>
                        {avgMood}
                      </text>
                    )}
                    {entry?.hasPanicAttack && (
                        <text x={0} y={0} dy={64} textAnchor="middle" fontSize={16}>
                          ⚡️
                        </text>
                    )}
                    {entry?.diaryText && (
                        <text x={0} y={0} dy={80} textAnchor="middle" fontSize={16}>
                          📝
                        </text>
                    )}
                  </g>
                )
              }}
            />
            <YAxis 
              domain={[1, 5]}
            />
            <Tooltip 
              labelFormatter={(value) => `${t('log.chart.date_label')}: ${formatDate(value as string)}`}
              formatter={(value, name, props: { payload: LogData }) => {
                const entry = logData.find(d => d.date === props.payload.date);
                const avgMood = entry?.averageMood;
                return avgMood === null ? [t('log.chart.no_record'), t('log.chart.mood_label')] : [`${t('log.chart.average')}: ${avgMood}`, t('log.chart.mood_label')];
              }}
            />
            <Line 
              type="monotone" 
              dataKey="averageMood"
              dot={CustomDot}
              connectNulls
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
          </div>
    )
  }

  const formatRecoveryTime = (time: number | null) => {
    if (time === null) return '-';
    switch (time) {
      case 5: return t('panic.recovery_time_5');
      case 15: return t('panic.recovery_time_15');
      case 30: return t('panic.recovery_time_30');
      case 60: return t('panic.recovery_time_60');
      case 120: return t('panic.recovery_time_120');
      case 121: return t('panic.recovery_time_more');
      default: return `${time} min`;
    }
  }

  // 日ごとの呼吸トレーニング合計時間（秒）を取得
  const getBreathingTotalTime = (date: string) => {
    let total = 0;
    const log = logData.find(l => l.date === date);
    if (log && log.breathingSessions && Array.isArray(log.breathingSessions)) {
      total += log.breathingSessions.reduce((sum, s) => sum + (s.duration || 0), 0);
    }
    return total;
  };

  const renderList = () => (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="p-2 sm:p-4">
    <div className="space-y-2 sm:space-y-4">
      {logData.slice().reverse().map((log, index) => {
        // 呼吸トレーニング合計時間（mm:SS）
        const breathingTotalSec = getBreathingTotalTime(log.date);
        // ホーム・トレーニング両方の気分入力があれば表示
        const shouldShowMood = log.moods.length > 0;
        const hasActivity = breathingTotalSec > 0 || shouldShowMood || log.gratitude || log.hasPanicAttack;
        if (!hasActivity) return null;

        return (
              <div key={index} className="p-2 sm:p-4 rounded-lg bg-background-light border border-border-color">
                <h4 className="font-semibold mb-1 sm:mb-2 flex justify-between items-center">
                  <span className="text-[10px] sm:text-sm text-gray-700">{formatDate(log.date)}</span>
                  <div className="flex items-center space-x-1 sm:space-x-3">
                    {/* 呼吸トレーニング合計時間表示 ＃TODO: 後で戻す*/}
                    <span className="flex items-center gap-1 text-blue-500 text-[10px] sm:text-xs font-semibold">
                      🧘‍♀️ {String(Math.floor(breathingTotalSec / 60)).padStart(2, '0')}:{String(breathingTotalSec % 60).padStart(2, '0')}
                    </span>
                    {log.averageMood !== null && (
                  <div className="flex items-center space-x-1">
                    <div 
                      className="w-2 h-2 sm:w-3 sm:h-3 rounded-full"
                          style={{ 
                            backgroundColor: getMoodColor(log.averageMood) 
                          }}
                    />
                        <span className="text-[10px] sm:text-sm text-text/70">
                          {log.averageMood}
                        </span>
                    </div>
                    )}
                    {log.gratitude && <span className="text-[10px] sm:text-xs">📝</span>}
                    {log.hasPanicAttack && <span className="text-[10px] sm:text-xs">⚡️</span>}
                  </div>
                </h4>
                
                <div className="space-y-1 sm:space-y-3 text-[10px] sm:text-sm text-text/80">
                  {shouldShowMood && log.moods.map((moodEntry, moodIndex) => (
                    <div key={moodIndex} className="flex items-center gap-1 sm:gap-3">
                      <div 
                        className="w-3 h-3 sm:w-4 sm:h-4 rounded-full flex-shrink-0"
                        style={{ backgroundColor: getMoodColor(moodEntry.score) }}
                      />
                      <span
                        className="text-[10px] sm:text-sm"
                        dangerouslySetInnerHTML={{
                          __html: t('log.list.mood_at', { time: moodEntry.time }).replace(moodEntry.time, `<span class=\"text-blue-500 font-medium\">${moodEntry.time}</span>`)
                        }}
                      />
                      <span className="ml-1 text-[8px] sm:text-xs text-gray-500">({t(moodEntry.source === 'training' ? 'log.list.source_training' : 'log.list.source_home')})</span>
                    </div>
                  ))}
                  {log.diaryText && (
                    <div 
                      onClick={() => setSelectedDiary({ date: formatDate(log.date), text: log.diaryText! })}
                      className="cursor-pointer flex items-center gap-1 sm:gap-2 pt-1 sm:pt-2 text-[10px] sm:text-sm"
                    >
                      <span>{t('log.list.diary_entry')}</span>
                      <MessageCircle size={10} className="text-green-500 sm:w-4 sm:h-4" />
                    </div>
                  )}
                  {log.hasPanicAttack && (
                    <div className="flex items-center gap-1 sm:gap-2 text-red-500 pt-1 sm:pt-2 text-[10px] sm:text-sm">
                      <span>{t('log.list.panic_attack_logged')}</span>
                      <AlertTriangle size={10} className="sm:w-4 sm:h-4" />
                    </div>
                  )}
                </div>
            </div>
        )
      })}
    </div>
      </motion.div>
    )

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/20 via-background to-secondary/20">
      <Header />
      <div className="container mx-auto px-4 py-8">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-light text-text mb-6 -mt-4">{t('log.title')}</h1>
          
          {/* Tab Navigation */}
          <div className="flex bg-gray-100 rounded-full p-1 max-w-xs mx-auto mb-6">
            <button
              onClick={() => setActiveTab('chart')}
              className={`flex-1 py-2 px-4 rounded-full text-sm font-medium transition-all ${
                activeTab === 'chart'
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-text/60'
              }`}
            >
              {t('log.graph_tab')}
            </button>
            <button
              onClick={() => setActiveTab('list')}
              className={`flex-1 py-2 px-4 rounded-full text-sm font-medium transition-all ${
                activeTab === 'list'
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-text/60'
              }`}
            >
              {t('log.list_tab')}
            </button>
        </div>

          {/* Time Range Selector */}
        <div className="flex justify-center space-x-2 mb-4">
            <button
              onClick={() => setTimeRange('30d')}
              className={`px-4 py-2 text-sm rounded-full transition-colors duration-200 ${timeRange === '30d' ? 'bg-primary text-white shadow-md' : 'bg-gray-200 text-gray-600 hover:bg-gray-300'}`}
            >
              {t('log.30_days')}
            </button>
            <button
              onClick={() => setTimeRange('90d')}
              disabled={!user}
              className={`px-4 py-2 text-sm rounded-full transition-colors duration-200 ${
                timeRange === '90d' ? 'bg-primary text-white shadow-md' : 
                !user ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
              }`}
            >
              {t('log.90_days')}
            </button>
              <button
              onClick={() => setTimeRange('all')}
              disabled={!user}
              className={`px-4 py-2 text-sm rounded-full transition-colors duration-200 ${
                timeRange === 'all' ? 'bg-primary text-white shadow-md' : 
                !user ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
                }`}
              >
              {t('log.all_time')}
              </button>
          </div>
          
          {/* Login notice for non-logged in users */}
          {!user && (
            <p className="text-sm text-gray-500 mb-6">
              {t('log.login_required_for_extended_history')}
            </p>
          )}
        </div>
        
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.3 }}
        >
          {activeTab === 'chart' && renderChart()}
          {activeTab === 'list' && renderList()}
        </motion.div>
      </div>
      
      {selectedDiary && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/30 backdrop-blur-sm flex justify-center items-center p-4 z-50"
          onClick={() => setSelectedDiary(null)}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="bg-white rounded-2xl shadow-lg p-6 w-full max-w-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-text">{t('log.list.diary_for_date', { date: selectedDiary.date })}</h3>
              <button
                onClick={() => setSelectedDiary(null)}
                className="p-1 rounded-full hover:bg-gray-200 transition-colors"
              >
                <span style={{ color: '#52525b' }}>
                  <X size={20}/>
                </span>
              </button>
            </div>
            <div className="text-text/80 whitespace-pre-wrap max-h-[60vh] overflow-y-auto">
              {selectedDiary.text.split('\n').map((line, index) => {
                // 時刻のパターン（[HH:MM]）を検出して青色に変更
                const timePattern = /^\[(\d{1,2}:\d{2})\]/;
                const match = line.match(timePattern);
                
                if (match) {
                  const time = match[1];
                  const restOfLine = line.replace(timePattern, '');
                  return (
                    <div key={index}>
                      <span className="text-blue-500 font-medium">[{time}]</span>
                      {restOfLine}
                    </div>
                  );
                }
                
                return <div key={index}>{line}</div>;
              })}
      </div>
          </motion.div>
        </motion.div>
      )}

    </div>
  );
}
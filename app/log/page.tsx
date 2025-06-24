'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Calendar, TrendingUp, Heart, Brain, MessageCircle, AlertTriangle, X, User } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceDot } from 'recharts'
import { useSupabase } from '../providers/SupabaseProvider'
import { Header } from '../components/Header'
import { useLanguage } from '../providers/LanguageProvider'
import { BackButton } from '../components/BackButton'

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
}

interface PanicLog {
  id: string
  created_at: string
  had_attack: boolean
  attack_strength: number | null
  took_medication: boolean | null
  recovery_time: number | null
}

export default function LogPage() {
  const { supabase, user } = useSupabase()
  const { t, language } = useLanguage()
  const [activeTab, setActiveTab] = useState<'chart' | 'list' | 'chat'>('chart')
  const [logData, setLogData] = useState<LogData[]>([])
  const [panicLogs, setPanicLogs] = useState<PanicLog[]>([])
  const [chatSessions, setChatSessions] = useState<any[]>([])
  const [selectedChatSession, setSelectedChatSession] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [timeRange, setTimeRange] = useState<'30d' | '90d' | 'all'>('all')
  const [selectedDiary, setSelectedDiary] = useState<{ date: string; text: string } | null>(null)
  const [stats, setStats] = useState({
    averageMood: 0,
    streakDays: 0,
    totalGratitude: 0,
  })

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

  const getLocalDateString = (d: Date | string): string => {
    const date = new Date(d);
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  useEffect(() => {
    fetchLogData()
  }, [timeRange])

  // localStorageからデータを取得するヘルパー関数
  const getLocalStorageData = () => {
    const days = timeRange === '30d' ? 30 : (timeRange === '90d' ? 90 : 365)
    const today = new Date()
    const localMoodLogs: any[] = []
    const localGratitudeLogs: any[] = []
    
    for (let i = 0; i < days; i++) {
      const date = new Date(today)
      date.setDate(today.getDate() - i)
      const dateStr = getLocalDateString(date);
      
      // ホーム画面の気分データを取得
      const homeMoodValue = localStorage.getItem(`mood_${dateStr}`)
      const homeMoodTime = localStorage.getItem(`mood_time_${dateStr}`)
      if (homeMoodValue && homeMoodTime) {
        localMoodLogs.push({
          date: dateStr,
          score: parseInt(homeMoodValue, 10),
          user_id: localStorage.getItem('userId') || 'local',
          created_at: homeMoodTime,
          source: 'home'
        })
      }
      
      // トレーニング画面の気分データを取得（配列として保存されている）
      const trainingMoodsRaw = localStorage.getItem(`training_mood_${dateStr}`)
      if (trainingMoodsRaw) {
        try {
          const trainingMoods = JSON.parse(trainingMoodsRaw)
          if (Array.isArray(trainingMoods)) {
            trainingMoods.forEach(log => {
              if (!log.date) {
                log.date = dateStr;
              }
              localMoodLogs.push(log)
            })
          }
        } catch (e) {
          console.error('Failed to parse training moods for', dateStr, e)
        }
      }
      
      // 感謝データを取得
      const gratitudeKey = `gratitude_${dateStr}`
      const gratitudeValue = localStorage.getItem(gratitudeKey)
      if (gratitudeValue) {
        localGratitudeLogs.push({
          date: dateStr,
          text: gratitudeValue,
          user_id: 'local'
        })
      }
    }
    
    return { moodLogs: localMoodLogs, gratitudeLogs: localGratitudeLogs }
  }

  const fetchLogData = async () => {
    setLoading(true)
    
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
      let moodLogs: any[] = []
      let gratitudeLogs: any[] = []
      let trainingCounts: {[date: string]: number} = {}

      const userId = user ? user.id : localStorage.getItem('userId') || 'anonymous'

      if (userId && userId !== 'anonymous') {
        const createQuery = (table: string) => {
          let query = supabase.from(table).select('*').eq('user_id', userId)
          const dateColumn = table === 'panic_attack_logs' ? 'created_at' : 'date';
          if (fromDate) {
            query = query.gte(dateColumn, fromDate)
          }
          return query.order(dateColumn, { ascending: true })
        }

        const { data: moodData } = await createQuery('mood_logs')
        const { data: gratitudeData } = await createQuery('gratitude_logs')
        const { data: panicData } = await createQuery('panic_attack_logs')
        
        // チャットセッションを取得
        const { data: chatData } = await supabase
          .from('chat_logs')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
        
        moodLogs = moodData || []
        gratitudeLogs = gratitudeData || []
        supabasePanicLogs = (panicData as PanicLog[]) || []

        // チャットセッションを整理
        if (chatData) {
          const sessionMap = new Map()
          chatData.forEach(log => {
            if (!sessionMap.has(log.session_id)) {
              sessionMap.set(log.session_id, {
                session_id: log.session_id,
                first_message: log.created_at,
                last_message: log.created_at,
                message_count: 0,
                messages: []
              })
            }
            const session = sessionMap.get(log.session_id)
            session.message_count++
            session.messages.push(log)
            if (new Date(log.created_at) < new Date(session.first_message)) {
              session.first_message = log.created_at
            }
            if (new Date(log.created_at) > new Date(session.last_message)) {
              session.last_message = log.created_at
            }
          })
          setChatSessions(Array.from(sessionMap.values()))
        }
      }

      // ローカルストレージからのチャットログも取得
      try {
        const localChatData = localStorage.getItem('chat_logs')
        if (localChatData) {
          const localChatLogs = JSON.parse(localChatData)
          const localSessionMap = new Map()
          localChatLogs.forEach((log: any) => {
            if (!localSessionMap.has(log.session_id)) {
              localSessionMap.set(log.session_id, {
                session_id: log.session_id,
                first_message: log.created_at,
                last_message: log.created_at,
                message_count: 0,
                messages: [],
                is_local: true
              })
            }
            const session = localSessionMap.get(log.session_id)
            session.message_count++
            session.messages.push(log)
            if (new Date(log.created_at) < new Date(session.first_message)) {
              session.first_message = log.created_at
            }
            if (new Date(log.created_at) > new Date(session.last_message)) {
              session.last_message = log.created_at
            }
          })
          const localSessions = Array.from(localSessionMap.values())
          setChatSessions(prev => [...prev, ...localSessions])
        }
      } catch (error) {
        console.error("Failed to parse local chat logs:", error);
      }

      // ローカルストレージからデータを取得
      const { moodLogs: localMoodLogs, gratitudeLogs: localGratitudeLogs } = getLocalStorageData()
      
      // データを統合
      const allMoodLogs = [...moodLogs, ...localMoodLogs]
      const allGratitudeLogs = [...gratitudeLogs, ...localGratitudeLogs]
      const allPanicLogs = [...supabasePanicLogs, ...localPanicLogs]

      // 日付ごとにデータを整理
      const dataMap = new Map<string, LogData>()
      
      // 気分データを処理
      allMoodLogs.forEach(log => {
        const date = log.date ? getLocalDateString(log.date) : getLocalDateString(log.created_at);
        if (!dataMap.has(date)) {
          dataMap.set(date, {
            date,
            moods: [],
            latestMood: null,
            averageMood: null,
            gratitude: false,
            hasPanicAttack: false
      })
      }
        const dayData = dataMap.get(date)!
        dayData.moods.push({
          score: log.score,
          time: log.created_at ? new Date(log.created_at).toLocaleTimeString(getLocaleString(language), { hour: 'numeric', minute: '2-digit', hour12: true }) : '',
          source: log.source || 'home'
        })
      })

      // 感謝データを処理
      allGratitudeLogs.forEach(log => {
        const date = log.date ? getLocalDateString(log.date) : getLocalDateString(log.created_at);
        if (!dataMap.has(date)) {
          dataMap.set(date, {
            date,
            moods: [],
            latestMood: null,
            averageMood: null,
            gratitude: false,
            hasPanicAttack: false
          })
        }
        const dayData = dataMap.get(date)!
        dayData.gratitude = true
        dayData.diaryText = log.text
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
              hasPanicAttack: false
            })
          }
          const dayData = dataMap.get(date)!
          dayData.hasPanicAttack = true
        }
      })

      // データを配列に変換し、日付順にソート(昇順)
      const sortedData = Array.from(dataMap.values()).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      
      // 各日の最新気分と平均気分を設定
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
        }
      })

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
        let currentDate = new Date();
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

  const CustomDot = (props: any) => {
    const { cx, cy, payload, index } = props;
    const logData = props.data || [];
    
    // 5日ごとにドットを表示（最初と最後は必ず表示）
    if (index % 5 !== 0 && index !== 0 && index !== logData.length - 1) {
      return null
    }

    const mood = payload.averageMood
    if (mood === null) {
      return null
    }
    
    const color = getMoodColor(mood)

    return (
      <circle
        key={`dot-${index}`}
        cx={cx}
        cy={cy}
        r={5}
        fill={color}
        stroke="#fff"
        strokeWidth={2}
      />
    )
  }

  const renderChart = () => (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-3 gap-4">
        <div className="glass-effect rounded-2xl p-4 text-center">
          <div className="text-blue-500 mx-auto mb-2 flex justify-center"><TrendingUp size={24} /></div>
          <p className="text-2xl font-bold text-text">{stats.averageMood}</p>
          <p className="text-sm text-text/70">{t('log.average_mood')}</p>
        </div>
        <div className="glass-effect rounded-2xl p-4 text-center">
          <div className="text-green-500 mx-auto mb-2 flex justify-center"><Calendar size={24} /></div>
          <p className="text-2xl font-bold text-text">{stats.streakDays}</p>
          <p className="text-sm text-text/70">{t('log.streak_days')}</p>
        </div>
        <div className="glass-effect rounded-2xl p-4 text-center">
          <div className="text-purple-500 mx-auto mb-2 flex justify-center"><Brain size={24} /></div>
          <p className="text-2xl font-bold text-text">{stats.totalGratitude}</p>
          <p className="text-sm text-text/70">{t('log.training')}</p>
        </div>
      </div>

      {/* Panic Attack Logs List */}
      <div className="bg-pink-50 rounded-2xl p-6">
        <h3 className="text-lg font-medium text-text mb-4">{t('panic.log_list_title')}</h3>
        <div className="space-y-2 max-h-40 overflow-y-auto pr-2">
          {panicLogs.filter(log => log.had_attack).length > 0 ? (
            panicLogs.filter(log => log.had_attack).slice().reverse().map(log => (
              <div key={log.id} className="p-3 bg-white/20 rounded-lg text-sm flex items-center justify-between gap-4">
                <div className="font-semibold text-text whitespace-nowrap">
                  {new Date(log.created_at).toLocaleDateString(getLocaleString(language), { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <div>
                    <span className="text-text/70">{t('panic.log_strength')}: </span>
                    <span className="font-bold text-base">{log.attack_strength || '-'}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-text/70">{t('panic.log_medication')}:</span>
                    <span className="font-bold">{log.took_medication ? '💊' : '－'}</span>
                  </div>
                  <div>
                    <span className="text-text/70">{t('panic.log_recovery')}: </span>
                    <span className="font-bold">{formatRecoveryTime(log.recovery_time)}</span>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <p className="text-text/70 text-center py-4">{t('log.no_data')}</p>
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
              labelFormatter={(value) => `日付: ${formatDate(value as string)}`}
              formatter={(value, name, props: any) => {
                const entry = logData.find(d => d.date === props.payload.date);
                const avgMood = entry?.averageMood;
                return avgMood === null ? ['記録なし', '気分'] : [`平均: ${avgMood}`, '気分'];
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

  const renderList = () => (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="p-4 sm:p-6">
    <div className="space-y-4">
      {logData.slice().reverse().map((log, index) => {
            const hasActivity = log.moods.length > 0 || log.gratitude || log.hasPanicAttack
        if (!hasActivity) return null

        return (
              <div key={index} className="p-4 rounded-lg bg-background-light border border-border-color">
                <h4 className="font-semibold mb-2 flex justify-between items-center">
                  <span>{formatDate(log.date)}</span>
              <div className="flex items-center space-x-3">
                    {log.averageMood !== null && (
                  <div className="flex items-center space-x-1">
                    <div 
                      className="w-3 h-3 rounded-full"
                          style={{ 
                            backgroundColor: getMoodColor(log.averageMood) 
                          }}
                    />
                        <span className="text-sm text-text/70">
                          {log.averageMood}
                        </span>
                    </div>
                    )}
                    {log.gratitude && <span>📝</span>}
                    {log.hasPanicAttack && <span>⚡️</span>}
                  </div>
                </h4>
                
                <div className="space-y-3 text-sm text-text/80">
                  {log.moods.map((moodEntry, moodIndex) => (
                    <div key={moodIndex} className="flex items-center gap-3">
                       <div 
                        className="w-4 h-4 rounded-full flex-shrink-0"
                        style={{ backgroundColor: getMoodColor(moodEntry.score) }}
                      />
                      <span
                        dangerouslySetInnerHTML={{
                          __html: t('log.list.mood_at', { time: moodEntry.time }).replace(moodEntry.time, `<span class="text-blue-500 font-medium">${moodEntry.time}</span>`)
                        }}
                      />
                      ({t(moodEntry.source === 'training' ? 'log.list.source_training' : 'log.list.source_home')})
              </div>
                  ))}
                  {log.diaryText && (
                    <div 
                      onClick={() => setSelectedDiary({ date: formatDate(log.date), text: log.diaryText! })}
                      className="cursor-pointer flex items-center gap-2 pt-2"
                    >
                      <span>{t('log.list.diary_entry')}</span>
                      <div className="w-4 h-4 text-green-500"><MessageCircle /></div>
                    </div>
                  )}
                  {log.hasPanicAttack && (
                    <div className="flex items-center gap-2 text-red-500 pt-2">
                      <span>{t('log.list.panic_attack_logged')}</span>
                      <div className="w-4 h-4"><AlertTriangle /></div>
                    </div>
                  )}
                </div>
            </div>
        )
      })}
    </div>
      </motion.div>
    )

  // チャットセッションを選択した時の処理
  const selectChatSession = (session: any) => {
    const sortedMessages = session.messages.sort((a: any, b: any) => 
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    )
    setSelectedChatSession(sortedMessages)
  }

  const renderChatHistory = () => (
    <div className="space-y-4">
      {chatSessions.length > 0 ? (
        chatSessions.map((session, index) => (
          <div key={index} className="p-4 rounded-lg bg-background-light border border-border-color">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm text-text/70">
                {new Date(session.first_message).toLocaleDateString(getLocaleString(language))}
              </span>
              <span className="text-xs text-text/50">
                {session.message_count} {t('chat.messages')}
              </span>
            </div>
            <button
              onClick={() => selectChatSession(session)}
              className="w-full text-left p-2 rounded bg-white/50 hover:bg-white/70 transition-colors"
            >
              <div className="text-sm text-text/80 line-clamp-2">
                {session.messages[0]?.content || t('chat.no_content')}
              </div>
            </button>
          </div>
        ))
      ) : (
        <p className="text-text/70 text-center py-8">{t('chat.no_sessions')}</p>
      )}
      
      {selectedChatSession.length > 0 && (
        <div className="mt-6 p-4 rounded-lg bg-background-light border border-border-color">
          <div className="flex justify-between items-center mb-4">
            <h4 className="font-semibold">{t('chat.session_details')}</h4>
            <button
              onClick={() => setSelectedChatSession([])}
              className="p-1 rounded hover:bg-white/20"
            >
              <X size={16} />
            </button>
          </div>
          <div className="space-y-3 max-h-60 overflow-y-auto">
            {selectedChatSession.map((message, index) => (
              <div key={index} className={`p-3 rounded-lg ${
                message.role === 'user' ? 'bg-blue-100 ml-4' : 'bg-gray-100 mr-4'
              }`}>
                <div className="text-xs text-text/50 mb-1">
                  {message.role === 'user' ? t('chat.user') : t('chat.assistant')}
                </div>
                <div className="text-sm text-text/80">
                  {message.content}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      </div>
    )

  return (
    <div className="bg-background text-text min-h-screen">
      <Header />
      <BackButton />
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
            <button
              onClick={() => setActiveTab('chat')}
              className={`flex-1 py-2 px-4 rounded-full text-sm font-medium transition-all ${
                activeTab === 'chat'
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-text/60'
              }`}
            >
              {t('chat.sessions.title')}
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
          {activeTab === 'chat' && renderChatHistory()}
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
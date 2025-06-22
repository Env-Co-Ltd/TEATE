'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Calendar, TrendingUp, Heart, Brain, MessageCircle, AlertTriangle } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceDot } from 'recharts'
import { useSupabase } from '../providers/SupabaseProvider'
import { Header } from '../components/Header'
import { useLanguage } from '../providers/LanguageProvider'

interface LogData {
  date: string
  mood: number | null
  gratitude: boolean
  hasPanicAttack: boolean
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
  const [activeTab, setActiveTab] = useState<'chart' | 'list'>('chart')
  const [logData, setLogData] = useState<LogData[]>([])
  const [panicLogs, setPanicLogs] = useState<PanicLog[]>([])
  const [loading, setLoading] = useState(true)
  const [timeRange, setTimeRange] = useState<'30d' | '90d' | 'all'>('30d')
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

  useEffect(() => {
    fetchLogData()
  }, [timeRange])

  const fetchLogData = async () => {
    setLoading(true)
    
    let fromDate: string | undefined = undefined
    if (timeRange !== 'all') {
      const date = new Date()
      const days = timeRange === '30d' ? 30 : 90
      date.setDate(date.getDate() - days)
      fromDate = date.toISOString().split('T')[0]
    }
    
    try {
      // ローカルストレージから発作ログを取得
      let localPanicLogs: PanicLog[] = []
      try {
        const localData = localStorage.getItem('panic_attack_logs');
        if (localData) {
          localPanicLogs = JSON.parse(localData);
          if (fromDate) {
            localPanicLogs = localPanicLogs.filter(log => new Date(log.created_at) >= new Date(fromDate));
          }
        }
      } catch (error) {
        console.error("Failed to parse local panic logs:", error);
      }
      
      let supabasePanicLogs: PanicLog[] = []
      let moodLogs: any[] = []
      let gratitudeLogs: any[] = []

      if (user) {
        const createQuery = (table: string) => {
          let query = supabase.from(table).select('*').eq('user_id', user.id)
          const dateColumn = table === 'panic_attack_logs' ? 'created_at' : 'date';
          if (fromDate) {
            query = query.gte(dateColumn, fromDate)
          }
          return query.order(dateColumn, { ascending: true })
        }

        const { data: moodData } = await createQuery('mood_logs')
        const { data: gratitudeData } = await createQuery('gratitude_logs')
        const { data: panicData } = await createQuery('panic_attack_logs')
        
        moodLogs = moodData || []
        gratitudeLogs = gratitudeData || []
        supabasePanicLogs = (panicData as PanicLog[]) || []
      } else {
        // ログインしていない場合：ダミーの気分・トレーニングデータを生成
        const days = timeRange === '30d' ? 30 : (timeRange === '90d' ? 90 : 30);
        const today = new Date();

        moodLogs = Array.from({ length: days }, (_, i) => {
          const date = new Date(today);
          date.setDate(today.getDate() - (days - 1 - i));
          
          // 必ず今日の記録は作成し、他はランダム
          const shouldLog = (i === days - 1) || Math.random() > 0.3;

          return {
            date: date.toISOString().split('T')[0],
            score: shouldLog ? Math.floor(Math.random() * 10) + 1 : null,
          };
        }).filter(log => log.score !== null);
        
        // 気分記録がある日のうち、30%の確率でトレーニング記録もあることにする
        gratitudeLogs = moodLogs.map(log => {
          // 今日の記録には必ずトレーニング記録も付ける
          if (new Date(log.date).toDateString() === today.toDateString()) {
            return { date: log.date };
          }
          // 他の日はランダム
          return Math.random() > 0.7 ? { date: log.date } : null;
        }).filter((log): log is { date: string } => log !== null);
      }
      
      const allPanicLogs = [...supabasePanicLogs, ...localPanicLogs];
      setPanicLogs(allPanicLogs);


      // Combine data
      let dateRange: string[] = []
      if (timeRange === 'all') {
        const allDates = new Set([
          ...moodLogs.map(l => l.date),
          ...gratitudeLogs.map(l => l.date),
          ...allPanicLogs.map(l => new Date(l.created_at).toISOString().split('T')[0])
        ]);
        dateRange = Array.from(allDates).sort();
      } else {
        const days = timeRange === '30d' ? 30 : 90
        dateRange = Array.from({ length: days }, (_, i) => {
        const date = new Date()
          date.setDate(date.getDate() - (days - 1 - i))
        return date.toISOString().split('T')[0]
      })
      }

      const combinedData: LogData[] = dateRange.map(date => {
        const moodLog = moodLogs?.find(log => log.date === date)
        const gratitudeLog = gratitudeLogs?.find(log => log.date === date)
        const hasPanicAttack = allPanicLogs.some(log => new Date(log.created_at).toISOString().split('T')[0] === date && log.had_attack)

        // 気分データを5段階に変換（1-10 → 1-5）、データがない場合はnull
        let convertedMood: number | null = null
        if (moodLog?.score) {
          if (moodLog.score <= 2) convertedMood = 1
          else if (moodLog.score <= 4) convertedMood = 2
          else if (moodLog.score <= 6) convertedMood = 3
          else if (moodLog.score <= 8) convertedMood = 4
          else convertedMood = 5
        }

        return {
          date,
          mood: convertedMood,
          gratitude: !!gratitudeLog,
          hasPanicAttack
        }
      })

      setLogData(combinedData)

      // Calculate stats (using all available data for stats)
      let allMoodLogs: any[] = []
      let allGratitudeLogs: any[] = []

      if (user) {
        const { data: moodData } = await supabase.from('mood_logs').select('*').eq('user_id', user.id)
        allMoodLogs = moodData || []
        const { data: gratitudeData } = await supabase.from('gratitude_logs').select('*').eq('user_id', user.id)
        allGratitudeLogs = gratitudeData || []
      } else {
        // ログインしていない場合は、生成したダミーデータを統計にも使用する
        allMoodLogs = moodLogs
        allGratitudeLogs = gratitudeLogs
      }
            
      const averageMood = allMoodLogs?.length 
        ? allMoodLogs.reduce((sum, log) => sum + log.score, 0) / allMoodLogs.length 
        : 0
      const totalGratitude = allGratitudeLogs?.length || 0

      // Calculate streak based on combined data of the selected range
      let streakDays = 0;
      if (combinedData.length > 0) {
        const lastLog = combinedData[combinedData.length - 1];
        // `T00:00:00` を追加してローカルタイムゾーンとして解釈させる
        const lastLogDate = new Date(lastLog.date + 'T00:00:00'); 
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // 最新の記録が今日のもので、かつ活動がある場合のみストリークを計算
        if (lastLogDate.getTime() === today.getTime() && (lastLog.mood || lastLog.gratitude)) {
          streakDays = 1;
          // 2番目に新しい記録から遡ってチェック
          for (let i = combinedData.length - 2; i >= 0; i--) {
            const currentLog = combinedData[i];
            const previousLogDate = new Date(combinedData[i + 1].date + 'T00:00:00');
            const currentLogDate = new Date(currentLog.date + 'T00:00:00');

            const expectedDate = new Date(previousLogDate);
            expectedDate.setDate(previousLogDate.getDate() - 1);

            // 日付が連続しており、活動があればストリークを増やす
            if (currentLogDate.getTime() === expectedDate.getTime() && (currentLog.mood || currentLog.gratitude)) {
              streakDays++;
        } else {
              // 連続が途切れたら終了
              break;
            }
          }
        }
      }

      setStats({
        averageMood: Math.round(averageMood * 10) / 10,
        streakDays,
        totalGratitude,
      })

    } catch (error) {
      console.error('Error fetching log data:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return `${date.getMonth() + 1}/${date.getDate()}`
  }

  const getMoodColor = (mood: number) => {
    if (mood === 1) return '#2980b9' // blue
    if (mood === 2) return '#3498db' // lighter blue
    if (mood === 3) return '#1abc9c' // green/teal
    if (mood === 4) return '#e67e22' // orange
    return '#e74c3c'  // red
  }

  // 天気アイコンを取得する関数
  const getWeatherIcon = (date: string) => {
    // 日付に基づいてランダムな天気を生成（実際の実装では過去の天気データを使用）
    const day = new Date(date).getDate()
    const weatherTypes = ['☀️', '⛅', '☁️', '🌧️', '🌤️']
    const index = day % weatherTypes.length
    return weatherTypes[index]
  }

  const renderChart = () => (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-3 gap-4">
        <div className="glass-effect rounded-2xl p-4 text-center">
          <TrendingUp className="w-6 h-6 text-green-500 mx-auto mb-2" />
          <p className="text-2xl font-bold text-text">{stats.averageMood}</p>
          <p className="text-sm text-text/70">{t('log.average_mood')}</p>
        </div>
        <div className="glass-effect rounded-2xl p-4 text-center">
          <Calendar className="w-6 h-6 text-blue-500 mx-auto mb-2" />
          <p className="text-2xl font-bold text-text">{stats.streakDays}</p>
          <p className="text-sm text-text/70">{t('log.streak_days')}</p>
        </div>
        <div className="glass-effect rounded-2xl p-4 text-center">
          <Brain className="w-6 h-6 text-red-500 mx-auto mb-2" />
          <p className="text-2xl font-bold text-text">{stats.totalGratitude}</p>
          <p className="text-sm text-text/70">{t('log.training')}</p>
        </div>
      </div>

      {/* Panic Attack Logs List */}
      <div className="glass-effect rounded-2xl p-6">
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
        <ResponsiveContainer width="100%" height={300}>
          <LineChart 
            data={logData}
            margin={{ top: 5, right: 20, left: 0, bottom: 45 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
            <XAxis 
              dataKey="date" 
              tickFormatter={formatDate}
              stroke="#567194"
              fontSize={12}
              interval="preserveStartEnd"
              height={60}
              tick={({ x, y, payload }) => {
                const entry = logData.find(d => d.date === payload.value);
                return (
                  <g transform={`translate(${x},${y})`}>
                    <text x={0} y={0} dy={16} textAnchor="middle" fill="#567194" fontSize={12}>
                      {formatDate(payload.value)}
                    </text>
                    <text x={0} y={0} dy={32} textAnchor="middle" fontSize={16}>
                      {getWeatherIcon(payload.value)}
                    </text>
                    {entry?.hasPanicAttack && (
                        <text x={0} y={0} dy={48} textAnchor="middle" fontSize={16}>
                          💔
                        </text>
                    )}
                  </g>
                )
              }}
            />
            <YAxis 
              domain={[1, 5]}
              stroke="#567194"
              fontSize={12}
            />
            <Tooltip 
              labelFormatter={(value) => `日付: ${formatDate(value as string)}`}
              formatter={(value, name, props) => props.payload.mood === null ? ['記録なし', '気分'] : [`${value}`, '気分']}
            />
            <Line 
              type="monotone" 
              dataKey="mood" 
              stroke="#a6daf4" 
              strokeWidth={3}
              dot={(props) => {
                const { cx, cy, payload } = props;
                if (!payload.mood) return null;
                return (
                  <circle
                    key={payload.date}
                    cx={cx}
                    cy={cy}
                    r={5}
                    fill={getMoodColor(payload.mood)}
                    stroke="white"
                    strokeWidth={2}
                  />
                );
              }}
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
    <div className="space-y-4">
      {logData.slice().reverse().map((log, index) => {
        const hasActivity = log.mood !== null || log.gratitude || log.hasPanicAttack
        if (!hasActivity) return null
        
        const dailyPanicLogs = panicLogs.filter(pLog => new Date(pLog.created_at).toISOString().split('T')[0] === log.date && pLog.had_attack);

        return (
          <motion.div
            key={log.date}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="glass-effect rounded-2xl p-4"
          >
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-medium text-text">
                {new Date(log.date + 'T00:00:00').toLocaleDateString(getLocaleString(language), {
                  month: 'long',
                  day: 'numeric',
                  weekday: 'short'
                })}
              </h4>
              <div className="flex items-center space-x-3">
                {log.mood !== null && (
                  <div className="flex items-center space-x-1">
                    <div 
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: getMoodColor(log.mood) }}
                    />
                    <span className="text-sm text-text/70">{log.mood}</span>
                  </div>
                )}
                {log.hasPanicAttack && (
                    <span className="text-xl">💔</span>
                )}
              </div>
            </div>
            
            <div className="space-y-2 text-sm text-text/80">
              {log.mood !== null && (
                <div className="flex items-center gap-4">
                  <span>{t('log.list.mood')}: {log.mood}/5</span>
                  {log.gratitude && (
                    <div className="flex items-center space-x-1 text-xs text-blue-500">
                      <MessageCircle className="w-4 h-4" />
                      <span>{t('log.training')}</span>
                    </div>
                  )}
                </div>
              )}
              {dailyPanicLogs.length > 0 && (
                <div className="pt-2">
                  {dailyPanicLogs.map(pLog => (
                    <div key={pLog.id} className="text-xs flex items-center gap-3 pl-2 py-1 border-l-2 border-red-400/50">
                      <div className="flex items-center space-x-4 text-xs text-text/80 mt-1 pl-5">
                        <div className="flex items-center">
                          <span className="font-semibold mr-1">{t('log.panic.force')}:</span>
                          <span>{pLog.attack_strength || '-'}</span>
                        </div>
                        <div className="flex items-center">
                          <span className="font-semibold mr-1">{t('log.panic.medication')}:</span>
                          <span>{pLog.took_medication ? '💊' : '—'}</span>
                        </div>
                        <div className="flex items-center">
                          <span className="font-semibold mr-1">{t('log.panic.recovery_time')}:</span>
                          <span>{formatRecoveryTime(pLog.recovery_time)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )
      })}
    </div>
  )

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/20 via-background to-secondary/20 pb-20">
        <div className="container mx-auto px-4 py-6">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-primary/20 rounded w-1/3 mx-auto"></div>
            <div className="grid grid-cols-2 gap-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-20 bg-primary/20 rounded-2xl"></div>
              ))}
            </div>
            <div className="h-64 bg-primary/20 rounded-2xl"></div>
          </div>
        </div>

      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'linear-gradient(135deg, rgba(166, 218, 244, 0.15) 0%, rgba(241, 191, 255, 0.15) 100%)' }}>
      {/* ヘッダー */}
      <Header />
      
      {/* メインコンテンツ */}
      <div className="flex-1 flex justify-center items-start" style={{ paddingLeft: '5%', paddingRight: '5%' }}>
        <div className="w-full max-w-2xl py-6 pb-20" style={{ margin: '0 auto' }}>
        {/* Header */}
        <div className="text-center mb-6">
          <h1 className="text-2xl font-light text-text mb-4">{t('log.title')}</h1>
          
          {/* Tab Navigation */}
          <div className="flex bg-gray-100 rounded-full p-1 max-w-xs mx-auto">
            <button
              onClick={() => setActiveTab('chart')}
              className={`flex-1 py-2 px-4 rounded-full text-sm font-medium transition-all ${
                activeTab === 'chart'
                  ? 'bg-white text-text shadow-sm'
                  : 'text-text/60'
              }`}
            >
              {t('log.graph_tab')}
            </button>
            <button
              onClick={() => setActiveTab('list')}
              className={`flex-1 py-2 px-4 rounded-full text-sm font-medium transition-all ${
                activeTab === 'list'
                  ? 'bg-white text-text shadow-sm'
                  : 'text-text/60'
              }`}
            >
              {t('log.list_tab')}
            </button>
          </div>
        </div>

        {/* 期間選択 */}
        <div className="flex justify-center space-x-2 mb-4">
          {(['30d', '90d', 'all'] as const).map((range) => {
            const isGuest = !user
            const isDisabled = isGuest && (range === '90d' || range === 'all')

            return (
              <button
                key={range}
                onClick={() => !isDisabled && setTimeRange(range)}
                className={`px-3 py-1 text-sm rounded-full transition-colors ${
                  isDisabled
                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                    : timeRange === range
                    ? 'bg-primary text-white'
                    : 'bg-gray-200 text-text/60 hover:bg-gray-300'
                }`}
                disabled={isDisabled}
              >
                {t(`log.duration.${range.replace('d', '')}` as 'log.duration.30' | 'log.duration.90' | 'log.duration.all')}
              </button>
            )
          })}
        </div>
        
        {/* ログイン促進メッセージ */}
        {!user && (
          <div className="text-center text-xs text-text/60 mb-6">
            <p>{t('log.login_prompt')}</p>
          </div>
        )}

        {/* Content */}
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3 }}
        >
          {activeTab === 'chart' ? renderChart() : renderList()}
        </motion.div>
      </div>
      </div>
    </div>
  )
}
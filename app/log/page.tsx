'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Calendar, TrendingUp, Heart, Brain, MessageCircle, AlertTriangle, X } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceDot } from 'recharts'
import { useSupabase } from '../providers/SupabaseProvider'
import { Header } from '../components/Header'
import { useLanguage } from '../providers/LanguageProvider'

interface LogData {
  date: string
  mood: number | null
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
  const [activeTab, setActiveTab] = useState<'chart' | 'list'>('chart')
  const [logData, setLogData] = useState<LogData[]>([])
  const [panicLogs, setPanicLogs] = useState<PanicLog[]>([])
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

  useEffect(() => {
    fetchLogData()
  }, [timeRange])

  // localStorageからデータを取得するヘルパー関数
  const getLocalStorageData = async (trainingCountsRef: {[date: string]: number}) => {
    const days = timeRange === '30d' ? 30 : (timeRange === '90d' ? 90 : 365)
    const today = new Date()
    const localMoodLogs: any[] = []
    const localGratitudeLogs: any[] = []
    
    console.log('Checking localStorage for', days, 'days')
    
    for (let i = 0; i < days; i++) {
      const date = new Date(today)
      date.setDate(today.getDate() - i)
      const dateStr = date.toISOString().split('T')[0]
      
      // ホーム画面の気分データを取得
      const homeMoodValue = localStorage.getItem(`mood_${dateStr}`)
      const homeMoodTime = localStorage.getItem(`mood_time_${dateStr}`)
      
      // トレーニング画面の気分データを取得
      const trainingMoodValue = localStorage.getItem(`training_mood_${dateStr}`)
      const trainingMoodTime = localStorage.getItem(`training_mood_time_${dateStr}`)
      
      if (homeMoodValue || trainingMoodValue) {
        console.log(`Found mood data for ${dateStr}:`, { homeMoodValue, trainingMoodValue })
      }
      
      // ホーム画面のデータを優先、なければトレーニング画面のデータを使用
      let moodValue = homeMoodValue || trainingMoodValue
      let moodTime = homeMoodTime || trainingMoodTime
      let source: 'home' | 'training' = homeMoodValue ? 'home' : 'training'
      
      if (moodValue) {
        localMoodLogs.push({
          date: dateStr,
          score: parseInt(moodValue),
          user_id: 'local',
          created_at: moodTime || new Date(dateStr).toISOString(),
          source: source
        })
        
        // トレーニング回数をカウント
        if (source === 'training') {
          trainingCountsRef[dateStr] = (trainingCountsRef[dateStr] || 0) + 1
        }
      }
      
      // 感謝データを取得
      const gratitudeKey = `gratitude_${dateStr}`
      const gratitudeValue = localStorage.getItem(gratitudeKey)
      if (gratitudeValue) {
        console.log(`Found gratitude data for ${dateStr}:`, gratitudeValue)
        localGratitudeLogs.push({
          date: dateStr,
          text: gratitudeValue,
          user_id: 'local'
        })
      }
    }
    
    console.log('Local moodLogs:', localMoodLogs)
    console.log('Local gratitudeLogs:', localGratitudeLogs)
    
    return { moodLogs: localMoodLogs, gratitudeLogs: localGratitudeLogs }
  }

  const fetchLogData = async () => {
    setLoading(true)
    
    console.log('=== Log Page Debug ===')
    console.log('User:', user)
    console.log('LocalStorage user_id:', localStorage.getItem('user_id'))
    console.log('LocalStorage userId:', localStorage.getItem('userId'))
    console.log('TimeRange:', timeRange)
    
    let fromDate: string | undefined = undefined
    if (timeRange === '30d') {
      const date = new Date()
      date.setDate(date.getDate() - 30)
      fromDate = date.toISOString().split('T')[0]
    } else if (timeRange === '90d') {
      const date = new Date()
      date.setDate(date.getDate() - 90)
      fromDate = date.toISOString().split('T')[0]
    }
    
    console.log('FromDate:', fromDate)
    
    try {
      // ローカルストレージから発作ログを取得
      let localPanicLogs: PanicLog[] = []
      try {
        const localData = localStorage.getItem('panic_attack_logs');
        console.log('Local panic logs data:', localData)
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
      let trainingCounts: {[date: string]: number} = {} // トレーニング回数をカウント

      // ユーザーIDを取得（ログインしていない場合はlocalStorageから）
      const userId = user ? user.id : localStorage.getItem('user_id') || localStorage.getItem('userId') || 'anonymous'

      console.log('Final userId:', userId)
      console.log('Log page - timeRange:', timeRange)
      console.log('Log page - fromDate:', fromDate)

      if (userId && userId !== 'anonymous') {
        console.log('Using Supabase data for user:', userId)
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
        
        console.log('Supabase moodData:', moodData)
        console.log('Supabase gratitudeData:', gratitudeData)
        console.log('Supabase panicData:', panicData)
        
        moodLogs = moodData || []
        gratitudeLogs = gratitudeData || []
        supabasePanicLogs = (panicData as PanicLog[]) || []
      }

      // ローカルストレージからのデータを取得してマージ
      const localData = await getLocalStorageData(trainingCounts)

      const gratitudeMap = new Map(gratitudeLogs.map(log => [log.date, log]))
      localData.gratitudeLogs.forEach(localLog => {
        if (gratitudeMap.has(localLog.date)) {
          // SupabaseとLocalに同じ日付のログがある場合、テキストをマージする
          const supabaseLog = gratitudeMap.get(localLog.date)!
          const supabaseText = supabaseLog.text || ''
          const localText = localLog.text || ''

          // ローカルのテキストがSupabaseのテキストに含まれていない場合のみ追記
          if (localText && !supabaseText.includes(localText)) {
            supabaseLog.text = supabaseText ? `${supabaseText}\n\n${localText}` : localText
          }
        } else {
          // Localにしかログがない場合は追加
          gratitudeMap.set(localLog.date, localLog)
        }
      })
      gratitudeLogs = Array.from(gratitudeMap.values())

      const moodMap = new Map(moodLogs.map(log => [log.date, log]))
      localData.moodLogs.forEach(localLog => {
        if (!moodMap.has(localLog.date)) {
          moodMap.set(localLog.date, localLog)
        }
      })
      moodLogs = Array.from(moodMap.values())

      const panicMap = new Map(supabasePanicLogs.map(log => [log.id, log]))
      try {
        const localPanicData = localStorage.getItem('panic_attack_logs');
        if (localPanicData) {
          const parsedLocalPanicLogs = JSON.parse(localPanicData);
          if (Array.isArray(parsedLocalPanicLogs)) {
            let filteredLogs = parsedLocalPanicLogs;
            if (fromDate) {
                const finalFromDate = fromDate;
                filteredLogs = parsedLocalPanicLogs.filter(log => new Date(log.created_at) >= new Date(finalFromDate));
            }
            filteredLogs.forEach(localLog => {
              if (!panicMap.has(localLog.id)) {
                panicMap.set(localLog.id, localLog)
              }
            })
          }
        }
      } catch(e) { console.error("Failed to parse or merge local panic logs:", e)}
      
      const allPanicLogs = Array.from(panicMap.values())
      setPanicLogs(allPanicLogs)

      // トレーニング回数をカウント
      moodLogs.forEach(log => {
        if (log.source === 'training') {
          trainingCounts[log.date] = (trainingCounts[log.date] || 0) + 1
        }
      })

      // 初回記録日を特定し、fromDateを更新
      if (timeRange === 'all') {
        const moodDates = moodLogs.map(log => log.date).filter(Boolean).sort();
        if (moodDates.length > 0) {
          fromDate = moodDates[0]
        }
      }

      // Combine data
      let dateRange: string[] = []
      const allLogDates = new Set([
        ...moodLogs.map(l => l.date),
        ...gratitudeLogs.map(l => l.date)
      ]);

      if (timeRange === 'all') {
        if (fromDate) {
            const startDate = new Date(fromDate);
            const endDate = new Date();
            const days = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
            
            for (let i = 0; i <= days; i++) {
                const date = new Date(startDate);
                date.setDate(startDate.getDate() + i);
                allLogDates.add(date.toISOString().split('T')[0]);
            }
        }
        dateRange = Array.from(allLogDates).sort();
      } else {
        dateRange = Array.from(allLogDates).sort().filter(date => {
            if (!date) return false;
            const logDate = new Date(date);
            const from = new Date(fromDate!);
            return logDate >= from;
        });
      }

      console.log('Final dateRange:', dateRange);

      const combinedData: LogData[] = dateRange.map(date => {
        const dailyMoodLogs = moodLogs.filter(log => log.date === date).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        const gratitudeLog = gratitudeLogs?.find(log => log.date === date)
        const hasPanicAttack = allPanicLogs.some(log => new Date(log.created_at).toISOString().split('T')[0] === date && log.had_attack)
        
        const latestMoodLog = dailyMoodLogs[0]

        // 気分データを5段階に変換、データがない場合はnull
        let convertedMood: number | null = null
        let time: string | undefined = undefined
        let source: 'home' | 'training' | undefined = undefined
        let moodText: string | undefined = undefined
        let diaryText: string | undefined = undefined
        
        if (latestMoodLog?.score) {
          // トレーニング画面では1-5のスケールで保存されているので、そのまま使用
          if (latestMoodLog.score <= 5) {
            convertedMood = latestMoodLog.score
          } else {
            // 1-10のスケールの場合は変換（後方互換性のため）
            if (latestMoodLog.score <= 2) convertedMood = 1
            else if (latestMoodLog.score <= 4) convertedMood = 2
            else if (latestMoodLog.score <= 6) convertedMood = 3
            else if (latestMoodLog.score <= 8) convertedMood = 4
            else convertedMood = 5
          }
          
          // 時間情報を取得
          if (latestMoodLog.created_at) {
            time = new Date(latestMoodLog.created_at).toLocaleTimeString('ja-JP', { 
              hour: '2-digit', 
              minute: '2-digit' 
            })
          }
          
          // ソース情報を取得
          source = latestMoodLog.source
          
          // 気分テキストを生成
          if (convertedMood === 1) moodText = 'とても悪い'
          else if (convertedMood === 2) moodText = '悪い'
          else if (convertedMood === 3) moodText = '普通'
          else if (convertedMood === 4) moodText = '良い'
          else if (convertedMood === 5) moodText = 'とても良い'
        }

        // 日記テキストを取得
        if (gratitudeLog?.text) {
          diaryText = gratitudeLog.text
        }

        return {
          date,
          mood: convertedMood,
          gratitude: !!gratitudeLog,
          hasPanicAttack,
          time,
          source,
          moodText,
          trainingCount: dailyMoodLogs.filter(l => l.source === 'training').length || 0,
          diaryText
        }
      })

      setLogData(combinedData)

      console.log('Log page - combinedData:', combinedData)
      console.log('Log page - logData length:', combinedData.length)

      // Calculate stats (using all available data for stats)
      let allMoodLogs: any[] = []
      let allGratitudeLogs: any[] = []

      if (userId && userId !== 'anonymous') {
        const { data: moodData } = await supabase.from('mood_logs').select('*').eq('user_id', userId)
        allMoodLogs = moodData || []
        const { data: gratitudeData } = await supabase.from('gratitude_logs').select('*').eq('user_id', userId)
        allGratitudeLogs = gratitudeData || []
      } else {
        // ユーザーIDがない場合は空配列
        allMoodLogs = []
        allGratitudeLogs = []
      }
            
      const averageMood = allMoodLogs?.length 
        ? allMoodLogs.reduce((sum, log) => sum + log.score, 0) / allMoodLogs.length 
        : 0
      const totalGratitude = allGratitudeLogs?.length || 0

      // 連続記録日数の計算（最新日が今日でなくてもOK）
      let streakDays = 0;
      if (combinedData.length > 0) {
        // moodまたはgratitudeのどちらかがある日だけ抽出
        const activityDays = combinedData.filter(d => d.mood || d.gratitude);
        if (activityDays.length > 0) {
          // 新しい順に並べ替え
          const sorted = activityDays.slice().sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
          let prevDate = new Date(sorted[0].date + 'T00:00:00');
          streakDays = 1;
          for (let i = 1; i < sorted.length; i++) {
            const currentDate = new Date(sorted[i].date + 'T00:00:00');
            const expectedDate = new Date(prevDate);
            expectedDate.setDate(prevDate.getDate() - 1);
            if (currentDate.getTime() === expectedDate.getTime()) {
              streakDays++;
              prevDate = currentDate;
            } else {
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

  const CustomDot = (props: any) => {
    const { cx, cy, payload, stroke } = props;

    // 気分データがない場合はドットを描画しない
    if (payload.mood === null) {
      return <g key={`dot-empty-${payload.date}`} />;
    }

    // パニック発作があった日は特別な赤いドットを描画
    if (payload.hasPanicAttack) {
      return (
        <g key={`dot-panic-${payload.date}`} transform={`translate(${cx},${cy})`}>
          <circle r="8" fill="rgba(255, 0, 0, 0.3)" />
          <circle r="4" fill="red" />
        </g>
      );
    }

    // 通常の日は標準のドットを描画
    return (
      <circle
        key={`dot-normal-${payload.date}`}
        cx={cx}
        cy={cy}
        r={4}
        fill="#fff"
        stroke={stroke}
        strokeWidth={2}
      />
    );
  };

  const renderChart = () => (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-3 gap-4">
        <div className="glass-effect rounded-2xl p-4 text-center">
          <TrendingUp size={24} />
          <p className="text-2xl font-bold text-text">{stats.averageMood}</p>
          <p className="text-sm text-text/70">{t('log.average_mood')}</p>
        </div>
        <div className="glass-effect rounded-2xl p-4 text-center">
          <Calendar size={24} />
          <p className="text-2xl font-bold text-text">{stats.streakDays}</p>
          <p className="text-sm text-text/70">{t('log.streak_days')}</p>
        </div>
        <div className="glass-effect rounded-2xl p-4 text-center">
          <Brain size={24} />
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
        <ResponsiveContainer width="100%" height={300} {...({} as any)}>
          <LineChart 
            data={logData}
            margin={{ top: 5, right: 20, left: 0, bottom: 45 }}
          >
            <CartesianGrid />
            <XAxis 
              dataKey="date" 
              tickFormatter={formatDate}
              interval="preserveStartEnd"
              height={60}
              tick={({ x, y, payload }: any) => {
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
                    {entry?.diaryText && (
                        <text x={0} y={0} dy={64} textAnchor="middle" fontSize={16}>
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
                const timeInfo = entry?.time ? ` (${entry.time})` : '';
                return props.payload.mood === null ? ['記録なし', '気分'] : [`${value}${timeInfo}`, '気分'];
              }}
            />
            <Line 
              type="monotone" 
              dataKey="mood" 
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
                {log.diaryText && (
                  <button
                    onClick={() => setSelectedDiary({ date: log.date, text: log.diaryText! })}
                    className="text-xl hover:scale-110 transition-transform cursor-pointer"
                    title="日記を見る"
                  >
                    📝
                  </button>
                )}
              </div>
            </div>
            
            <div className="space-y-2 text-sm text-text/80">
              {log.mood !== null && (
                <div className="flex items-center gap-4">
                  <span>{t('log.list.mood')}: {log.moodText} ({log.mood}/5)</span>
                  {log.source === 'training' && (
                    <span className="text-xs text-blue-500">
                      🧘 トレーニング{log.diaryText && log.diaryText.split('\n\n').length > 1 ? ` (${log.diaryText.split('\n\n').length}回目)` : ''}
                    </span>
                  )}
                  {log.time && (
                    <span className="text-xs text-text/60">
                      {t('log.today_recording_time')}: {new Date(`1970-01-01T${log.time}Z`).toLocaleTimeString(getLocaleString(language), { hour: 'numeric', minute: 'numeric', hour12: true })}
                    </span>
                  )}
                  {log.gratitude && (
                    <div className="flex items-center space-x-1 text-xs text-blue-500">
                      <MessageCircle size={16} />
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
      
      {/* 日記モーダル */}
      {selectedDiary && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl p-6 max-w-md w-full max-h-96 overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-text">
                {new Date(selectedDiary.date + 'T00:00:00').toLocaleDateString(getLocaleString(language), {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                  weekday: 'long'
                })}
              </h3>
              <button
                onClick={() => setSelectedDiary(null)}
                className="text-text/60 hover:text-text transition-colors"
              >
                <X size={24} />
              </button>
            </div>
            <div className="text-text/80">
              {selectedDiary.text.split('\n\n').map((entry, index) => {
                const isTimeEntry = entry.match(/^\[(\d{2}:\d{2})\] (.+)$/)
                if (isTimeEntry) {
                  const [, time, content] = isTimeEntry
                  return (
                    <div key={index} className="mb-4 p-3 bg-gray-50 rounded-lg">
                      <div className="text-sm font-medium text-primary mb-2">
                        {time}
                      </div>
                      <div className="whitespace-pre-wrap">
                        {content}
                      </div>
                    </div>
                  )
                } else {
                  return (
                    <div key={index} className="whitespace-pre-wrap">
                      {entry}
                    </div>
                  )
                }
              })}
            </div>
          </motion.div>
        </div>
      )}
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
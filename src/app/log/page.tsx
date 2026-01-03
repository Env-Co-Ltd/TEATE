'use client'

import { useState, useMemo, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Calendar, TrendingUp, Brain, Link, MessageCircle, AlertTriangle, Trash2 } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ComposedChart, Bar, Legend, Area } from 'recharts'
import { Header } from '../../components/layout/Header'
import { useLanguage } from '../../providers/LanguageProvider'
import { useAppLogs } from '../../hooks/useAppLogs'
import { MoodLog, GratitudeLog, BreathingSession, PanicAttackLog } from '../../lib/db'
import { addMonths, isAfter, isBefore, parseISO, format, subMonths } from 'date-fns'

interface LogData {
  date: string
  moods: MoodLog[]
  latestMood: number | null
  averageMood: number | null
  gratitude: boolean
  hasPanicAttack: boolean
  breathingSessions: BreathingSession[]
  diaryText?: string
  trainingCount: number
  totalBreathingCount: number
  otherBreathingCount: number
  averageBreathingDuration: number | null
}

export default function LogPage() {
  const { t, language } = useLanguage()
  const [selectedMode, setSelectedMode] = useState<'all' | 'custom'>('all')
  const [customStartDate, setCustomStartDate] = useState<string>('')
  const [customEndDate, setCustomEndDate] = useState<string>('')

  // Initialize custom dates with last 30 days when switching to custom
  useEffect(() => {
    if (selectedMode === 'custom' && !customStartDate) {
      const today = new Date()
      const lastMonth = subMonths(today, 1)
      setCustomStartDate(format(lastMonth, 'yyyy-MM-dd'))
      setCustomEndDate(format(today, 'yyyy-MM-dd'))
    }
  }, [selectedMode])

  const queryRange = useMemo(() => {
    if (selectedMode === 'all') return { start: null, end: null }
    return {
      start: customStartDate ? parseISO(customStartDate) : null,
      end: customEndDate ? parseISO(customEndDate) : null
    }
  }, [selectedMode, customStartDate, customEndDate])

  const { moods, gratitudes, breathingSessions, panicLogs } = useAppLogs(queryRange)

  const handleDateChange = (type: 'start' | 'end', value: string) => {
    if (!value) return

    if (type === 'start') {
      const newStart = parseISO(value)
      setCustomStartDate(value)

      // If end date exists, check validity
      if (customEndDate) {
        const currentEnd = parseISO(customEndDate)
        if (isBefore(currentEnd, newStart)) {
          // If start is after end, move end to start
          setCustomEndDate(value)
        } else {
          // Check if range exceeds 3 months
          const maxEnd = addMonths(newStart, 3)
          if (isAfter(currentEnd, maxEnd)) {
            // Adjust end date to fit 3 months
            setCustomEndDate(format(maxEnd, 'yyyy-MM-dd'))
            // alert(t('log.error.max_range'))
          }
        }
      } else {
        setCustomEndDate(value);
      }
    } else {
      const newEnd = parseISO(value)
      setCustomEndDate(value)

      if (customStartDate) {
        const currentStart = parseISO(customStartDate)
        if (isBefore(newEnd, currentStart)) {
          setCustomStartDate(value);
        } else {
          const minStart = subMonths(newEnd, 3);
          if (isBefore(currentStart, minStart)) {
            setCustomStartDate(format(minStart, 'yyyy-MM-dd'));
          }
        }
      } else {
        setCustomStartDate(value);
      }
    }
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

  const logData = useMemo(() => {
    const dataMap = new Map<string, LogData>()

    const getOrCreateEntry = (date: string) => {
      if (!dataMap.has(date)) {
        dataMap.set(date, {
          date: date,
          moods: [],
          latestMood: null,
          averageMood: null,
          gratitude: false,
          hasPanicAttack: false,
          breathingSessions: [],
          trainingCount: 0,
          totalBreathingCount: 0,
          otherBreathingCount: 0,
          averageBreathingDuration: null
        })
      }
      return dataMap.get(date)!
    }

    // Initialize with moods
    moods.forEach(mood => {
      const entry = getOrCreateEntry(mood.date)
      entry.moods.push(mood)
    })

    // Add gratitudes
    gratitudes.forEach(log => {
      const entry = getOrCreateEntry(log.date)
      entry.gratitude = true
      if (log.content) entry.diaryText = log.content
    })

    // Add panic logs
    panicLogs.forEach(log => {
      if (log.had_attack) {
        const entry = getOrCreateEntry(log.date)
        entry.hasPanicAttack = true
      }
    })

    // Add breathing sessions
    breathingSessions.forEach(session => {
      const entry = getOrCreateEntry(session.date)
      entry.breathingSessions.push(session)
    })

    // Calculate averages and stats
    const sorted = Array.from(dataMap.values()).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())

    sorted.forEach(day => {
      // Mood Stats
      if (day.moods.length > 0) {
        day.moods.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        day.latestMood = day.moods[0].score
        const total = day.moods.reduce((sum, m) => sum + m.score, 0)
        day.averageMood = Math.round((total / day.moods.length) * 10) / 10
      }

      // Breathing Stats
      if (day.breathingSessions.length > 0) {
        day.totalBreathingCount = day.breathingSessions.length
        day.trainingCount = day.breathingSessions.filter(s => s.activityType === 'training').length
        day.otherBreathingCount = day.totalBreathingCount - day.trainingCount

        const totalDuration = day.breathingSessions.reduce((sum, s) => sum + (s.duration || 0), 0)
        // Average duration in minutes, rounded to 1 decimal
        day.averageBreathingDuration = Math.round((totalDuration / day.totalBreathingCount / 60) * 10) / 10
      }
    })

    return sorted
  }, [moods, gratitudes, breathingSessions, panicLogs])

  const stats = useMemo(() => {
    const validMoods = logData.filter(d => d.averageMood !== null)
    const averageMood = validMoods.length > 0
      ? Math.round(validMoods.reduce((sum, d) => sum + d.averageMood!, 0) / validMoods.length * 10) / 10
      : 0

    const totalGratitude = logData.filter(d => d.gratitude).length
    const totalTraining = logData.reduce((sum, d) => sum + (d.trainingCount || 0), 0)

    // Streak calc
    let streakDays = 0
    const activityDates = new Set(
      logData
        .filter(d => d.moods.length > 0 || d.gratitude || d.hasPanicAttack || d.breathingSessions.length > 0)
        .map(d => d.date)
    )

    if (activityDates.size > 0) {
      const today = new Date().toISOString().split('T')[0]
      let current = new Date()

      if (!activityDates.has(today)) {
        current.setDate(current.getDate() - 1)
      }

      while (true) {
        const dateStr = current.toISOString().split('T')[0]
        if (activityDates.has(dateStr)) {
          streakDays++
          current.setDate(current.getDate() - 1)
        } else {
          break
        }
      }
    }

    return { averageMood, streakDays, totalGratitude, totalTraining }
  }, [logData])


  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString(getLocaleString(language), { month: 'short', day: 'numeric' })
  }

  const getMoodColor = (mood: number) => {
    if (mood === 1) return '#9ca3af' // slate-400
    if (mood === 2) return '#93c5fd' // blue-300
    if (mood === 3) return '#86efac' // green-300
    if (mood === 4) return '#fdba74' // orange-300
    return '#fca5a5' // red-300
  }

  const getWeatherIcon = (date: string) => {
    const day = new Date(date).getDate()
    const weatherTypes = ['☀️', '⛅', '☁️', '🌧️', '🌤️']
    const index = day % weatherTypes.length
    return weatherTypes[index]
  }

  const formatRecoveryTime = (minutes: number | undefined | null) => {
    if (!minutes) return '-';
    return `${minutes} min`;
  }

  return (
    <div className="min-h-screen bg-background pb-20 sm:pb-24">
      <Header />

      <main className="container mx-auto px-4 pt-4 sm:pt-8 max-w-4xl">
        <div className="flex flex-col sm:flex-row justify-between items-center mb-6 gap-4">
          <h1 className="text-2xl font-bold text-gray-600">{t('log.title')}</h1>
          <div className="flex flex-col items-end gap-2">
            <div className="flex bg-white/50 p-1 rounded-full">
              <button
                onClick={() => setSelectedMode('all')}
                className={`px-4 py-1.5 rounded-full text-sm transition-all ${selectedMode === 'all'
                  ? 'bg-primary text-white shadow-md'
                  : 'text-gray-600/70 hover:bg-white/50'
                  }`}
              >
                {t('log.all_time')}
              </button>
              <button
                onClick={() => setSelectedMode('custom')}
                className={`px-4 py-1.5 rounded-full text-sm transition-all ${selectedMode === 'custom'
                  ? 'bg-primary text-white shadow-md'
                  : 'text-gray-600/70 hover:bg-white/50'
                  }`}
              >
                {t('log.custom_range')}
              </button>
            </div>

            {selectedMode === 'custom' && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-2 bg-white/50 p-2 rounded-lg"
              >
                <div className="flex items-center gap-1">
                  <span className="text-xs text-gray-600/60">{t('log.start_date')}</span>
                  <input
                    type="date"
                    value={customStartDate}
                    onChange={(e) => handleDateChange('start', e.target.value)}
                    max={customEndDate || undefined}
                    className="px-2 py-1 rounded border border-gray-200 text-sm bg-white"
                  />
                </div>
                <span className="text-gray-600/40">-</span>
                <div className="flex items-center gap-1">
                  <span className="text-xs text-gray-600/60">{t('log.end_date')}</span>
                  <input
                    type="date"
                    value={customEndDate}
                    onChange={(e) => handleDateChange('end', e.target.value)}
                    min={customStartDate || undefined}
                    max={customStartDate ? format(addMonths(parseISO(customStartDate), 3), 'yyyy-MM-dd') : undefined}
                    className="px-2 py-1 rounded border border-gray-200 text-sm bg-white"
                  />
                </div>
              </motion.div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4">
            <div className="bg-rose-50/50 rounded-2xl p-2 sm:p-4 text-center">
              <div className="text-slate-400 mx-auto mb-1 sm:mb-2 flex justify-center"><TrendingUp size={16} className="sm:w-6 sm:h-6" /></div>
              <p className="text-lg sm:text-2xl font-bold text-gray-500">{stats.averageMood}</p>
              <p className="text-[10px] sm:text-sm text-gray-400">{t('log.average_mood')}</p>
            </div>
            <div className="bg-emerald-50/50 rounded-2xl p-2 sm:p-4 text-center">
              <div className="text-emerald-400 mx-auto mb-1 sm:mb-2 flex justify-center"><Calendar size={16} className="sm:w-6 sm:h-6" /></div>
              <p className="text-lg sm:text-2xl font-bold text-gray-500">{stats.streakDays}</p>
              <p className="text-[10px] sm:text-sm text-gray-400">{t('log.streak_days')}</p>
            </div>
            <div className="bg-violet-50/50 rounded-2xl p-2 sm:p-4 text-center">
              <div className="text-violet-400 mx-auto mb-1 sm:mb-2 flex justify-center"><Brain size={16} className="sm:w-6 sm:h-6" /></div>
              <p className="text-lg sm:text-2xl font-bold text-gray-500">{stats.totalTraining}</p>
              <p className="text-[10px] sm:text-sm text-gray-400">{t('log.training')}</p>
            </div>
            <div className="bg-orange-50/50 rounded-2xl p-2 sm:p-4 text-center">
              <div className="text-orange-400 mx-auto mb-1 sm:mb-2 flex justify-center"><MessageCircle size={16} className="sm:w-6 sm:h-6" /></div>
              <p className="text-lg sm:text-2xl font-bold text-gray-500">{stats.totalGratitude}</p>
              <p className="text-[10px] sm:text-sm text-gray-400">{t('log.diary')}</p>
            </div>
          </div>

          {/* Panic Attack Logs List */}
          <div className="bg-rose-50/50 rounded-2xl p-2 sm:p-6">
            <h3 className="text-base sm:text-lg font-medium text-gray-600 mb-2 sm:mb-4">{t('panic.log_list_title')}</h3>
            <div className="space-y-1 sm:space-y-2 max-h-40 overflow-y-auto pr-1 sm:pr-2">
              {panicLogs.filter(log => log.had_attack).length > 0 ? (
                panicLogs.filter(log => log.had_attack).slice().reverse().map(log => (
                  <div key={log.id || log.created_at} className="px-1 py-2 sm:px-2 sm:py-3 bg-white/20 rounded-lg text-xs sm:text-sm flex items-center justify-between gap-1 sm:gap-2">
                    <div className="font-semibold text-gray-600 whitespace-nowrap text-xs sm:text-sm">
                      {new Date(log.created_at).toLocaleDateString(getLocaleString(language), { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
                    </div>
                    <div className="flex items-center gap-1 sm:gap-2 text-[10px] sm:text-xs">
                      <div>
                        <span className="text-gray-600/70">{t('panic.log_strength')}: </span>
                        <span className="font-bold text-xs sm:text-base">{log.attack_strength || '-'}</span>
                      </div>
                      <div className="flex items-center gap-0.5 sm:gap-1">
                        <span className="text-gray-600/70">{t('panic.log_medication')}:</span>
                        {log.took_medication ? <span className="font-bold">💊</span> : null}
                      </div>
                      <div>
                        <span className="text-gray-600/70">{t('panic.log_recovery')}: </span>
                        <span className="font-bold">{formatRecoveryTime(log.recovery_time)}</span>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-gray-600/70 text-center py-2 sm:py-4 text-xs sm:text-sm">{t('log.no_data')}</p>
              )}
            </div>
          </div>

          {/* Mood Chart */}
          <div className="glass-effect rounded-2xl p-6">
            <h3 className="text-lg font-medium text-gray-600 mb-4">{t('log.mood_chart_title')}</h3>
            <ResponsiveContainer width="100%" height={300}>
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
                  tick={({ x, y, payload }: { x: number; y: number; payload: { value: string } }) => {
                    const entry = logData.find(d => d.date === payload.value);
                    const avgMood = entry?.averageMood;
                    return (
                      <g transform={`translate(${x},${y})`}>
                        <text x={0} y={0} dy={16} textAnchor="middle" fill="#4b5563" fontSize={12}>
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
                            💔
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
                  contentStyle={{
                    backgroundColor: 'rgba(255, 255, 255, 0.9)',
                    borderRadius: '12px',
                    border: 'none',
                    boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
                    color: '#4b5563'
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="averageMood"
                  stroke="#a5b4fc"
                  strokeWidth={2}
                  dot={(props: { cx: number; cy: number; payload: LogData; key: string | number }) => {
                    const { cx, cy, payload, key } = props;
                    if (!cx || !cy || !payload || payload.averageMood === null) return <g key={key} />;
                    return (
                      <circle
                        key={key}
                        cx={cx}
                        cy={cy}
                        r={5}
                        fill={getMoodColor(payload.averageMood)}
                        stroke="#fff"
                        strokeWidth={2}
                      />
                    )
                  }}
                  activeDot={{ r: 8 }}
                  connectNulls
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Activity Chart (New) */}
          <div className="glass-effect rounded-2xl p-6">
            <h3 className="text-lg font-medium text-gray-600 mb-4">{t('log.chart.activity_title') || 'Activity'}</h3>
            <ResponsiveContainer width="100%" height={300}>
              <ComposedChart
                data={logData}
                margin={{ top: 5, right: 20, left: -20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="date"
                  tickFormatter={formatDate}
                  interval="preserveStartEnd"
                  tick={{ fill: '#6b7280', fontSize: 12 }}
                />
                <YAxis
                  yAxisId="left"
                  orientation="left"
                  tick={{ fill: '#6b7280', fontSize: 12 }}
                  allowDecimals={false}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  unit="m"
                  tick={{ fill: '#6b7280', fontSize: 12 }}
                />
                <Tooltip
                  labelFormatter={(value) => `${formatDate(value as string)}`}
                  contentStyle={{
                    backgroundColor: 'rgba(255, 255, 255, 0.95)',
                    borderRadius: '12px',
                    border: 'none',
                    boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
                    color: '#374151'
                  }}
                />
                <Legend />
                <Bar
                  yAxisId="left"
                  dataKey="trainingCount"
                  name={t('log.chart.training_count') || 'Training'}
                  stackId="a"
                  fill="#a5b4fc"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={40}
                />
                <Bar
                  yAxisId="left"
                  dataKey="otherBreathingCount"
                  name={t('log.chart.total_breathing') || 'Other'}
                  stackId="a"
                  fill="#e2e8f0"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={40}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="averageBreathingDuration"
                  name={t('log.chart.avg_duration') || 'Avg Duration'}
                  stroke="#4fcdb0ff"
                  strokeWidth={2}
                  dot={{ r: 4, fill: "#4fcdb0ff", strokeWidth: 2, stroke: "#fff" }}
                  activeDot={{ r: 6 }}
                  connectNulls
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          {/* Activity History List (New) */}
          <div className="bg-white/50 rounded-2xl p-6">
            <h3 className="text-lg font-medium text-gray-600 mb-4">{t('log.history_title')}</h3>
            <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
              {breathingSessions.length > 0 ? (
                breathingSessions.slice().sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).map(session => (
                  <div key={session.id} className="flex items-center justify-between p-3 bg-white rounded-xl shadow-sm">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-full ${session.activityType === 'training' ? 'bg-violet-100 text-violet-500' : 'bg-slate-100 text-slate-500'}`}>
                        {session.activityType === 'training' ? <Brain size={16} /> : <TrendingUp size={16} />}
                      </div>
                      <div>
                        <div className="text-sm font-medium text-gray-700">
                          {session.activityType === 'training' ? (t('log.chart.training_count') || 'Training') : (t('log.chart.total_breathing') || 'Breathing')}
                        </div>
                        <div className="text-xs text-gray-500">
                          {new Date(session.created_at).toLocaleString(getLocaleString(language))} • {Math.floor(session.duration / 60)} min {session.duration % 60} sec
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={async () => {
                        if (confirm(t('log.delete_confirm'))) {
                          try {
                            if (session.id) {
                              // Dynamically import db to avoid server-side issues if any (though this is client component)
                              const { db } = await import('../../lib/db');
                              await db.breathingSessions.delete(session.id);
                            }
                          } catch (e) {
                            console.error("Failed to delete", e);
                          }
                        }
                      }}
                      className="p-2 text-gray-400 hover:text-red-400 transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))
              ) : (
                <p className="text-gray-500 text-center py-4">{t('log.no_data')}</p>
              )}
            </div>
          </div>

        </div>
      </main>
    </div>
  )
}
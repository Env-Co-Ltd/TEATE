'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Calendar, TrendingUp, Heart, Brain, MessageCircle } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts'
import { useSupabase } from '../providers/SupabaseProvider'
import { Header } from '../components/Header'


interface LogData {
  date: string
  mood: number
  breathing: number
  gratitude: boolean
}

export default function LogPage() {
  const { supabase } = useSupabase()
  const [activeTab, setActiveTab] = useState<'chart' | 'list'>('chart')
  const [logData, setLogData] = useState<LogData[]>([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    totalSessions: 0,
    averageMood: 0,
    streakDays: 0,
    totalGratitude: 0
  })

  useEffect(() => {
    fetchLogData()
  }, [])

  const fetchLogData = async () => {
    const userId = localStorage.getItem('userId') || 'anonymous'
    
    try {
      // Fetch mood logs
      const { data: moodLogs } = await supabase
        .from('mood_logs')
        .select('*')
        .eq('user_id', userId)
        .order('date', { ascending: true })

      // Fetch breathing sessions
      const { data: breathingSessions } = await supabase
        .from('breathing_sessions')
        .select('*')
        .eq('user_id', userId)
        .order('date', { ascending: true })

      // Fetch gratitude logs
      const { data: gratitudeLogs } = await supabase
        .from('gratitude_logs')
        .select('*')
        .eq('user_id', userId)
        .order('date', { ascending: true })

      // Combine data
      const combinedData: LogData[] = []
      const last30Days = Array.from({ length: 30 }, (_, i) => {
        const date = new Date()
        date.setDate(date.getDate() - (29 - i))
        return date.toISOString().split('T')[0]
      })

      last30Days.forEach(date => {
        const moodLog = moodLogs?.find(log => log.date === date)
        const breathingSession = breathingSessions?.find(session => session.date === date)
        const gratitudeLog = gratitudeLogs?.find(log => log.date === date)

        combinedData.push({
          date,
          mood: moodLog?.score || 0,
          breathing: breathingSession?.duration || 0,
          gratitude: !!gratitudeLog
        })
      })

      setLogData(combinedData)

      // Calculate stats
      const totalSessions = breathingSessions?.length || 0
      const averageMood = moodLogs?.length 
        ? moodLogs.reduce((sum, log) => sum + log.score, 0) / moodLogs.length 
        : 0
      const totalGratitude = gratitudeLogs?.length || 0

      // Calculate streak
      let streakDays = 0
      for (let i = combinedData.length - 1; i >= 0; i--) {
        if (combinedData[i].mood > 0 || combinedData[i].breathing > 0) {
          streakDays++
        } else {
          break
        }
      }

      setStats({
        totalSessions,
        averageMood: Math.round(averageMood * 10) / 10,
        streakDays,
        totalGratitude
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
    if (mood <= 2) return '#ff6b6b'
    if (mood <= 4) return '#ffa726'
    if (mood <= 6) return '#ffcc02'
    if (mood <= 8) return '#66bb6a'
    return '#4caf50'
  }

  const renderChart = () => (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-4">
        <div className="glass-effect rounded-2xl p-4 text-center">
          <Brain className="w-6 h-6 text-primary mx-auto mb-2" />
          <p className="text-2xl font-bold text-text">{stats.totalSessions}</p>
          <p className="text-sm text-text/70">セッション</p>
        </div>
        <div className="glass-effect rounded-2xl p-4 text-center">
          <TrendingUp className="w-6 h-6 text-green-500 mx-auto mb-2" />
          <p className="text-2xl font-bold text-text">{stats.averageMood}</p>
          <p className="text-sm text-text/70">平均気分</p>
        </div>
        <div className="glass-effect rounded-2xl p-4 text-center">
          <Calendar className="w-6 h-6 text-blue-500 mx-auto mb-2" />
          <p className="text-2xl font-bold text-text">{stats.streakDays}</p>
          <p className="text-sm text-text/70">連続日数</p>
        </div>
        <div className="glass-effect rounded-2xl p-4 text-center">
          <Heart className="w-6 h-6 text-red-500 mx-auto mb-2" />
          <p className="text-2xl font-bold text-text">{stats.totalGratitude}</p>
          <p className="text-sm text-text/70">感謝記録</p>
        </div>
      </div>

      {/* Mood Chart */}
      <div className="glass-effect rounded-2xl p-6">
        <h3 className="text-lg font-medium text-text mb-4">気分の変化</h3>
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={logData.filter(d => d.mood > 0)}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
            <XAxis 
              dataKey="date" 
              tickFormatter={formatDate}
              stroke="#567194"
              fontSize={12}
            />
            <YAxis 
              domain={[1, 10]}
              stroke="#567194"
              fontSize={12}
            />
            <Tooltip 
              labelFormatter={(value) => `日付: ${formatDate(value as string)}`}
              formatter={(value) => [`${value}`, '気分']}
            />
            <Line 
              type="monotone" 
              dataKey="mood" 
              stroke="#a6daf4" 
              strokeWidth={3}
              dot={{ fill: '#a6daf4', strokeWidth: 2, r: 4 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Breathing Chart */}
      <div className="glass-effect rounded-2xl p-6">
        <h3 className="text-lg font-medium text-text mb-4">呼吸セッション時間</h3>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={logData.filter(d => d.breathing > 0)}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
            <XAxis 
              dataKey="date" 
              tickFormatter={formatDate}
              stroke="#567194"
              fontSize={12}
            />
            <YAxis 
              stroke="#567194"
              fontSize={12}
            />
            <Tooltip 
              labelFormatter={(value) => `日付: ${formatDate(value as string)}`}
              formatter={(value) => [`${value}秒`, '時間']}
            />
            <Bar 
              dataKey="breathing" 
              fill="#f1bfff"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )

  const renderList = () => (
    <div className="space-y-4">
      {logData.slice().reverse().map((log, index) => {
        const hasActivity = log.mood > 0 || log.breathing > 0 || log.gratitude
        if (!hasActivity) return null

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
                {new Date(log.date).toLocaleDateString('ja-JP', {
                  month: 'long',
                  day: 'numeric',
                  weekday: 'short'
                })}
              </h4>
              <div className="flex space-x-2">
                {log.mood > 0 && (
                  <div className="flex items-center space-x-1">
                    <div 
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: getMoodColor(log.mood) }}
                    />
                    <span className="text-sm text-text/70">{log.mood}</span>
                  </div>
                )}
                {log.breathing > 0 && (
                  <div className="flex items-center space-x-1">
                    <Brain className="w-3 h-3 text-primary" />
                    <span className="text-sm text-text/70">{Math.floor(log.breathing / 60)}分</span>
                  </div>
                )}
                {log.gratitude && (
                  <Heart className="w-3 h-3 text-red-500" />
                )}
              </div>
            </div>
            
            <div className="space-y-2 text-sm text-text/80">
              {log.mood > 0 && (
                <p>気分: {log.mood}/10</p>
              )}
              {log.breathing > 0 && (
                <p>呼吸セッション: {Math.floor(log.breathing / 60)}分{log.breathing % 60}秒</p>
              )}
              {log.gratitude && (
                <p>感謝の記録あり</p>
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
          <h1 className="text-2xl font-light text-text mb-4">記録</h1>
          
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
              グラフ
            </button>
            <button
              onClick={() => setActiveTab('list')}
              className={`flex-1 py-2 px-4 rounded-full text-sm font-medium transition-all ${
                activeTab === 'list'
                  ? 'bg-white text-text shadow-sm'
                  : 'text-text/60'
              }`}
            >
              リスト
            </button>
          </div>
        </div>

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
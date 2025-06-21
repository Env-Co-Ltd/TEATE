'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import Image from 'next/image'
import { useLanguage } from './providers/LanguageProvider'
import { useSupabase } from './providers/SupabaseProvider'
import { Header } from './components/Header'
import { WeatherWidget } from './components/WeatherWidget'
import { MoodSlider } from './components/MoodSlider'
import { QuickActions } from './components/QuickActions'

import { ConnectionStatus } from './components/ConnectionStatus'
import { SupabaseTestPanel } from './components/SupabaseTestPanel'

export default function HomePage() {
  const { t } = useLanguage()
  const { user } = useSupabase()
  const router = useRouter()
  const [currentTime, setCurrentTime] = useState(new Date())
  const [userName, setUserName] = useState('')
  const [rabbitName, setRabbitName] = useState('')
  const [showTestPanel, setShowTestPanel] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const checkOnboarding = () => {
      const hasCompletedOnboarding = localStorage.getItem('onboarding_completed')
      if (!hasCompletedOnboarding) {
        router.push('/onboarding')
        return
      }
      setIsLoading(false)
    }

    checkOnboarding()
  }, [router])

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)

    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!isLoading) {
      const savedUserName = localStorage.getItem('userName') || 'あなた'
      const savedRabbitName = localStorage.getItem('rabbitName') || 'ぴょん'
      setUserName(savedUserName)
      setRabbitName(savedRabbitName)

      const hasSeenTest = localStorage.getItem('supabase_test_seen')
      if (!hasSeenTest) {
        setShowTestPanel(true)
        localStorage.setItem('supabase_test_seen', 'true')
      }
    }
  }, [isLoading])

  const getTimeBasedGreeting = () => {
    const hour = currentTime.getHours()
    if (hour < 6) return t('greeting.night')
    if (hour < 12) return t('greeting.morning')
    if (hour < 18) return t('greeting.afternoon')
    return t('greeting.evening')
  }



  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/20 via-background to-secondary/20 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center space-y-4"
        >
          <Image
            src="/logo.png"
            alt="TE・A・TE"
            width={120}
            height={60}
            className="mx-auto"
          />
          <div className="flex justify-center space-x-1">
            {[...Array(3)].map((_, i) => (
              <motion.div
                key={i}
                className="w-2 h-2 bg-primary rounded-full"
                animate={{ 
                  opacity: [0.3, 1, 0.3],
                  scale: [1, 1.2, 1]
                }}
                transition={{ 
                  duration: 1.5,
                  repeat: Infinity,
                  delay: i * 0.3
                }}
              />
            ))}
          </div>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* ヘッダー */}
      <Header />
      
      {/* メインコンテンツ */}
      <div className="flex-1 flex justify-center items-start" style={{ paddingLeft: '5%', paddingRight: '5%' }}>
        <div className="w-full max-w-2xl py-6 pb-20" style={{ margin: '0 auto' }}>
        
        {/* グリーティングと日付 */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-center"
        >
          <h1 className="text-xl sm:text-2xl font-light text-text mb-2">
            {getTimeBasedGreeting()}、{userName}さん
          </h1>
          <p className="text-sm text-text/70 mb-2">
            {currentTime.toLocaleDateString('ja-JP', { 
              weekday: 'long', 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            })}
          </p>
        </motion.div>

        {/* 天気ウィジェット */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          style={{ marginTop: '15px' }}
        >
          {/* 天気ウィジェット - 背景カード付き */}
          <div 
            className="rounded-2xl p-4"
            style={{ backgroundColor: '#e0f7ff' }}
          >
          <div className="flex justify-center">
            <WeatherWidget />
          </div>
          </div>
        </motion.div>
        


        {/* Supabase Test Panel */}
        {showTestPanel && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
          >
            <SupabaseTestPanel />
          </motion.div>
        )}

        {/* 気分スライダー */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          style={{ marginTop: '15px' }}
        >
          <MoodSlider />
        </motion.div>



        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          style={{ marginTop: '15px' }}
        >
          <QuickActions />
        </motion.div>



        {/* 接続ステータス - 一番下 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="flex justify-center"
          style={{ marginTop: '15px' }}
        >
          <ConnectionStatus />
        </motion.div>
                {/* Test Panel Toggle */}
                <div className="text-center mb-6">
          <button
            onClick={() => setShowTestPanel(!showTestPanel)}
            className="text-xs text-primary hover:text-primary/80 underline"
          >
            {showTestPanel ? '接続テストを隠す' : '接続テストを表示'}
          </button>
        </div>
        </div>
      </div>
    </div>
  )
}
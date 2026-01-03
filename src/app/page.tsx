'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import Image from 'next/image'
import { useLanguage } from '../providers/LanguageProvider'
import { Header } from '../components/layout/Header'
import WeatherWidget from '../components/features/WeatherWidget'
import { MoodSlider } from '../components/features/MoodSlider'
import { QuickActions } from '../components/features/QuickActions'
import { FirstTimeSetup } from '../components/features/FirstTimeSetup'
import { moodMessages } from '../providers/MessageLanguageProvider'

const localeMap: Record<string, string> = {
  ja: 'ja-JP',
  en: 'en-US',
  zh: 'zh-CN',
  ko: 'ko-KR',
  es: 'es-ES',
  fr: 'fr-FR',
  de: 'de-DE',
  hi: 'hi-IN',
  ar: 'ar-SA',
}

export default function HomePage() {
  const { t, language } = useLanguage()
  const [currentTime, setCurrentTime] = useState(new Date())
  const [userName, setUserName] = useState('')
  const [rabbitName, setRabbitName] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [currentMood, setCurrentMood] = useState(3)
  const [loggedMood, setLoggedMood] = useState<number | null>(null)
  const [hasLoggedToday, setHasLoggedToday] = useState(false)
  const [hasUserData, setHasUserData] = useState(true)
  const [onboardingCompleted, setOnboardingCompleted] = useState(false)

  // Timer for clock
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  // Load User Data
  useEffect(() => {
    const loadUserData = async () => {
      // LocalStorage access
      const savedUserName = localStorage.getItem('userName')
      const savedRabbitName = localStorage.getItem('rabbitName')
      const isOnboardingCompleted = localStorage.getItem('onboarding_completed') === 'true'

      setOnboardingCompleted(isOnboardingCompleted)

      // Check if any user data exists to determine if we should show setup
      const localDataExists = !!(
        savedUserName ||
        savedRabbitName ||
        isOnboardingCompleted ||
        Object.keys(localStorage).some(key => key.startsWith('mood_')) ||
        Object.keys(localStorage).some(key => key.startsWith('gratitude_')) ||
        localStorage.getItem('breathing_sessions') ||
        localStorage.getItem('panic_attack_logs') ||
        Object.keys(localStorage).some(key => key.startsWith('training_moods_'))
      )

      setUserName(savedUserName || t('default.user_name'))
      setRabbitName(savedRabbitName || t('default.rabbit_name'))
      setHasUserData(localDataExists)

      // Check today's mood
      const today = new Date().toDateString()
      const savedMood = localStorage.getItem(`mood_${today}`)
      if (savedMood) {
        const moodLevel = parseInt(savedMood, 10)
        setLoggedMood(moodLevel)
        setCurrentMood(moodLevel)
        setHasLoggedToday(true)
      }

      setIsLoading(false)
    }

    loadUserData()
  }, [t, setLoggedMood, setCurrentMood, setHasLoggedToday, setUserName, setRabbitName, setHasUserData, setIsLoading])

  const getTimeBasedGreeting = () => {
    const hour = currentTime.getHours()
    if (hour < 6) return t('greeting.morning')
    if (hour < 12) return t('greeting.morning')
    if (hour < 18) return t('greeting.afternoon')
    return t('greeting.evening')
  }

  const handleMoodChange = (mood: number) => {
    setCurrentMood(mood)
  }

  const handleLogStatusChange = (hasLogged: boolean) => {
    setHasLoggedToday(hasLogged)
    if (hasLogged) {
      setLoggedMood(currentMood)
    } else {
      setLoggedMood(null)
    }
  }

  const getMoodMessage = () => {
    // If not logged, show default message
    if (!hasLoggedToday) return t('default.mood.message')

    const moodLevel = loggedMood || currentMood
    const msgs = moodMessages[language]?.[moodLevel] || moodMessages['ja'][moodLevel]

    if (!msgs) return t('default.mood.message')

    // Seed random based on date + moodLevel to keep message consistent for the day/mood
    const today = new Date().toDateString()
    const seed = today.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) + moodLevel
    const randomIndex = seed % msgs.length

    return msgs[randomIndex]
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
            src="/TEATE.png"
            alt="TE・A・TE"
            width={120}
            height={60}
            className="mx-auto"
            priority
          />
          <div className="flex justify-center space-x-1">
            {[...Array(3)].map((_, i) => (
              <motion.div
                key={i}
                className="w-2 h-2 bg-primary rounded-full"
                animate={{ opacity: [0.3, 1, 0.3], scale: [1, 1.2, 1] }}
                transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.3 }}
              />
            ))}
          </div>
        </motion.div>
      </div>
    )
  }

  // Show FirstTimeSetup if no data and not onboarding completed
  if (!hasUserData && !onboardingCompleted) {
    return <FirstTimeSetup />
  }

  return (
    <>
      <Header />
      <div className="min-h-screen bg-gradient-to-br from-[#e6f3ff] via-[#f0f8ff] to-[#f5f0ff] text-text">
        <main className="p-4 pt-10">
          <div className="max-w-md mx-auto space-y-8">

            {/* Greeting & Date */}
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-center relative my-4"
            >
              <h1 className="text-xl sm:text-2xl font-bold text-text mb-2 glass-effect rounded-2xl p-4 shadow-xl border border-white/50 bg-white/20 backdrop-blur-md inline-block">
                {`${getTimeBasedGreeting()}、${userName}${language === 'ja' ? 'さん' : ''}`}
              </h1>
              <p className="text-sm mb-2 text-text">
                {currentTime.toLocaleDateString(localeMap[language] || 'default', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </p>
            </motion.div>

            {/* Weather Widget */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 }}
              className="mt-2"
            >
              <div className="rounded-2xl p-4 w-full max-w-xs mx-auto bg-[#a6daf4]/20">
                <div className="flex justify-center">
                  <WeatherWidget />
                </div>
              </div>
            </motion.div>

            {/* Mood Slider */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="mt-4"
            >
              <h2 className="text-lg text-center font-semibold text-text">{t('mood.question')}</h2>
              <MoodSlider
                onMoodChange={handleMoodChange}
                onLogStatusChange={handleLogStatusChange}
              />
            </motion.div>

            {/* Message Bubble */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="mt-4"
            >
              <div className="text-center">
                <div className="glass-effect rounded-2xl p-2 shadow-xl border border-white/50 bg-white/20 backdrop-blur-md max-w-md mx-auto">
                  <p className="text-base text-text leading-relaxed">
                    {getMoodMessage()}
                  </p>
                  <div className="flex flex-row items-center justify-center mt-2 gap-1">
                    <img
                      src="/app_images/rabbit-chat.png"
                      alt="Rabbit"
                      className="w-6 h-6"
                    />
                    <h3 className="text-base font-medium text-text">
                      --{rabbitName}
                    </h3>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Quick Actions */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="mt-2"
            >
              <QuickActions />
            </motion.div>
          </div>
        </main>
      </div>
    </>
  )
}
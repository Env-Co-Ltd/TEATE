'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { useLanguage, Language } from '../providers/LanguageProvider'
import { ArrowRight } from 'lucide-react'
import { useSupabase } from '../providers/SupabaseProvider'

interface NameInputFormProps {
  title: string;
  description: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSubmit: (e: React.FormEvent) => void;
  buttonText: string;
  placeholder: string;
  maxLength: number;
  t: (key: string) => string;
}

const NameInputForm: React.FC<NameInputFormProps> = ({ title, description, value, onChange, onSubmit, buttonText, placeholder, maxLength, t }) => (
  <motion.div key={title} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
    className="w-full flex justify-center items-center px-4">
    <form onSubmit={onSubmit} className="w-full max-w-sm">
      <div className="glass-effect p-8 rounded-2xl shadow-xl text-center">
        <h1 className="text-2xl font-bold text-text mb-3">{title}</h1>
        <p className="text-sm text-text/80 mb-6">{description}</p>
        <input
          type="text"
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          maxLength={maxLength}
          className="w-full px-4 py-3 mb-4 text-center text-text bg-white/80 rounded-xl border-none focus:ring-2 focus:ring-white/80 outline-none"
        />
        <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
          <button
            type="submit"
            disabled={!value.trim()}
            className="w-full px-6 py-3 bg-slate-600 text-white font-semibold rounded-xl shadow-lg disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>{buttonText}</span>
            <ArrowRight size={18} />
          </button>
        </motion.div>
        <p className="text-xs text-gray-500 mt-4">{t('onboarding.can_change_later')}</p>
      </div>
    </form>
  </motion.div>
);

interface Subtitle {
  id: number
  startTime: number
  endTime: number
  text: string
}

type OnboardingStep = 'language' | 'user-check' | 'video' | 'rabbit-name' | 'user-name'

export default function OnboardingPage() {
  const router = useRouter()
  const { t, language, setLanguage, getSupportedLanguages, getLanguageLabel } = useLanguage()
  const { authState, loading, user, saveUserProfile } = useSupabase()

  const [step, setStep] = useState<OnboardingStep>('language')
  const [subtitles, setSubtitles] = useState<Subtitle[]>([])
  const [currentCaption, setCurrentCaption] = useState('')
  const [videoNode, setVideoNode] = useState<HTMLVideoElement | null>(null)
  const [rabbitName, setRabbitName] = useState('')
  const [userName, setUserName] = useState('')
  const [videoSrc] = useState(`/opening.mp4?t=${new Date().getTime()}`)
  const [isMobile, setIsMobile] = useState(false)
  const [isReturningUser, setIsReturningUser] = useState(false)
  const [shouldSyncLocal, setShouldSyncLocal] = useState(false)
  const [isFirstTime, setIsFirstTime] = useState(false)
  const [showWelcomeAnimation, setShowWelcomeAnimation] = useState(false)

  const videoRef = useCallback((node: HTMLVideoElement) => {
    if (node !== null) {
      setVideoNode(node)
    }
  }, [])

  useEffect(() => {
    const checkIsMobile = () => setIsMobile(window.innerWidth < 640)
    checkIsMobile()
    window.addEventListener('resize', checkIsMobile)
    return () => window.removeEventListener('resize', checkIsMobile)
  }, [])

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search)
    const syncLocal = urlParams.get('sync_local') === 'true'
    const firstTime = urlParams.get('first_time') === 'true'
    const authSuccess = urlParams.get('auth_success') === 'true'
    
    console.log('Onboarding URL params:', { syncLocal, firstTime, authSuccess })
    
    if (firstTime) {
      setIsFirstTime(true)
      
      if (authSuccess) {
        // 初回ログイン成功の場合、ウェルカムアニメーション表示
        console.log('First time user with auth success - showing welcome animation')
        setShowWelcomeAnimation(true)
        
        // 3秒後にアニメーションを非表示にしてオンボーディング開始
        setTimeout(() => {
          setShowWelcomeAnimation(false)
          setStep('rabbit-name')
        }, 3000)
      } else {
        // 認証成功なしの場合は直接オンボーディング開始
        setStep('rabbit-name')
      }
    } else if (syncLocal) {
      setShouldSyncLocal(true)
      setIsFirstTime(firstTime)
      
      if (!loading && authState.authMethod === 'supabase') {
        syncLocalDataToSupabase()
        const newUrl = window.location.pathname
        window.history.replaceState({}, '', newUrl)
      }
    }
  }, [loading, authState])

  const syncLocalDataToSupabase = async () => {
    try {
      const existingRabbitName = localStorage.getItem('rabbitName')
      const existingUserName = localStorage.getItem('userName')
      
      console.log('Syncing local data:', { 
        existingRabbitName, 
        existingUserName,
        shouldSyncLocal,
        isFirstTime 
      })
      
      if (existingRabbitName && existingUserName) {
        localStorage.setItem('onboarding_completed', 'true')
        router.push('/')
      } else if (existingRabbitName && !existingUserName) {
        setRabbitName(existingRabbitName)
        setStep('user-name')
      } else if (!existingRabbitName && existingUserName) {
        setUserName(existingUserName)
        setStep('rabbit-name')
      } else {
        setStep('rabbit-name')
      }
    } catch (error) {
      console.error('Error syncing local data:', error)
      setStep('rabbit-name')
    }
  }

  useEffect(() => {
    // 返却ユーザーが選択されてログインページにリダイレクト中の場合は何もしない
    if (isReturningUser) {
      console.log('Skipping auth redirect due to returning user selection')
      return
    }
    
    // 認証状態に基づいてリダイレクト
    if (!loading && authState.shouldRedirect && authState.redirectTo) {
      console.log('Auth state redirect:', authState.redirectTo)
      router.push(authState.redirectTo)
    }
  }, [authState, loading, router, isReturningUser])

  useEffect(() => {
    if (step === 'rabbit-name') {
      const existingRabbitName = localStorage.getItem('rabbitName')
      if (existingRabbitName) setRabbitName(existingRabbitName)
    } else if (step === 'user-name') {
      const existingUserName = localStorage.getItem('userName')
      if (existingUserName) setUserName(existingUserName)
    }
  }, [step])

  const parseSRT = (srtContent: string): Subtitle[] => {
    const blocks = srtContent.trim().replace(/\r/g, '').split('\n\n')
    return blocks.map(block => {
      const lines = block.split('\n')
      if (lines.length < 2) return null

      const id = parseInt(lines[0], 10)
      const timeLine = lines[1]
      const text = lines.slice(2).join('<br/>')

      const timeMatch = timeLine.match(/(\d{2}):(\d{2}):(\d{2}),(\d{3}) --> (\d{2}):(\d{2}):(\d{2}),(\d{3})/)
      if (!timeMatch) return null

      const timeToMs = (h: string, m: string, s: string, ms: string) =>
        parseInt(h, 10) * 3600000 + parseInt(m, 10) * 60000 + parseInt(s, 10) * 1000 + parseInt(ms, 10)

      const startTime = timeToMs(timeMatch[1], timeMatch[2], timeMatch[3], timeMatch[4])
      const endTime = timeToMs(timeMatch[5], timeMatch[6], timeMatch[7], timeMatch[8])

      return { id, startTime, endTime, text }
    }).filter((sub): sub is Subtitle => sub !== null)
  }

  useEffect(() => {
    if (step !== 'video' || !language) return

    const getSubtitleFile = (lang: Language): string => {
      const subtitleMap: Record<Language, string> = {
        'en': '/opening_en.srt', 'ja': '/opening_ja.srt', 'zh': '/opening_zh.srt',
        'ko': '/opening_ko.srt', 'es': '/opening_es.srt', 'fr': '/opening_fr.srt',
        'de': '/opening_de.srt', 'hi': '/opening_hi.srt', 'ar': '/opening_ar.srt',
      };
      return subtitleMap[lang] || '/opening_en.srt';
    }

    const loadSubtitles = async () => {
      try {
        const subtitleFile = getSubtitleFile(language)
        const response = await fetch(subtitleFile)
        if (!response.ok) throw new Error(`Subtitle file not found for language: ${language}`);
        const srtContent = await response.text()
        const parsed = parseSRT(srtContent)
        setSubtitles(parsed)
      } catch (error) {
        console.error('Error loading subtitles:', error)
        setSubtitles([])
      }
    }
    loadSubtitles()
  }, [step, language])

  useEffect(() => {
    if (!videoNode || subtitles.length === 0) return

    const updateCaption = () => {
      const currentTime = videoNode.currentTime * 1000
      const activeSubtitle = subtitles.find(
        (s) => currentTime >= s.startTime && currentTime <= s.endTime
      )
      setCurrentCaption(activeSubtitle?.text || '')
    }

    videoNode.addEventListener('timeupdate', updateCaption)
    return () => videoNode.removeEventListener('timeupdate', updateCaption)
  }, [subtitles, videoNode])

  const handleLanguageSelect = (lang: Language) => {
    setLanguage(lang)
    setStep('user-check')
  }

  const handleNewUser = () => {
    setIsReturningUser(false)
    setStep('video')
  }

  const handleReturningUser = () => {
    console.log('Returning user selected, redirecting to login...')
    setIsReturningUser(true)
    // 状態更新後に確実にリダイレクト
    setTimeout(() => {
      console.log('Executing redirect to login page')
      window.location.href = '/login?from=onboarding&returning=true'
    }, 50)
  }

  const handleVideoEnd = () => {
    setStep('rabbit-name')
  }

  const handleRabbitNameSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (rabbitName.trim()) {
      localStorage.setItem('rabbitName', rabbitName.trim())
      setStep('user-name')
    }
  }

  const handleUserNameSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (userName.trim()) {
      localStorage.setItem('userName', userName.trim())
      localStorage.setItem('onboarding_completed', 'true')
      
      // 初回ユーザーでSupabase認証の場合、プロファイルを保存
      if (isFirstTime && authState.authMethod === 'supabase' && user) {
        console.log('Saving first time user profile to Supabase:', { userId: user.id, userName: userName.trim(), rabbitName })
        try {
          const success = await saveUserProfile(user.id, userName.trim(), rabbitName)
          if (success) {
            console.log('User profile saved successfully')
          } else {
            console.warn('Failed to save user profile, but continuing')
          }
        } catch (error) {
          console.error('Error saving user profile:', error)
        }
      } else {
        // ゲストユーザーの場合
        localStorage.setItem('auth_method', 'guest')
      }
      
      setTimeout(() => {
        window.location.href = '/'
      }, 100)
    }
  }

  const renderLanguageSelection = () => (
    <motion.div key="language-select" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="flex flex-col items-center justify-center min-h-screen p-4">
      <div className="w-full max-w-sm">
        <div className="glass-effect p-8 rounded-2xl shadow-xl text-center">
          <h1 className="text-2xl font-bold mb-6 text-gray-700">{t('onboarding.select_language')}</h1>
          <div className="flex flex-col space-y-3">
            {getSupportedLanguages().map((lang) => (
              <motion.button key={lang} onClick={() => handleLanguageSelect(lang as Language)}
                className="w-full px-4 py-3 bg-white/50 text-gray-800 font-semibold rounded-xl shadow-sm hover:bg-white/80 focus:outline-none focus:ring-2 focus:ring-white/50 transition-all duration-200 ease-in-out transform hover:scale-105"
                whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                {getLanguageLabel(lang as Language)}
              </motion.button>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  )

  const renderVideo = () => (
    <motion.div key="video" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}
      className="w-full h-full flex items-center justify-center">
      <div className="relative w-full h-full sm:max-h-96 sm:aspect-video max-w-2xl lg:max-w-xl">
        <video ref={videoRef} src={videoSrc} autoPlay playsInline onEnded={handleVideoEnd}
          className="w-full h-full object-contain sm:rounded-lg sm:shadow-2xl" />
        {currentCaption && (
          <div className="absolute left-0 right-0 px-2 sm:px-4 pointer-events-none text-center"
            style={{ bottom: isMobile ? '100px' : '20px' }}>
            <div className="bg-black/70 text-white text-center text-xs sm:text-sm md:text-base px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg inline-block"
              dangerouslySetInnerHTML={{ __html: currentCaption }} />
          </div>
        )}
      </div>
    </motion.div>
  )

  const renderRabbitNameStep = () => (
    <NameInputForm
      title={t('onboarding.rabbit_name_title')}
      description={t('onboarding.rabbit_intro')}
      value={rabbitName}
      onChange={(e) => setRabbitName(e.target.value)}
      onSubmit={handleRabbitNameSubmit}
      buttonText={t('next')}
      placeholder={t('onboarding.name_placeholder')}
      maxLength={20}
      t={t}
    />
  );

  const renderUserNameStep = () => (
    <NameInputForm
      title={t('onboarding.user_name_title')}
      description={t('onboarding.user_intro')}
      value={userName}
      onChange={(e) => setUserName(e.target.value)}
      onSubmit={handleUserNameSubmit}
      buttonText={t('complete')}
      placeholder={t('onboarding.name_placeholder')}
      maxLength={30}
      t={t}
    />
  );

  const renderUserCheckStep = () => (
    <motion.div 
      key="user-check" 
      initial={{ opacity: 0, y: 20 }} 
      animate={{ opacity: 1, y: 0 }} 
      exit={{ opacity: 0, y: -20 }}
      className="w-full flex justify-center items-center px-4"
    >
      <div className="w-full max-w-md">
        <div className="glass-effect p-8 rounded-2xl shadow-xl text-center">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
            className="w-20 h-20 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center mx-auto mb-6"
          >
                            <img src="/app_images/rabbit-stay.png" alt="TE・A・TE" className="w-12 h-12" />
          </motion.div>
          
          <h1 className="text-2xl font-bold text-text mb-4">
            {t('onboarding.user_check.title')}
          </h1>
          <p className="text-text/70 mb-8">
            {t('onboarding.user_check.description')}
          </p>
          
          <div className="space-y-4">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleNewUser}
              className="w-full bg-primary text-white py-3 px-6 rounded-xl font-semibold shadow-lg"
            >
              {t('onboarding.user_check.new_user')}
            </motion.button>
            
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleReturningUser}
              className="w-full bg-gray-100 text-gray-700 py-3 px-6 rounded-xl font-semibold border border-gray-300"
            >
              {t('onboarding.user_check.returning_user')}
            </motion.button>
          </div>
          
          <p className="text-xs text-gray-500 mt-6">
            {t('onboarding.user_check.help_text')}
          </p>
        </div>
      </div>
    </motion.div>
  )

  // ウェルカムアニメーションコンポーネント
  const WelcomeAnimation = () => (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-gradient-to-br from-primary/30 via-background to-secondary/30 z-50 flex items-center justify-center"
                  style={{ backgroundImage: "url('/app_images/opening.png')", backgroundSize: 'cover', backgroundPosition: 'center' }}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-primary/40 via-background/60 to-secondary/40" />
      <div className="relative z-10 text-center space-y-8 px-4">
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ 
            delay: 0.2,
            duration: 0.8,
            type: "spring",
            stiffness: 100
          }}
        >
          <img
            src="/TEATE.png"
            alt="TE・A・TE"
            className="h-20 w-auto mx-auto mb-6"
          />
        </motion.div>
        
        <motion.div
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.8, duration: 0.6 }}
          className="space-y-4"
        >
          <h1 className="text-3xl font-bold text-text">
            ようこそ！
          </h1>
          <p className="text-lg text-text/80 max-w-md mx-auto">
            TEATEへの初回ログインありがとうございます。<br />
            一緒に心の健康を育んでいきましょう。
          </p>
        </motion.div>
        
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: [0, 1.2, 1] }}
          transition={{ 
            delay: 1.4,
            duration: 0.6,
            type: "spring"
          }}
          className="text-6xl"
        >
          🐰
        </motion.div>
        
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 0] }}
          transition={{ 
            delay: 2.2,
            duration: 0.8,
            repeat: Infinity,
            repeatType: "reverse"
          }}
          className="text-sm text-text/60"
        >
          設定を開始しています...
        </motion.div>
      </div>
    </motion.div>
  )

  const renderStep = () => {
    switch (step) {
      case 'language': return renderLanguageSelection()
      case 'user-check': return renderUserCheckStep()
      case 'video': return renderVideo()
      case 'rabbit-name': return renderRabbitNameStep()
      case 'user-name': return renderUserNameStep()
      default: return null
    }
  }

  // ウェルカムアニメーション表示中の場合
  if (showWelcomeAnimation) {
    return <WelcomeAnimation />
  }

  const backgroundUrl = step === 'video'
                    ? (isMobile ? "url('/app_images/mobile-bg.png')" : "url('/app_images/bg.png')")
                : "url('/app_images/opening.png')";

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-cover bg-center transition-all duration-500" style={{ backgroundImage: backgroundUrl }}>
      <AnimatePresence mode="wait">
        {renderStep()}
      </AnimatePresence>
    </div>
  )
}
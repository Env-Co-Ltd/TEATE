'use client'

import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Globe, User, ArrowRight, Sparkles } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useLanguage } from '../providers/LanguageProvider'

// import { createSupabaseClient } from '../../lib/supabase'


type OnboardingStep = 'language' | 'auth' | 'video-animation' | 'animation' | 'rabbit-name' | 'user-name' | 'complete'

export default function OnboardingPage() {
  const router = useRouter()
  const { language, setLanguage, t, getSupportedLanguages, translateText } = useLanguage()
  
  const [step, setStep] = useState<OnboardingStep>('language')
  const [isClient, setIsClient] = useState(false)
  const [isInitialized, setIsInitialized] = useState(false)
  const [authMethod, setAuthMethod] = useState<'google' | 'guest' | null>(null)
  const [videoComplete, setVideoComplete] = useState(false)
  const [animationComplete, setAnimationComplete] = useState(false)
  const [rabbitName, setRabbitName] = useState('')
  const [userName, setUserName] = useState('')
  const [isMuted, setIsMuted] = useState(false)
  const [videoLoading, setVideoLoading] = useState(true)
  const [videoError, setVideoError] = useState(false)
  const [translatedTexts, setTranslatedTexts] = useState<{[key: string]: string}>({
    // 初期状態でのデフォルトテキスト（Hydrationエラーを防ぐため）
    'choose_language': 'Choose your language / 言語を選択してください',
    'lets_get_started': "Let's get started with your journey!",
    'supporting_mental_wellness': 'Supporting your mental wellness journey',
    'continue_as_guest': 'Continue as Guest',
    'data_secure': 'Your data is securely stored on your device',
    'video_not_supported': 'Your browser does not support the video tag.',
    'welcome_message': 'Welcome to your mental wellness journey!',
    'rabbit_intro': 'Meet your friend who will guide you through this journey.',
    'enter_rabbit_name': 'What would you like to name this friend?',
    'rabbit_name_placeholder': 'Enter a name',
    'next': 'Next',
    'enter_your_name': 'What should we call you?',
    'your_name_placeholder': 'Enter your name',
    'complete': 'Complete',
    'setup_complete': 'Setup Complete!',
    'redirecting': 'Redirecting to your dashboard...',
    'next_help': 'You can change the name later'
  })
  const [isTranslating, setIsTranslating] = useState(false)
  const [translationsInitialized, setTranslationsInitialized] = useState(false)

  // クライアントサイドでの初期化
  useEffect(() => {
    setIsClient(true)
  }, [])

  // 翻訳の初期化
  useEffect(() => {
    const initializeTranslations = async () => {
      // クライアントサイドでのみ実行、かつ翻訳が未初期化の場合のみ
      if (!isClient || !language || translationsInitialized) return
      
      console.log('Initializing translations for language:', language)
      
      const textsToTranslate = {
        'choose_language': 'Choose your language / 言語を選択してください',
        'lets_get_started': "Let's get started with your journey!",
        'lets_get_started_ja': '自分の旅をはじめよう！',
        'supporting_mental_wellness': 'Supporting your mental wellness journey',
        'supporting_mental_wellness_ja': 'あなたの心の健康をサポートします',
        'continue_as_guest': 'Continue as Guest',
        'continue_as_guest_ja': 'ゲストで始める',
        'data_secure': 'Your data is securely stored on your device',
        'data_secure_ja': 'データはデバイスに安全に保存されます',
        'video_not_supported': 'Your browser does not support the video tag.',
        'video_not_supported_ja': 'ビデオを再生できません',
        'welcome_message': 'Welcome to your mental wellness journey!',
        'welcome_message_ja': '心をサポートする旅へようこそ！',
        'welcome_sub_message':'I hope that you will find this journey helpful.',
        'welcome_sub_message_ja': 'この旅があなたの心をサポートすることを願っています。',
        'rabbit_intro': 'Meet your friend who will guide you through this journey.',
        'rabbit_intro_ja': 'この旅を導くあなたの友達に会いましょう。',
        'enter_rabbit_name': 'What would you like to name this friend?',
        'enter_rabbit_name_ja': 'この友達に何と名付けますか？',
        'rabbit_name_placeholder': 'Enter a name',
        'rabbit_name_placeholder_ja': '名前を入力してください',
        'next': 'next',
        'next_ja': '次へ',
        'next_help': 'You can change the name later',
        'next_help_ja': 'あとから変更できます',
        'enter_your_name': 'What should we call you?',
        'enter_your_name_ja': 'あなたの名前を教えてください',
        'your_name_placeholder': 'Enter your name ',
        'your_name_placeholder_ja': 'あなたの名前を入力してください',
        'complete': 'Complete',
        'complete_ja': '完了',
        'setup_complete': 'Setup Complete!',
        'setup_complete_ja': 'セットアップ完了！',
        'redirecting': 'Redirecting to your dashboard...',
        'redirecting_ja': 'ダッシュボードにリダイレクトしています...'
      }

      const translations: {[key: string]: string} = {}
      
      // 言語に応じてテキストを選択
      if (language === 'ja') {
        // 日本語の場合
        for (const [key, text] of Object.entries(textsToTranslate)) {
          if (key.endsWith('_ja')) {
            // 日本語テキストを使用
            const cleanKey = key.replace('_ja', '')
            translations[cleanKey] = text
            console.log(`Japanese text for ${cleanKey}:`, text)
          } else {
            // 英語テキストは使用しない（日本語テキストがある場合）
            if (!textsToTranslate[`${key}_ja`]) {
              translations[key] = text
              console.log(`English text for ${key} (no Japanese version):`, text)
            }
          }
        }
        setTranslatedTexts(prev => ({ ...prev, ...translations }))
      } else if (language === 'en') {
        // 英語の場合
        for (const [key, text] of Object.entries(textsToTranslate)) {
          if (!key.endsWith('_ja')) {
            translations[key] = text
            console.log(`English text for ${key}:`, text)
          }
        }
        setTranslatedTexts(prev => ({ ...prev, ...translations }))
      } else {
        // その他の言語の場合（中国語、韓国語、スペイン語、フランス語、ドイツ語、ヒンディー語、アラビア語）
        setIsTranslating(true)
        
        try {
          for (const [key, text] of Object.entries(textsToTranslate)) {
            if (!key.endsWith('_ja')) {
              try {
                // API翻訳を試みる
                const translation = await translateText(text)
                translations[key] = translation
                console.log(`${language} translation for ${key}:`, translation)
              } catch (error) {
                console.warn(`Translation failed for ${key}, using English:`, error)
                // 翻訳失敗時は英語を使用
                translations[key] = text
              }
            }
          }
        } finally {
          setIsTranslating(false)
        }
        
        console.log('Final translations:', translations)
        setTranslatedTexts(prev => ({ ...prev, ...translations }))
      }
      
      // 翻訳の初期化が完了したことをログ出力
      console.log('Translation initialization completed for language:', language)
      console.log('Updated translations:', translations)
      
      // 翻訳初期化完了フラグを設定
      setTranslationsInitialized(true)
    }

    if (isClient && language && !translationsInitialized) {
      initializeTranslations()
    }
  }, [language, isClient, translationsInitialized])

  // デバッグ用：現在のステップをログ出力
  useEffect(() => {
    if (isClient) {
      console.log('Current step:', step)
    }
  }, [step, isClient])

  useEffect(() => {
    if (!isClient) return
    
    // 初期化処理を一度だけ実行
    if (!isInitialized) {
      setIsInitialized(true)

    // 既存ユーザーかチェック
    const hasCompletedOnboarding = localStorage.getItem('onboarding_completed')
      const hasCompletedNames = localStorage.getItem('rabbitName') && localStorage.getItem('userName')
      
      if (hasCompletedOnboarding && hasCompletedNames) {
      router.push('/')
      return
    }
    }
  }, [isInitialized, router, isClient])

  const handleLanguageSelect = (lang: 'ja' | 'en' | 'zh' | 'ko' | 'es' | 'fr' | 'de' | 'hi' | 'ar') => {
    console.log('Language selected:', lang)
    setLanguage(lang)
    // 翻訳をリセットして新しい言語で再初期化
    setTranslationsInitialized(false)
    setTranslatedTexts({
      'choose_language': 'Choose your language / 言語を選択してください',
      'lets_get_started': "Let's get started with your journey!",
      'supporting_mental_wellness': 'Supporting your mental wellness journey',
      'continue_as_guest': 'Continue as Guest',
      'data_secure': 'Your data is securely stored on your device',
      'video_not_supported': 'Your browser does not support the video tag.',
      'welcome_message': 'Welcome to your mental wellness journey!',
      'rabbit_intro': 'Meet your friend who will guide you through this journey.',
      'enter_rabbit_name': 'What would you like to name this friend?',
      'rabbit_name_placeholder': 'Enter a name',
      'next': 'Next',
      'enter_your_name': 'What should we call you?',
      'your_name_placeholder': 'Enter your name',
      'complete': 'Complete',
      'setup_complete': 'Setup Complete!',
      'redirecting': 'Redirecting to your dashboard...',
      'next_help': 'You can change the name later'
    })
    setStep('auth')
  }

  const handleAuthSelect = async (method: 'google' | 'guest') => {
    setAuthMethod(method)
    
    if (method === 'google') {
      // 一時的にGoogle認証を無効化
      console.log('Google authentication is temporarily disabled')
      alert('Google認証は一時的に無効化されています。ゲストログインをご利用ください。')
      return
      
      // try {
      //   const supabase = createSupabaseClient()
      //   const { data, error } = await supabase.auth.signInWithOAuth({
      //     provider: 'google',
      //     options: {
      //       redirectTo: 'http://localhost:3001/auth/callback'
      //     }
      //   })

      //   if (error) {
      //     console.error('Google auth error:', error)
      //     return
      //   }

      //   // リダイレクトされるので、ここには到達しない
      // } catch (error) {
      //   console.error('Google auth error:', error)
      // }
    } else {
      // ゲストログインの処理
      localStorage.setItem('auth_method', 'guest')
      localStorage.setItem('user_id', `guest_${Date.now()}`)
      
      // 名前設定が完了しているかチェック
      const hasCompletedNames = localStorage.getItem('rabbitName') && localStorage.getItem('userName')
      console.log('hasCompletedNames:', hasCompletedNames)
      
      if (hasCompletedNames) {
        // 名前設定が完了している場合は、アニメーションステップに直接進む
        console.log('Names completed, going to animation step')
        setStep('animation')
      } else {
        // 名前設定が未完了の場合はビデオアニメーションを再生
        console.log('Names not completed, showing video animation step')
        // ビデオの状態をリセット
        setVideoLoading(true)
        setVideoError(false)
        setStep('video-animation')
      }
    }
  }

  const handleVideoComplete = () => {
    setVideoComplete(true)
    setTimeout(() => {
      setStep('animation')
    }, 1000)
  }

  const toggleMute = () => {
    setIsMuted(!isMuted)
  }

  const handleAnimationComplete = () => {
    setAnimationComplete(true)
    setTimeout(() => {
      setStep('rabbit-name')
    }, 1000)
  }

  const handleRabbitNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    if (value.length <= 20) {
      setRabbitName(value);
    }
  };

  const handleUserNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    if (value.length <= 30) {
      setUserName(value);
    }
  };

  const handleRabbitNameSubmit = () => {
    if (rabbitName.trim()) {
      localStorage.setItem('rabbitName', rabbitName.trim())
      setStep('user-name')
    }
  }

  const handleUserNameSubmit = () => {
    if (userName.trim()) {
      localStorage.setItem('userName', userName.trim())
      // 名前設定完了時にビデオを見たことを記録
      localStorage.setItem('has_seen_intro_video', 'true')
      localStorage.setItem('onboarding_completed', 'true')
      setStep('complete')
      
      setTimeout(() => {
        router.push('/')
      }, 2000)
    }
  }

  // クライアントサイドでのみレンダリング
  if (!isClient) {
    return (
      <div style={{
        minHeight: '100vh',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '2rem',
        position: 'relative',
        backgroundImage: "url('/opening.png')",
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        backgroundColor: 'transparent'
      }}>
        <div className="glass-effect max-w-md w-full flex flex-col items-center" style={{ 
          background: 'rgba(255, 255, 255, 0.8)',
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)',
          padding: '2rem 1.5rem',
          gap: '2rem',
          borderRadius: '24px'
        }}>
          <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
            <Globe className="w-12 h-12 text-[#3a4664] mx-auto mb-4" />
            <p style={{ 
              fontSize: '14px',
              color: '#3a4664',
              opacity: 0.8,
              lineHeight: '1.6',
              whiteSpace: 'pre-line'
            }}>
              Choose your language / 言語を選択してください
            </p>
          </div>
        </div>
      </div>
    )
  }

  const renderLanguageStep = () => {
    const languageLabels: { [key: string]: { label: string, nativeLabel: string } } = {
      'ja': { label: 'Japanese', nativeLabel: '日本語' },
      'en': { label: 'English', nativeLabel: 'English' },
      'zh': { label: 'Chinese', nativeLabel: '中文' },
      'ko': { label: 'Korean', nativeLabel: '한국어' },
      'es': { label: 'Spanish', nativeLabel: 'Español' },
      'fr': { label: 'French', nativeLabel: 'Français' },
      'de': { label: 'German', nativeLabel: 'Deutsch' },
      'hi': { label: 'Hindi', nativeLabel: 'हिन्दी' },
      'ar': { label: 'Arabic', nativeLabel: 'العربية' }
    }

    return (
      <div style={{
        width: 'auto',
        maxWidth: '100vw',
        zIndex: 10000,
        textAlign: 'center',
        padding: '1rem'
      }}>
        <div className="glass-effect max-w-md w-full flex flex-col items-center" style={{ 
          background: 'rgba(255, 255, 255, 0.8)',
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)',
          padding: '2rem 1.5rem',
          gap: '2rem',
          borderRadius: '24px'
        }}>
          <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
            <Globe className="w-12 h-12 text-[#3a4664] mx-auto mb-4" />
            <p style={{ 
              fontSize: '14px',
              color: '#3a4664',
              opacity: 0.8,
              lineHeight: '1.6',
              whiteSpace: 'pre-line'
            }}>
              {translatedTexts['choose_language'] || 'Choose your language / 言語を選択してください'}
            </p>
          </div>

          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {getSupportedLanguages().map((lang) => (
              <button
                key={lang}
                onClick={() => handleLanguageSelect(lang)}
                style={{
                  width: '100%',
                  height: '44px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0 16px',
                  background: language === lang ? 'rgba(58, 70, 100, 0.1)' : 'transparent',
                  border: '1px solid rgba(58, 70, 100, 0.2)',
                  borderRadius: '12px',
                  color: '#3a4664',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  fontSize: '16px'
                }}
              >
                <span style={{ fontWeight: language === lang ? '600' : '400' }}>
                  {languageLabels[lang].nativeLabel}
                </span>
                <span style={{ 
                  fontSize: '14px',
                  opacity: 0.6,
                  fontWeight: language === lang ? '500' : '400'
                }}>
                  {languageLabels[lang].label}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    )
  }

  const renderAuthStep = () => {
    console.log('Rendering auth step with language:', language)
    console.log('Translated texts:', translatedTexts)
    console.log('Is translating:', isTranslating)
    
    return (
      <div className="min-h-screen flex items-center justify-center bg-transparent">
        <div className="w-full flex justify-center items-center">
          <div className="glass-effect max-w-md w-full flex flex-col items-center" style={{ 
            background: 'rgba(255, 255, 255, 0.8)',
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)',
            padding: '2rem 1.5rem',
            gap: '2rem',
            borderRadius: '24px'
          }}>
            <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
              <h1 style={{ 
                fontSize: '24px',
                fontWeight: '700',
                color: '#3a4664',
                marginBottom: '12px',
                lineHeight: '1.4',
                whiteSpace: 'pre-line'
              }}>
                {isTranslating ? (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                    <div style={{
                      width: '16px',
                      height: '16px',
                      border: '2px solid rgba(58, 70, 100, 0.3)',
                      borderTop: '2px solid #3a4664',
                      borderRadius: '50%',
                      animation: 'spin 1s linear infinite'
                    }} />
                    <span>Translating...</span>
                  </div>
                ) : (
                  translatedTexts['lets_get_started'] || "Let's get started with your journey!"
                )}
        </h1>
              <p style={{ 
                fontSize: '14px',
                color: '#3a4664',
                opacity: 0.8,
                lineHeight: '1.6',
                whiteSpace: 'pre-line'
              }}>
                {isTranslating ? 'Please wait while we translate the content...' : (
                  translatedTexts['supporting_mental_wellness'] || 'Supporting your mental wellness journey'
                )}
        </p>
      </div>

            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <button
          onClick={() => handleAuthSelect('google')}
                style={{ 
                  width: '100%',
                  padding: '0',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                <img
                  src="/web_neutral_rd_ctn@2x.png"
                  alt="Googleでログイン"
                  style={{ 
                    width: '100%',
                    maxWidth: '320px',
                    margin: '0 auto',
                    display: 'block'
                  }}
                />
              </button>

              <button
                onClick={() => handleAuthSelect('guest')}
                disabled={isTranslating}
                style={{
                  width: '100%',
                  height: '44px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  background: 'white',
                  color: '#3a4664',
                  border: 'none',
                  borderRadius: '12px',
                  cursor: isTranslating ? 'not-allowed' : 'pointer',
                  fontSize: '16px',
                  fontWeight: '500',
                  padding: '0 16px',
                  opacity: isTranslating ? 0.6 : 1
                }}
              >
                <User size={18} />
                <span>{isTranslating ? 'Translating...' : (translatedTexts['continue_as_guest'] || 'Continue as Guest')}</span>
              </button>
            </div>

            <p style={{ 
              fontSize: '12px',
              color: '#3a4664',
              opacity: 0.5,
              textAlign: 'center',
              marginTop: '1rem'
            }}>
              {isTranslating ? 'Please wait...' : (translatedTexts['data_secure'] || 'Your data is securely stored on your device')}
            </p>
          </div>
        </div>
        
        <style jsx>{`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    )
  }

  const renderVideoAnimationStep = () => {
    console.log('Rendering video animation step')
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ 
          position: 'relative',
          backgroundImage: "url('/opening.png')",
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat'
        }}
      >
        <div className="relative w-full h-full flex items-center justify-center p-4">
          {videoLoading && (
            <div style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              color: 'white',
              fontSize: '18px',
              zIndex: 150
            }}>
              Loading video...
            </div>
          )}
          
          {videoError && (
            <div style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              color: 'white',
              fontSize: '18px',
              textAlign: 'center',
              zIndex: 150
            }}>
              <p>Video could not be loaded.</p>
              <button
                onClick={() => {
                  setVideoError(false)
                  setVideoLoading(true)
                  // ビデオを再読み込み
                  const video = document.querySelector('video') as HTMLVideoElement
                  if (video) {
                    video.load()
                  }
                }}
                style={{
                  marginTop: '10px',
                  padding: '8px 16px',
                  background: 'rgba(255, 255, 255, 0.2)',
                  border: 'none',
                  borderRadius: '8px',
                  color: 'white',
                  cursor: 'pointer'
                }}
              >
                Retry
              </button>
            </div>
          )}
          
          <video
            autoPlay
            muted={isMuted}
            playsInline
            onEnded={handleVideoComplete}
            onLoadStart={() => {
              console.log('Video loading started')
              setVideoLoading(true)
              setVideoError(false)
            }}
            onCanPlay={() => {
              console.log('Video can play')
              setVideoLoading(false)
            }}
            onError={(e) => {
              console.error('Video error:', e)
              setVideoError(true)
              setVideoLoading(false)
            }}
            onLoadedData={() => {
              console.log('Video data loaded')
              setVideoLoading(false)
            }}
            onPlay={() => {
              console.log('Video started playing')
              setVideoLoading(false)
            }}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              maxWidth: '70vw',
              maxHeight: '70vh',
              borderRadius: '20px',
              boxShadow: '0 20px 40px rgba(0, 0, 0, 0.3)',
              backgroundColor: 'white',
              zIndex: 100,
              display: 'block',
              minHeight: '200px',
              opacity: videoLoading ? 0.5 : 1
            }}
          >
            <source src="/opening.mp4" type="video/mp4" />
            <p style={{ color: 'white', textAlign: 'center', padding: '20px' }}>
              {translatedTexts['video_not_supported'] || 'Your browser does not support the video tag.'}
            </p>
          </video>

          {/* ミュートボタン */}
          <button
            onClick={toggleMute}
            style={{
              position: 'absolute',
              top: '20px',
              right: '20px',
              background: 'rgba(0, 0, 0, 0.5)',
              color: 'white',
              border: 'none',
              borderRadius: '50%',
              width: '40px',
              height: '40px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              zIndex: 200
            }}
          >
            {isMuted ? '🔇' : '🔊'}
          </button>
        </div>
      </div>
    )
  }

  const renderAnimationStep = () => (
    <div className="w-full flex justify-center items-center px-4">
      <div className="w-full max-w-[400px]">
        <div className="glass-effect" style={{ 
          background: 'rgba(255, 255, 255, 0.85)',
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)',
          borderRadius: '24px',
          padding: '2rem 1.5rem',
          textAlign: 'center'
        }}>
      <motion.div
        initial={{ scale: 0, rotate: -180 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ duration: 1, ease: "easeOut" }}
        className="relative"
            style={{ marginBottom: '2rem' }}
      >
        <div className="w-32 h-32 mx-auto relative">
          <motion.div
            className="absolute inset-0 bg-gradient-to-br from-primary/30 to-secondary/30 rounded-full"
            animate={{ 
              scale: [1, 1.2, 1],
              opacity: [0.5, 0.8, 0.5]
            }}
            transition={{ 
              duration: 2,
              repeat: Infinity,
              ease: "easeInOut"
            }}
          />
              <img
                src="/rabbit-stay.png"
                alt="Rabbit"
                className="relative z-10 w-20 h-20"
          />
        </div>

        {/* Sparkles */}
        {[...Array(8)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-2 h-2 bg-yellow-400 rounded-full"
            style={{
              left: '50%',
              top: '50%',
              transformOrigin: `0 ${60 + i * 10}px`,
              transform: `rotate(${i * 45}deg) translateY(-${60 + i * 10}px)`
            }}
            animate={{
              opacity: [0, 1, 0],
              scale: [0, 1, 0]
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              delay: i * 0.2
            }}
          />
        ))}
      </motion.div>

          <div className="space-y-4 text-center">
            <h1 style={{
              fontSize: '24px',
              fontWeight: '700',
              color: '#3a4664',
              marginBottom: '12px',
              lineHeight: '1.4',
              whiteSpace: 'pre-line'
            }}>
              {translatedTexts['welcome_message'] || 'Welcome to your mental wellness journey!'}
        </h1>
            <p style={{
              fontSize: '14px',
              color: '#3a4664',
              opacity: 0.8,
              lineHeight: '1.6',
              whiteSpace: 'pre-line'
            }}>
              {translatedTexts['welcome_sub_message'] || 'I hope that you will find this journey helpful.'}
        </p>
          </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2 }}
            className="space-y-2 mt-6"
      >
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
            <p style={{
              fontSize: '14px',
              color: '#3a4664',
              opacity: 0.8
            }}>
              {translatedTexts['setup_complete'] || 'Setup Complete!'}
        </p>
      </motion.div>

      {/* Auto-advance after animation */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 4 }}
        onAnimationComplete={handleAnimationComplete}
      />
        </div>
      </div>
    </div>
  )

  const renderRabbitNameStep = () => (
    <div className="w-full flex justify-center items-center px-4">
      <div className="w-full max-w-[400px]">
        <div className="glass-effect" style={{ 
          background: 'rgba(255, 255, 255, 0.85)',
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)',
          borderRadius: '24px',
          padding: '2rem 1.5rem',
          textAlign: 'center'
        }}>
          <h1 style={{
            fontSize: '24px',
            fontWeight: '700',
            color: '#3a4664',
            marginBottom: '12px',
            lineHeight: '1.4',
            whiteSpace: 'pre-line'
          }}>
            {translatedTexts['enter_rabbit_name'] || 'What would you like to name this friend?'}
        </h1>
          
          <p style={{
            fontSize: '14px',
            color: '#3a4664',
            opacity: 0.8,
            marginBottom: '24px',
            whiteSpace: 'pre-line',
            lineHeight: '1.6'
          }}>
            {translatedTexts['rabbit_intro'] || 'Meet your friend who will guide you through this journey.'}
        </p>

          <div className="mb-3">
        <input
          type="text"
          value={rabbitName}
              onChange={handleRabbitNameChange}
              placeholder={translatedTexts['rabbit_name_placeholder'] || 'Enter a name'}
              style={{
                width: '100%',
                height: '44px',
                padding: '0 16px',
                fontSize: '16px',
                textAlign: 'center',
                color: '#3a4664',
                background: 'white',
                border: 'none',
                borderRadius: '12px',
                outline: 'none'
              }}
            />
          </div>

          <div style={{ width: '100%', marginBottom: '8px' }}>
            <button
          onClick={handleRabbitNameSubmit}
          disabled={!rabbitName.trim()}
              style={{
                width: '100%',
                height: '44px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                background: 'transparent',
                color: '#3a4664',
                border: 'none',
                cursor: 'pointer',
                opacity: !rabbitName.trim() ? '0.5' : '1',
                fontSize: '16px',
                fontWeight: '500'
              }}
            >
              <span>{translatedTexts['next'] || 'Next'}</span>
              <div style={{
                width: '32px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: '#3a4664',
                borderRadius: '50%'
              }}>
                <ArrowRight size={18} color="white" />
              </div>
            </button>
      </div>

          <p style={{
            fontSize: '12px',
            color: '#3a4664',
            opacity: '0.5',
            marginTop: '16px'
          }}>
            {translatedTexts['next_help'] || 'あとから変更できます'}
          </p>
        </div>
      </div>
    </div>
  )

  const renderUserNameStep = () => (
    <div className="w-full flex justify-center items-center px-4">
      <div className="w-full max-w-[400px]">
        <div className="glass-effect" style={{ 
          background: 'rgba(255, 255, 255, 0.85)',
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)',
          borderRadius: '24px',
          padding: '2rem 1.5rem',
          textAlign: 'center'
        }}>
          <h1 style={{
            fontSize: '24px',
            fontWeight: '700',
            color: '#3a4664',
            marginBottom: '12px',
            lineHeight: '1.4',
            whiteSpace: 'pre-line'
          }}>
            {translatedTexts['enter_your_name'] || 'What should we call you?'}
        </h1>
          
          <p style={{
            fontSize: '14px',
            color: '#3a4664',
            opacity: 0.8,
            marginBottom: '24px',
            whiteSpace: 'pre-line',
            lineHeight: '1.6'
          }}>
            {translatedTexts['rabbit_intro'] || 'Meet your companion who will guide you through this journey.'}
        </p>

          <div className="mb-3">
        <input
          type="text"
          value={userName}
              onChange={handleUserNameChange}
              placeholder={translatedTexts['your_name_placeholder'] || 'Enter your name (max 30 characters)'}
              style={{
                width: '100%',
                height: '44px',
                padding: '0 16px',
                fontSize: '16px',
                textAlign: 'center',
                color: '#3a4664',
                background: 'white',
                border: 'none',
                borderRadius: '12px',
                outline: 'none'
              }}
            />
          </div>

          <div style={{ width: '100%', marginBottom: '8px' }}>
            <button
          onClick={handleUserNameSubmit}
          disabled={!userName.trim()}
              style={{
                width: '100%',
                height: '44px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                background: 'transparent',
                color: '#3a4664',
                border: 'none',
                cursor: 'pointer',
                opacity: !userName.trim() ? '0.5' : '1',
                fontSize: '16px',
                fontWeight: '500'
              }}
            >
              <span>{translatedTexts['next'] || 'Next'}</span>
              <div style={{
                width: '32px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: '#3a4664',
                borderRadius: '50%'
              }}>
                <ArrowRight size={18} color="white" />
              </div>
            </button>
      </div>

          <p style={{
            fontSize: '12px',
            color: '#3a4664',
            opacity: '0.5',
            marginTop: '16px'
          }}>
            {translatedTexts['next_help'] || 'あとから変更できます'}
          </p>
        </div>
      </div>
    </div>
  )

  const renderCompleteStep = () => (
    <div className="w-full flex justify-center items-center px-4">
      <div className="w-full max-w-[400px]">
        <div className="glass-effect" style={{ 
          background: 'rgba(255, 255, 255, 0.85)',
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)',
          borderRadius: '24px',
          padding: '2rem 1.5rem',
          textAlign: 'center'
        }}>
      <motion.div
        animate={{ 
          rotate: [0, 5, -5, 0],
          scale: [1, 1.1, 1]
        }}
        transition={{ 
          duration: 2,
          repeat: Infinity,
          ease: "easeInOut"
        }}
            className="relative"
            style={{ marginBottom: '2rem' }}
          >
            <div className="w-32 h-32 mx-auto relative">
              <motion.div
                className="absolute inset-0 bg-gradient-to-br from-primary/30 to-secondary/30 rounded-full"
                animate={{
                  scale: [1, 1.2, 1],
                  opacity: [0.5, 0.8, 0.5]
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
              />
              <img
                src="/rabbit-stay.png"
                alt="Rabbit"
                className="relative z-10 w-20 h-20"
              />
            </div>

            {/* Sparkles */}
            {[...Array(8)].map((_, i) => (
              <motion.div
                key={i}
                className="absolute w-2 h-2 bg-yellow-400 rounded-full"
                style={{
                  left: '50%',
                  top: '50%',
                  transformOrigin: `0 ${60 + i * 10}px`,
                  transform: `rotate(${i * 45}deg) translateY(-${60 + i * 10}px)`
                }}
                animate={{
                  opacity: [0, 1, 0],
                  scale: [0, 1, 0]
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  delay: i * 0.2
                }}
              />
            ))}
      </motion.div>

          <div className="space-y-4 text-center">
            <h1 style={{
              fontSize: '24px',
              fontWeight: '700',
              color: '#3a4664',
              marginBottom: '12px',
              lineHeight: '1.4',
              whiteSpace: 'pre-line'
            }}>
              {translatedTexts['setup_complete'] || 'Setup Complete!'}
        </h1>
            <p style={{
              fontSize: '14px',
              color: '#3a4664',
              opacity: 0.8,
              lineHeight: '1.6',
              whiteSpace: 'pre-line'
            }}>
              {translatedTexts['redirecting'] || 'Redirecting to your dashboard...'}
        </p>
      </div>

      <motion.div
        animate={{ opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 2, repeat: Infinity }}
            className="flex justify-center mt-6"
      >
        <Sparkles className="w-8 h-8 text-yellow-400" />
      </motion.div>
        </div>
      </div>
    </div>
  )

  return (
    <div style={{
      minHeight: '100vh',
      width: '100%',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      padding: '2rem',
      position: 'relative',
      backgroundImage: "url('/opening.png')",
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat',
      backgroundColor: 'transparent'
    }}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={step}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="w-full"
        >
          {step === 'language' && (
            <div className="min-h-screen flex flex-col justify-center items-center">
              {renderLanguageStep()}
            </div>
          )}
          
          {step === 'auth' && (
            <div className="min-h-screen flex items-center justify-center">
              {renderAuthStep()}
            </div>
          )}
          
          {step === 'video-animation' && (
            <div className="w-full h-full">
              {renderVideoAnimationStep()}
            </div>
          )}

          {step === 'animation' && (
            <div className="h-full w-full">
              {renderAnimationStep()}
            </div>
          )}
          
          {step === 'rabbit-name' && (
            <div className="min-h-screen flex items-center justify-center">
              {renderRabbitNameStep()}
            </div>
          )}
          
          {step === 'user-name' && (
            <div className="min-h-screen flex items-center justify-center">
              {renderUserNameStep()}
            </div>
          )}
          
          {step === 'complete' && (
            <div className="min-h-screen flex items-center justify-center">
              {renderCompleteStep()}
            </div>
          )}
        </motion.div>
        </AnimatePresence>
    </div>
  )
}
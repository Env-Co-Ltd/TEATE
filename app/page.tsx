'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import Image from 'next/image'
import { useLanguage } from './providers/LanguageProvider'
import { useSupabase } from './providers/SupabaseProvider'
import { Header } from './components/Header'
import WeatherWidget from './components/WeatherWidget'
import { MoodSlider } from './components/MoodSlider'
import { QuickActions } from './components/QuickActions'
import { SupabaseTestPanel } from './components/SupabaseTestPanel'
import { SupabaseSecurityPanel } from './components/SupabaseSecurityPanel'
import { ConnectionStatus } from './components/ConnectionStatus'
import { NotificationManager } from './components/NotificationManager'
import { moodMessages } from './providers/MessageLanguageProvider'

// 気分メッセージ機能
const getDailyMessage = (moodLevel: number, lang: string) => {
  const messageKeys = [
    `mood.message.${moodLevel}.1`,
    `mood.message.${moodLevel}.2`,
    `mood.message.${moodLevel}.3`,
    `mood.message.${moodLevel}.4`,
    `mood.message.${moodLevel}.5`
  ];

  // 日付に基づいてランダムなメッセージを選択（同じ日は同じメッセージ）
  const today = new Date().toDateString();
  const seed = today.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const randomIndex = seed % messageKeys.length;

  return messageKeys[randomIndex];
};

const localeMap: { [key in 'ja' | 'en' | 'zh' | 'ko' | 'es' | 'fr' | 'de' | 'hi' | 'ar']: string } = {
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



export default function HomePage() {
  const { t, language } = useLanguage()
  const { user, isConnected, authState, loading, loadUserProfile, checkIsFirstTimeUser, supabase } = useSupabase()
  const router = useRouter()
  const [currentTime, setCurrentTime] = useState(new Date())
  const [userName, setUserName] = useState('')
  const [rabbitName, setRabbitName] = useState('')
  const [showTestPanel, setShowTestPanel] = useState(false)
  const [showSecurityPanel, setShowSecurityPanel] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [currentMood, setCurrentMood] = useState(3) // 現在の気分レベル
  const [loggedMood, setLoggedMood] = useState<number | null>(null) // 記録された気分レベル
  const [hasLoggedToday, setHasLoggedToday] = useState(false)
  const [authSuccessMessage, setAuthSuccessMessage] = useState<string | null>(null)
  const [isFirstTimeUser, setIsFirstTimeUser] = useState(false)
  const [hasUserData, setHasUserData] = useState(true) // ユーザーデータが存在するかどうか

  useEffect(() => {
    // URLパラメータから認証成功メッセージを確認
    const urlParams = new URLSearchParams(window.location.search)
    const authSuccess = urlParams.get('auth_success') === 'true'
    const returningUser = urlParams.get('returning_user') === 'true'
    
    if (authSuccess) {
      // Supabaseログイン成功時は確実にauth_methodとonboarding_completedを設定
      localStorage.setItem('auth_method', 'supabase')
      localStorage.setItem('onboarding_completed', 'true')
      
      if (returningUser) {
        setAuthSuccessMessage(t('home.auth_success_returning'))
      } else {
        setAuthSuccessMessage(t('home.auth_success_new'))
      }
      
      // URLパラメータをクリア
      const newUrl = window.location.pathname
      window.history.replaceState({}, '', newUrl)
      
      // 3秒後にメッセージを非表示
      setTimeout(() => {
        setAuthSuccessMessage(null)
      }, 3000)
      
      // 認証状態を即座に再確認
      setTimeout(() => {
        setIsLoading(false)
      }, 100)
    }
  }, [t])

  useEffect(() => {
    // 認証状態に基づいてリダイレクト
    if (!loading && authState.shouldRedirect && authState.redirectTo) {
      console.log('Redirecting to:', authState.redirectTo)
      router.push(authState.redirectTo)
      return
    }
    
    // 認証済みでオンボーディング完了の場合、ローディングを終了
    if (!loading && authState.isAuthenticated && authState.isOnboardingCompleted) {
      console.log('Auth completed, stopping loading')
      setIsLoading(false)
    }
    
    // Supabaseユーザーがログイン済みの場合、即座にローディングを終了
    if (!loading && user && authState.authMethod === 'supabase') {
      console.log('Supabase user logged in, stopping loading immediately')
      setIsLoading(false)
      // 今日の気分ログをリフレッシュするためのイベントを発行
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('refreshMoodData'))
      }, 500)
    }
  }, [authState, loading, router, user])

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)

    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    const loadUserData = async () => {
      if (!isLoading) {
        let finalUserName = 'あなた'
        let finalRabbitName = 'ぴょん'
        let hasData = false
        
        // ローカルストレージから取得
        const savedUserName = localStorage.getItem('userName')
        const savedRabbitName = localStorage.getItem('rabbitName')
        
        // 初回ユーザーかどうかをチェック
        if (user && checkIsFirstTimeUser) {
          try {
            const isFirstTime = await checkIsFirstTimeUser(user.id)
            setIsFirstTimeUser(isFirstTime)
            console.log('First time user check:', isFirstTime)
          } catch (error) {
            console.error('Error checking first time user:', error)
          }
        }
        
        // データの存在をより包括的にチェック
        const checkUserData = () => {
          // ローカルストレージのデータをチェック
          const localDataExists = !!(
            savedUserName || 
            savedRabbitName ||
            localStorage.getItem('onboarding_completed') === 'true' ||
            // 気分ログの存在をチェック
            Object.keys(localStorage).some(key => key.startsWith('mood_')) ||
            // 感謝ログの存在をチェック
            Object.keys(localStorage).some(key => key.startsWith('gratitude_')) ||
            // 呼吸セッションの存在をチェック
            localStorage.getItem('breathing_sessions') ||
            // パニック発作ログの存在をチェック
            localStorage.getItem('panic_attack_logs') ||
            // トレーニング気分の存在をチェック
            Object.keys(localStorage).some(key => key.startsWith('training_moods_'))
          )
          
          return localDataExists
        }
        
        if (user && loadUserProfile) {
          // Supabaseからプロファイルを読み込み
          try {
            const profile = await loadUserProfile(user.id)
            
            // Supabaseのデータベースからデータ存在をチェック
            const checkSupabaseData = async () => {
              try {
                // 各テーブルからデータの存在をチェック
                const [moodCount, breathingCount, gratitudeCount] = await Promise.all([
                  supabase.from('mood_logs').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
                  supabase.from('breathing_sessions').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
                  supabase.from('gratitude_logs').select('id', { count: 'exact', head: true }).eq('user_id', user.id)
                ])
                
                const hasSupabaseData = (moodCount.count || 0) > 0 || 
                                      (breathingCount.count || 0) > 0 || 
                                      (gratitudeCount.count || 0) > 0
                
                console.log('Supabase data check:', {
                  moodLogs: moodCount.count || 0,
                  breathingSessions: breathingCount.count || 0,
                  gratitudeLogs: gratitudeCount.count || 0,
                  hasData: hasSupabaseData
                })
                
                return hasSupabaseData
              } catch (error) {
                console.error('Error checking Supabase data:', error)
                return false
              }
            }
            
            if (profile) {
              console.log('Loaded profile from Supabase:', profile)
              
              // ローカルストレージの名前を優先（以前の要求に基づく）
              finalUserName = savedUserName || profile.userName || 'あなた'
              finalRabbitName = savedRabbitName || profile.rabbitName || 'ぴょん'
              hasData = true
              
              console.log('Name priority check:', {
                savedUserName,
                profileUserName: profile.userName,
                finalUserName,
                savedRabbitName,
                profileRabbitName: profile.rabbitName,
                finalRabbitName
              })
            } else {
              // Supabaseにプロファイルがない場合でも、他のデータをチェック
              const hasLocalData = checkUserData()
              const hasSupabaseData = await checkSupabaseData()
              
              hasData = hasLocalData || hasSupabaseData
              
              if (hasData) {
                finalUserName = savedUserName || 'あなた'
                finalRabbitName = savedRabbitName || 'ぴょん'
              }
              
              console.log('Data existence check:', {
                hasLocalData,
                hasSupabaseData,
                finalHasData: hasData,
                savedUserName,
                savedRabbitName,
                finalUserName,
                finalRabbitName
              })
            }
          } catch (error) {
            console.error('Error loading user profile:', error)
            // エラーの場合はローカルデータをチェック
            hasData = checkUserData()
            if (hasData) {
              finalUserName = savedUserName || 'あなた'
              finalRabbitName = savedRabbitName || 'ぴょん'
            }
            
            console.log('Error case - using local data:', {
              savedUserName,
              savedRabbitName,
              finalUserName,
              finalRabbitName
            })
          }
        } else {
          // ログインしていない場合はローカルストレージから取得
          hasData = checkUserData()
          if (hasData) {
            finalUserName = savedUserName || 'あなた'
            finalRabbitName = savedRabbitName || 'ぴょん'
          }
          
          console.log('No user login - using local data:', {
            savedUserName,
            savedRabbitName,
            finalUserName,
            finalRabbitName,
            hasData
          })
        }
        
        setUserName(finalUserName)
        setRabbitName(finalRabbitName)
        setHasUserData(hasData)
        
        // デバッグ情報をログ出力
        console.log('User data loading result:', {
          user: !!user,
          savedUserName,
          savedRabbitName,
          finalUserName,
          finalRabbitName,
          hasData,
          authState,
          isOnboardingCompleted: authState.isOnboardingCompleted,
          shouldShowFirstTimeSetup: !hasData && !authState.isOnboardingCompleted,
          localStorageKeys: Object.keys(localStorage).filter(key => 
            key.includes('userName') || key.includes('rabbitName') || key.includes('onboarding')
          )
        })

        // 今日の記録された気分をチェック
        const today = new Date().toDateString()
        const savedMood = localStorage.getItem(`mood_${today}`)
        if (savedMood) {
          const moodLevel = parseInt(savedMood, 10)
          setLoggedMood(moodLevel)
          setCurrentMood(moodLevel)
        }

        // 認証状態のデバッグ情報をログ出力 - コメントアウト
        // console.log('Home page auth state:', {
        //   user: user,
        //   isConnected: isConnected,
        //   authMethod: localStorage.getItem('auth_method'),
        //   userId: localStorage.getItem('user_id')
        // })

        // Supabaseテストパネルの表示判定 - コメントアウト
        // const hasSeenTest = localStorage.getItem('supabase_test_seen')
        // if (!hasSeenTest && !isConnected) {
        //   setShowTestPanel(true)
        //   localStorage.setItem('supabase_test_seen', 'true')
        // }

        // セキュリティパネルの表示判定 - コメントアウト
        // const hasSeenSecurity = localStorage.getItem('supabase_security_seen')
        // if (!hasSeenSecurity && isConnected) {
        //   setShowSecurityPanel(true)
        //   localStorage.setItem('supabase_security_seen', 'true')
        // }
      }
    }
    
    loadUserData()
  }, [isLoading, isConnected, user, loadUserProfile, checkIsFirstTimeUser])

  const getTimeBasedGreeting = () => {
    const hour = currentTime.getHours()
    if (hour < 6) return t('greeting.morning')
    if (hour < 12) return t('greeting.morning')
    if (hour < 18) return t('greeting.afternoon')
    return t('greeting.evening')
  }

  // 気分レベルごとにランダムなメッセージキーを生成
  const getRandomMoodMessageKey = (moodLevel: number) => {
    const today = new Date().toDateString();
    const seed = today.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) + moodLevel;
    const idx = (seed % 5) + 1;
    return `mood.message.${moodLevel}.${idx}`;
  };

  const handleMoodChange = (mood: number) => {
    setCurrentMood(mood)
  }

  const handleLogStatusChange = (hasLogged: boolean) => {
    setHasLoggedToday(hasLogged)
    if (hasLogged) {
      setLoggedMood(currentMood) // 記録時に現在の気分を保存
    } else {
      setLoggedMood(null) // 記録がリセットされたらnullに
    }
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

  // データがない場合の初回セットアップ画面を表示する条件
  const shouldShowFirstTimeSetup = !hasUserData && !authState.isOnboardingCompleted
  
  // データがない場合の初回セットアップ画面
  const renderFirstTimeSetup = () => (
    <div className="min-h-screen bg-gradient-to-br from-[#e6f3ff] via-[#f0f8ff] to-[#f5f0ff] text-text flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md mx-auto p-6 space-y-6 text-center"
      >
        {/* ロゴ */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <Image
            src="/TEATE.png"
            alt="TE・A・TE"
            width={120}
            height={60}
            className="mx-auto mb-6"
            priority
          />
        </motion.div>

                 {/* メインメッセージ */}
         <motion.div
           initial={{ y: 20, opacity: 0 }}
           animate={{ y: 0, opacity: 1 }}
           transition={{ delay: 0.4 }}
           className="glass-effect rounded-2xl p-6 shadow-xl border border-white/50 bg-white/20 backdrop-blur-md"
         >
           <div className="space-y-4">
             <div className="text-6xl">📊</div>
             <h2 className="text-xl font-bold text-text">
               {t('first_time.no_data')}
             </h2>
             <p className="text-text/80 text-sm leading-relaxed whitespace-pre-line">
               {t('first_time.welcome_message')}
             </p>
           </div>
         </motion.div>

         {/* アクションボタン */}
         <motion.div
           initial={{ y: 20, opacity: 0 }}
           animate={{ y: 0, opacity: 1 }}
           transition={{ delay: 0.6 }}
           className="space-y-3"
         >
           <motion.button
             whileHover={{ scale: 1.05 }}
             whileTap={{ scale: 0.95 }}
             onClick={() => router.push('/onboarding')}
             className="w-full bg-gradient-to-r from-primary to-secondary text-white py-3 px-6 rounded-xl font-semibold shadow-lg flex items-center justify-center gap-2"
           >
             <span>🐰</span>
             <span>{t('first_time.start_button')}</span>
           </motion.button>
           
           <p className="text-xs text-text/60">
             {t('first_time.start_description')}
           </p>
         </motion.div>

        {/* 装飾的な要素 */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="flex justify-center space-x-4 pt-4"
        >
          {['🌸', '🌿', '✨'].map((emoji, i) => (
            <motion.div
              key={i}
              animate={{
                y: [0, -10, 0],
                opacity: [0.5, 1, 0.5]
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                delay: i * 0.3
              }}
              className="text-2xl"
            >
              {emoji}
            </motion.div>
          ))}
        </motion.div>
      </motion.div>
    </div>
  )

  // データがない場合は初回セットアップ画面を表示
  if (shouldShowFirstTimeSetup) {
    return renderFirstTimeSetup()
  }

  return (
    <>
      <Header />
      <div className="min-h-screen bg-gradient-to-br from-[#e6f3ff] via-[#f0f8ff] to-[#f5f0ff] text-text">
        <main className="p-4 pt-10">
          <div className="max-w-md mx-auto space-y-8">
            {/* 接続ステータス表示 */}
            <div className="flex justify-center">
              <ConnectionStatus />
            </div>

            {/* 認証成功メッセージ */}
            {authSuccessMessage && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex justify-center"
              >
                <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-2 rounded-lg text-sm text-center max-w-sm">
                  {authSuccessMessage}
                </div>
              </motion.div>
            )}

            {/* グリーティングと日付 */}
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-center relative"
              style={{ marginTop: '15px', marginBottom: '15px' }}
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


            {/* 天気ウィジェット */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 }}
              style={{ marginTop: '10px' }}
            >
              <div
                className="rounded-2xl p-4 w-full max-w-xs mx-auto"
                style={{ backgroundColor: 'rgba(166, 218, 244, 0.2)' }}
              >
                <div className="flex justify-center">
                  <WeatherWidget />
                </div>
              </div>
            </motion.div>

            {/* Supabase Test Panel - コメントアウト */}
            {/* {showTestPanel && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
              >
                <SupabaseTestPanel />
              </motion.div>
            )} */}

            {/* Supabase Security Panel - コメントアウト */}
            {/* {showSecurityPanel && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
              >
                <SupabaseSecurityPanel />
              </motion.div>
            )} */}

            {/* 気分スライダー */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              style={{ marginTop: '15px' }}
            >
              <h2 className="text-lg text-center font-semibold text-text">{t('mood.question')}</h2>
              <MoodSlider
                onMoodChange={handleMoodChange}
                onLogStatusChange={handleLogStatusChange}
              />
            </motion.div>

            {/* 固定メッセージ */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              style={{ marginTop: '15px' }}
            >
              <div className="text-center">
                <div className="glass-effect rounded-2xl p-2 shadow-xl border border-white/50 bg-white/20 backdrop-blur-md max-w-md mx-auto">
                  <p className="text-base text-text leading-relaxed">
                    {!hasLoggedToday
                      ? t('default.mood.message')
                      : (() => {
                          // 記録された気分レベルを使用（スライダーの現在位置ではなく）
                          const moodLevel = loggedMood || currentMood
                          const msgs = moodMessages[language]?.[moodLevel] || moodMessages['ja'][moodLevel];
                          if (!msgs) return t('default.mood.message');
                          // 日付に基づいてランダムなメッセージを選択（同じ日は同じメッセージ）
                          const today = new Date().toDateString();
                          const seed = today.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) + moodLevel;
                          const randomIndex = seed % msgs.length;
                          return msgs[randomIndex];
                        })()}
                  </p>
                  <div className="flex flex-row items-center justify-center mt-2 gap-1">
                    <img
                      src="/rabbit-chat.png"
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
              style={{ marginTop: '10px' }}
            >
              <QuickActions />
            </motion.div>

            {/* Test Panel Toggle - コメントアウト */}
            {/* <div className="text-center mb-6 space-y-2">
              <button
                onClick={() => setShowTestPanel(!showTestPanel)}
                className="text-xs text-primary hover:text-primary/80 underline block mx-auto"
              >
                {showTestPanel ? '接続テストを隠す' : '接続テストを表示'}
              </button>
              
              {isConnected && (
                <SupabaseSecurityPanel />
              )}
            </div> */}
          </div>
        </main>
      </div>
    </>
  )
}
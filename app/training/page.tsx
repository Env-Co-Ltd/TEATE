'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence, useCycle } from 'framer-motion'
import { ChevronRight, Heart, CheckCircle } from 'lucide-react'
import { useSupabase } from '../providers/SupabaseProvider'
import { useLanguage } from '../providers/LanguageProvider'
import { useRouter } from 'next/navigation'
import { Header } from '../components/Header'
import { BackButton } from '../components/BackButton'

type TrainingStep = 'breathing' | 'reflection' | 'mood' | 'complete'

export default function TrainingPage() {
  const { t } = useLanguage()
  const { supabase, user } = useSupabase()
  const [currentStep, setCurrentStep] = useState<TrainingStep>('breathing')
  const [breathingComplete, setBreathingComplete] = useState(false)
  const [reflectionAnswers, setReflectionAnswers] = useState<Record<string, boolean>>({})
  const [finalMood, setFinalMood] = useState<number | null>(null)
  const [gratitudeText, setGratitudeText] = useState('')
  const [animate, cycle] = useCycle(
    { scale: 1, opacity: 0.7 },
    { scale: 1.3, opacity: 1 }
  )
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [hasLoggedToday, setHasLoggedToday] = useState(false)
  const [isConnected, setIsConnected] = useState(true)
  
  useEffect(() => {
    const interval = setInterval(() => {
      cycle()
    }, 4000) // 4秒で一呼吸
    return () => clearInterval(interval)
  }, [cycle])

  const reflectionQuestions = [
    { id: 'enjoyed', text: t('training.question_enjoyed') },
    { id: 'relaxed', text: t('training.question_relaxed') },
    { id: 'challenged', text: t('training.question_challenged') },
    { id: 'fun', text: t('training.question_fun_new') },
    { id: 'talked', text: t('training.question_talked_new') }
  ]

  // ローカル日付を取得する関数
  const getLocalDateString = (d: Date): string => {
    const year = d.getFullYear()
    const month = (d.getMonth() + 1).toString().padStart(2, '0')
    const day = d.getDate().toString().padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  const handleBreathingComplete = () => {
    setBreathingComplete(true)
    setTimeout(() => {
      setCurrentStep('reflection')
    }, 1000)
  }

  const handleReflectionAnswer = (questionId: string, answer: boolean) => {
    setReflectionAnswers(prev => ({
      ...prev,
      [questionId]: answer
    }))
  }

  const handleReflectionComplete = () => {
    if (Object.keys(reflectionAnswers).length === reflectionQuestions.length) {
      setCurrentStep('mood')
    }
  }

  const handleTrainingComplete = async () => {
    const userId = localStorage.getItem('userId') || 'anonymous'
    const today = getLocalDateString(new Date())
    const now = new Date().toISOString()
    const currentTime = new Date().toLocaleTimeString('ja-JP', { 
      hour: '2-digit', 
      minute: '2-digit' 
    })

    // console.log('Training completion started:', { userId, today, currentTime, finalMood, gratitudeText });

    // 1. 常にローカルストレージに保存する
    try {
      // --- 気分ログの保存 ---
      // これまでのホーム画面からの記録（単一）とトレーニングからの記録（複数）を区別
      // ホームからのmoodは `mood_YYYY-MM-DD`
      // トレーニングからのmoodは `training_mood_YYYY-MM-DD` (配列)
      const moodLogEntry = {
        score: finalMood,
        created_at: now,
        source: 'training',
        user_id: userId,
        date: today
      };
      const moodLogsKey = `training_mood_${today}`;
      const existingMoodLogs = JSON.parse(localStorage.getItem(moodLogsKey) || '[]');
      existingMoodLogs.push(moodLogEntry);
      localStorage.setItem(moodLogsKey, JSON.stringify(existingMoodLogs));
      // console.log('Saved training mood to localStorage:', moodLogEntry);

      // --- 日記(Gratitude)の保存 ---
      if (gratitudeText) {
        const diaryWithTime = `[${currentTime}] ${gratitudeText}`;
        const gratitudeKey = `gratitude_${today}`;
        const existingGratitude = localStorage.getItem(gratitudeKey) || '';
        const finalDiaryText = existingGratitude ? `${existingGratitude}\n\n${diaryWithTime}` : diaryWithTime;
        localStorage.setItem(gratitudeKey, finalDiaryText);
        // console.log('Saved diary to localStorage:', finalDiaryText);
      }

      // console.log('Data saved to localStorage successfully');
    } catch (e) {
      console.error("Failed to save to localStorage", e);
    }

    // 2. ユーザーがログインしている場合はSupabaseにも保存
    if (user && process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      // console.log('Attempting to save to Supabase...');
      
      try {
        // 感謝の日記を保存
        if (gratitudeText) {
          const { error: gratitudeError } = await supabase
            .from('gratitude_logs')
            .insert({
              user_id: user.id,
              text: gratitudeText,
              date: today,
              created_at: now
            });

          if (gratitudeError) {
            console.error('Error saving gratitude log:', gratitudeError);
          } else {
            // console.log('Supabase gratitude log saved.');
          }
        }

        // 気分ログを保存
        const { error: moodError } = await supabase
          .from('mood_logs')
          .insert({
            user_id: user.id,
            score: finalMood,
            date: today,
            created_at: now,
            source: 'training'
          });

        if (moodError) {
          console.error('Error saving mood log:', moodError);
        } else {
          // console.log('Supabase mood log saved.');
        }

      } catch (error) {
        console.error('Supabase operation failed:', error)
      }
    }
    
    setHasLoggedToday(true)
    setCurrentStep('complete')
  }

  const getMoodColor = (value: number) => {
    if (value === 1) return '#2980b9' // blue
    if (value === 2) return '#3498db' // lighter blue
    if (value === 3) return '#1abc9c' // green/teal
    if (value === 4) return '#e67e22' // orange
    return '#e74c3c'  // red
  }

  const renderBreathingStep = () => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="text-center"
    >
      <h2 className="text-xl font-medium text-text mb-6">
        {t('training.breathing_title')}
      </h2>
      
      <div className="mb-8">
        <motion.div 
          className="w-32 h-32 mx-auto rounded-full flex items-center justify-center bg-gradient-to-br from-[#a6daf4] to-[#f1bfff] shadow-xl"
          animate={animate}
          transition={{
            duration: 4,
            ease: "easeInOut"
          }}
        >
          {/* ハートアイコンを削除 */}
        </motion.div>
      </div>
      
      <p className="text-text/70 mb-6">
        {t('training.breathing_instruction')}
      </p>
      
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={handleBreathingComplete}
        className="bg-primary text-white px-8 py-3 rounded-full font-medium hover:bg-primary/80 transition-colors"
      >
        {t('training.complete_button')}
      </motion.button>
    </motion.div>
  )

  const renderReflectionStep = () => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <h2 className="text-xl font-medium text-text text-center mb-6">
        {t('training.reflection_title')}
      </h2>
      
      {reflectionQuestions.map((question) => (
        <div key={question.id} className="glass-effect rounded-2xl p-4">
          <p className="text-text mb-4">{question.text}</p>
          <div className="flex space-x-3">
            <button
              onClick={() => handleReflectionAnswer(question.id, true)}
              className={`flex-1 py-2 px-4 rounded-lg font-medium transition-all ${
                reflectionAnswers[question.id] === true
                  ? 'text-white'
                  : 'text-text hover:bg-gray-200'
              }`}
              style={{
                backgroundColor: reflectionAnswers[question.id] === true 
                  ? 'rgb(136, 166, 218)' 
                  : 'rgb(243, 244, 246)'
              }}
            >
              {t('training.yes')}
            </button>
            <button
              onClick={() => handleReflectionAnswer(question.id, false)}
              className={`flex-1 py-2 px-4 rounded-lg font-medium transition-all ${
                reflectionAnswers[question.id] === false
                  ? 'bg-gray-500 text-white'
                  : 'bg-gray-100 text-text hover:bg-gray-200'
              }`}
            >
              {t('training.no')}
            </button>
          </div>
        </div>
      ))}
      
      {Object.keys(reflectionAnswers).length === reflectionQuestions.length && (
        <motion.button
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={handleReflectionComplete}
          className="w-full bg-primary text-white py-3 rounded-full font-medium hover:bg-primary/80 transition-colors flex items-center justify-center space-x-2"
        >
          <span>{t('training.next')}</span>
          <ChevronRight size={20} />
        </motion.button>
      )}
    </motion.div>
  )

  const renderMoodStep = () => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <h2 className="text-xl font-medium text-text text-center mb-6">
        {t('training.mood_title')}
      </h2>
      
      <div className="glass-effect rounded-2xl p-6">
        <div className="text-center mb-4">
          <span className="text-4xl">
            {finalMood === 1 ? '😢' : finalMood === 2 ? '😕' : finalMood === 3 ? '😐' : finalMood === 4 ? '🙂' : '😊'}
          </span>
        </div>
        
        <input
          type="range"
          min="1"
          max="5"
          value={finalMood}
          onChange={(e) => setFinalMood(parseInt(e.target.value))}
          className="mood-slider w-full mb-4"
          style={{ '--mood-color': getMoodColor(finalMood) } as React.CSSProperties}
        />
        
        <div className="flex justify-between text-xs text-text/60 mb-4">
          <span>{t('training.mood_very_bad')}</span>
          <span>{t('training.mood_very_good')}</span>
        </div>
      </div>

      {/* 気分メッセージ */}
      <div className="glass-effect rounded-2xl p-6">
        <div className="text-center">
          <div className="flex items-center justify-center mb-3">
            <img
              src="/rabbit-chat.png"
              alt="Rabbit"
              className="w-12 h-12 mr-3"
            />
            <h3 className="text-lg font-medium text-text">
              {localStorage.getItem('rabbitName') || 'Rabbit'}
            </h3>
          </div>
          <p className="text-lg text-text leading-relaxed">
            {finalMood === 1 ? 'とても辛いことがあったね。無理をしないで、ゆっくり休んでね。' :
             finalMood === 2 ? '少し疲れているのかな。深呼吸して、リラックスしてみよう。' :
             finalMood === 3 ? '落ち着いているね。このまま自分のペースで進んでいこう。' :
             finalMood === 4 ? 'いい気分だね！その調子で頑張ろう。' :
             'とても良い気分だね！素晴らしい一日になりそう。'}
          </p>
        </div>
      </div>
      
      <div className="glass-effect rounded-2xl p-6">
        <label className="block text-text mb-3">
          {t('training.gratitude_label')}
        </label>
        <textarea
          value={gratitudeText}
          onChange={(e) => setGratitudeText(e.target.value)}
          placeholder={t('training.gratitude_placeholder')}
          className="w-full p-3 border border-gray-200 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-primary/50"
          rows={3}
        />
      </div>
      
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={handleTrainingComplete}
        className="w-full bg-primary text-white py-3 rounded-full font-medium hover:bg-primary/80 transition-colors"
      >
        {t('training.complete_button')}
      </motion.button>
    </motion.div>
  )

  const renderCompleteStep = () => (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="text-center space-y-6"
    >
      <span style={{ color: 'rgb(136, 166, 218)' }}>
        <CheckCircle size={64} />
      </span>
      
      <h2 className="text-xl font-medium text-primary">
        {t('training.final_complete_title')}
      </h2>
      
      <p className="text-text/70">
        {t('training.record_saved')}
      </p>

      <div className="bg-gray-100 rounded-2xl p-4">
        <p className="text-sm text-text/70 mb-2">記録時間</p>
        <p className="text-lg font-semibold text-primary">
          {new Date().toLocaleTimeString('ja-JP', { 
            hour: '2-digit', 
            minute: '2-digit' 
          })}
        </p>
      </div>

      <button
        onClick={() => router.push('/')}
        className="bg-primary text-white px-8 py-3 rounded-full font-medium hover:bg-primary/80 transition-colors"
      >
        {t('training.back_to_home')}
      </button>
    </motion.div>
  )

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#a6daf4]/20 via-background to-[#f1bfff]/20">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <div className="absolute top-16 left-4 md:hidden">
            <BackButton />
        </div>
        <div className="relative max-w-md mx-auto pt-8">
          <div className="absolute top-8 -left-16 hidden md:block">
            <BackButton />
          </div>
        <AnimatePresence mode="wait">
            {currentStep === 'breathing' && renderBreathingStep()}
            {currentStep === 'reflection' && renderReflectionStep()}
            {currentStep === 'mood' && renderMoodStep()}
            {currentStep === 'complete' && renderCompleteStep()}
        </AnimatePresence>
      </div>
        </main>
    </div>
  )
}
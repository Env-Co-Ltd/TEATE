'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence, useCycle } from 'framer-motion'
import { ChevronRight, Heart, CheckCircle } from 'lucide-react'
import { useSupabase } from '../providers/SupabaseProvider'
import { useLanguage } from '../providers/LanguageProvider'
import { useRouter } from 'next/navigation'
import { Header } from '../components/Header'

type TrainingStep = 'breathing' | 'reflection' | 'mood' | 'complete'

export default function TrainingPage() {
  const { t } = useLanguage()
  const { supabase } = useSupabase()
  const [currentStep, setCurrentStep] = useState<TrainingStep>('breathing')
  const [breathingComplete, setBreathingComplete] = useState(false)
  const [reflectionAnswers, setReflectionAnswers] = useState<Record<string, boolean>>({})
  const [finalMood, setFinalMood] = useState(5)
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
    { id: 'grateful', text: t('training.question_grateful') },
    { id: 'accomplished', text: t('training.question_accomplished') },
    { id: 'talked', text: t('training.question_talked') },
    { id: 'fun', text: t('training.question_fun') },
    { id: 'health', text: t('training.question_health') }
  ]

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
    const today = new Date().toISOString().split('T')[0]
    const now = new Date().toISOString()
    const currentTime = new Date().toLocaleTimeString('ja-JP', { 
      hour: '2-digit', 
      minute: '2-digit' 
    })

    console.log('Training completion started:', { userId, today, currentTime, finalMood, gratitudeText });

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
      console.log('Saved training mood to localStorage:', moodLogEntry);

      // --- 日記(Gratitude)の保存 ---
      if (gratitudeText) {
        const diaryWithTime = `[${currentTime}] ${gratitudeText}`;
        const gratitudeKey = `gratitude_${today}`;
        const existingGratitude = localStorage.getItem(gratitudeKey) || '';
        const finalDiaryText = existingGratitude ? `${existingGratitude}\n\n${diaryWithTime}` : diaryWithTime;
        localStorage.setItem(gratitudeKey, finalDiaryText);
        console.log('Saved diary to localStorage:', finalDiaryText);
      }

      // --- リフレクションの保存 ---
      localStorage.setItem(`reflection_${today}`, JSON.stringify(reflectionAnswers));
      console.log('Data saved to localStorage successfully');

    } catch (e) {
      console.error("Failed to save to localStorage", e);
    }
    
    // 2. Supabaseへの保存を試みる (ユーザーIDが'anonymous'でない場合)
    if (userId !== 'anonymous') {
      try {
        console.log('Attempting to save to Supabase...');
        
        // --- 日記の保存(Upsert) ---
        if (gratitudeText) {
            const diaryWithTime = `[${currentTime}] ${gratitudeText}`;
            const { data: existingGratitude } = await supabase
              .from('gratitude_logs')
              .select('text')
              .eq('user_id', userId)
              .eq('date', today)
              .single()

            let finalDiaryText = diaryWithTime
            if (existingGratitude?.text) {
              finalDiaryText = `${existingGratitude.text}\n\n${diaryWithTime}`
            }

            const { error: gratitudeError } = await supabase
              .from('gratitude_logs')
              .upsert({
                user_id: userId,
                date: today,
                text: finalDiaryText,
                reflection_answers: reflectionAnswers,
                // created_atは自動更新されるので不要な場合が多い
              }, { onConflict: 'user_id,date' })

            if (gratitudeError) throw gratitudeError;
            console.log('Supabase gratitude log saved.');
        }

        // --- 気分の保存(Insert) ---
        // upsertではなくinsertを使い、同じ日に複数の記録を許容する
        const { error: moodError } = await supabase
          .from('mood_logs')
          .insert({
            user_id: userId,
            date: today,
            score: finalMood,
            created_at: now,
            source: 'training'
          })

        if (moodError) throw moodError;
        console.log('Supabase mood log saved.');
        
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
      <CheckCircle size={64} />
      
      <h2 className="text-xl font-medium text-text">
        {t('training.final_complete_title')}
      </h2>
      
      <p className="text-text/70">
        {t('training.record_saved')}
      </p>

      <div className="glass-effect rounded-2xl p-4">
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
        className="bg-gray-200 text-text px-8 py-3 rounded-full font-medium hover:bg-gray-300 transition-colors"
      >
        {t('training.back_to_home')}
      </button>
    </motion.div>
  )

  return (
    <>
      <Header />
      <div className="min-h-screen flex flex-col" style={{ background: 'linear-gradient(135deg, rgba(166, 218, 244, 0.15) 0%, rgba(241, 191, 255, 0.15) 100%)' }}>
        <main className="flex-1 flex flex-col justify-center items-center p-4">
          <div className="w-full max-w-md text-center">
            <div className="mb-8">
              <h1 className="text-2xl font-light text-text mb-2">{t('header.training')}</h1>
          <div className="flex justify-center space-x-2">
            {['breathing', 'reflection', 'mood', 'complete'].map((step, index) => (
              <div
                key={step}
                className={`w-3 h-3 rounded-full transition-colors ${
                  ['breathing', 'reflection', 'mood', 'complete'].indexOf(currentStep) >= index
                    ? 'bg-primary'
                    : 'bg-gray-200'
                }`}
              />
            ))}
          </div>
        </div>

        <AnimatePresence mode="wait">
          <div key={currentStep}>
            {currentStep === 'breathing' && renderBreathingStep()}
            {currentStep === 'reflection' && renderReflectionStep()}
            {currentStep === 'mood' && renderMoodStep()}
            {currentStep === 'complete' && renderCompleteStep()}
          </div>
        </AnimatePresence>
      </div>
        </main>
    </div>
    </>
  )
}
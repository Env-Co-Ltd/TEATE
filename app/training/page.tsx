'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence, useCycle } from 'framer-motion'
import { ChevronRight, Heart, CheckCircle } from 'lucide-react'
import { useSupabase } from '../providers/SupabaseProvider'
import { Header } from '../components/Header'



type TrainingStep = 'breathing' | 'reflection' | 'mood' | 'complete'

export default function TrainingPage() {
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
  
  useEffect(() => {
    const interval = setInterval(() => {
      cycle()
    }, 4000) // 4秒で一呼吸
    return () => clearInterval(interval)
  }, [cycle])

  const reflectionQuestions = [
    { id: 'grateful', text: '今日感謝できることはありましたか？' },
    { id: 'accomplished', text: '今日何か達成できたことはありましたか？' },
    { id: 'kind', text: '今日誰かに優しくできましたか？' },
    { id: 'learned', text: '今日新しいことを学びましたか？' }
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

    try {
      // Save gratitude log
      await supabase
        .from('gratitude_logs')
        .insert({
          user_id: userId,
          date: today,
          text: gratitudeText,
          reflection_answers: reflectionAnswers,
          created_at: new Date().toISOString()
        })

      // Save mood log
      await supabase
        .from('mood_logs')
        .upsert({
          user_id: userId,
          date: today,
          score: finalMood,
          created_at: new Date().toISOString()
        })

      setCurrentStep('complete')
    } catch (error) {
      console.error('Error saving training data:', error)
    }
  }

  const renderBreathingStep = () => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="text-center"
    >
      <h2 className="text-xl font-medium text-text mb-6">
        まずは深呼吸から始めましょう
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
          <Heart className="w-8 h-8 text-primary" />
        </motion.div>
      </div>
      
      <p className="text-text/70 mb-6">
        ゆっくりと3回深呼吸してください
      </p>
      
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={handleBreathingComplete}
        className="bg-primary text-white px-8 py-3 rounded-full font-medium hover:bg-primary/80 transition-colors"
      >
        完了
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
        今日を振り返ってみましょう
      </h2>
      
      {reflectionQuestions.map((question) => (
        <div key={question.id} className="glass-effect rounded-2xl p-4">
          <p className="text-text mb-4">{question.text}</p>
          <div className="flex space-x-3">
            <button
              onClick={() => handleReflectionAnswer(question.id, true)}
              className={`flex-1 py-2 px-4 rounded-lg font-medium transition-all ${
                reflectionAnswers[question.id] === true
                  ? 'bg-green-500 text-white'
                  : 'bg-gray-100 text-text hover:bg-gray-200'
              }`}
            >
              はい
            </button>
            <button
              onClick={() => handleReflectionAnswer(question.id, false)}
              className={`flex-1 py-2 px-4 rounded-lg font-medium transition-all ${
                reflectionAnswers[question.id] === false
                  ? 'bg-gray-500 text-white'
                  : 'bg-gray-100 text-text hover:bg-gray-200'
              }`}
            >
              いいえ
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
          <span>次へ</span>
          <ChevronRight className="w-5 h-5" />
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
        今の気分を教えてください
      </h2>
      
      <div className="glass-effect rounded-2xl p-6">
        <div className="text-center mb-4">
          <span className="text-4xl">
            {finalMood <= 2 ? '😢' : finalMood <= 4 ? '😕' : finalMood <= 6 ? '😐' : finalMood <= 8 ? '🙂' : '😊'}
          </span>
        </div>
        
        <input
          type="range"
          min="1"
          max="10"
          value={finalMood}
          onChange={(e) => setFinalMood(parseInt(e.target.value))}
          className="mood-slider w-full mb-4"
        />
        
        <div className="flex justify-between text-xs text-text/60 mb-4">
          <span>調子悪い</span>
          <span>調子いい</span>
        </div>
      </div>
      
      <div className="glass-effect rounded-2xl p-6">
        <label className="block text-text mb-3">
          感謝していることがあれば書いてください（任意）
        </label>
        <textarea
          value={gratitudeText}
          onChange={(e) => setGratitudeText(e.target.value)}
          placeholder="今日感謝できることを書いてみましょう..."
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
        完了
      </motion.button>
    </motion.div>
  )

  const renderCompleteStep = () => (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="text-center space-y-6"
    >
      <CheckCircle className="w-16 h-16 text-green-500 mx-auto" />
      
      <h2 className="text-xl font-medium text-text">
        お疲れさまでした！
      </h2>
      
      <div className="flex justify-center">
        <img 
          src="/rabbit-stay.png"
          alt="Rabbit"
          className="w-20 h-20"
        />
      </div>
      
      <div className="glass-effect rounded-2xl p-6">
        <p className="text-text/80 mb-4">
          今日のトレーニングが完了しました。<br />
          毎日続けることで、心の健康を保つことができます。
        </p>
        <p className="text-sm text-primary font-medium">
          明日もまた一緒に頑張りましょう！
        </p>
      </div>
      
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => window.location.href = '/'}
        className="bg-primary text-white px-8 py-3 rounded-full font-medium hover:bg-primary/80 transition-colors"
      >
        ホームに戻る
      </motion.button>
    </motion.div>
  )

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'linear-gradient(135deg, rgba(166, 218, 244, 0.15) 0%, rgba(241, 191, 255, 0.15) 100%)' }}>
      {/* ヘッダー */}
      <Header />
      
      {/* メインコンテンツ */}
      <div className="flex-1 flex justify-center items-start" style={{ paddingLeft: '5%', paddingRight: '5%' }}>
        <div className="w-full max-w-2xl py-6 pb-20" style={{ margin: '0 auto' }}>
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-light text-text mb-2">トレーニング</h1>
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

        {/* Content */}
        <AnimatePresence mode="wait">
          <div key={currentStep}>
            {currentStep === 'breathing' && renderBreathingStep()}
            {currentStep === 'reflection' && renderReflectionStep()}
            {currentStep === 'mood' && renderMoodStep()}
            {currentStep === 'complete' && renderCompleteStep()}
          </div>
        </AnimatePresence>
      </div>
      </div>
    </div>
  )
}
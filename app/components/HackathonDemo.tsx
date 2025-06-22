'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Play, Pause, RotateCcw, Zap, Heart, Brain, MessageCircle } from 'lucide-react'

interface DemoStep {
  id: string
  title: string
  description: string
  component: React.ReactNode
  duration: number
}

export function HackathonDemo() {
  const [currentStep, setCurrentStep] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [progress, setProgress] = useState(0)

  const demoSteps: DemoStep[] = [
    {
      id: 'intro',
      title: 'TE・A・TE紹介',
      description: 'うさぎのキャラクターと一緒にメンタルヘルスケア',
      component: <IntroDemo />,
      duration: 30
    },
    {
      id: 'calm',
      title: 'Calmモード',
      description: 'パニック発作時の緊急対応機能',
      component: <CalmModeDemo />,
      duration: 90
    },
    {
      id: 'chat',
      title: 'AI会話',
      description: 'OpenAI統合による共感的対話',
      component: <ChatDemo />,
      duration: 60
    },
    {
      id: 'analytics',
      title: 'データ分析',
      description: '気分の可視化とトレンド分析',
      component: <AnalyticsDemo />,
      duration: 60
    },
    {
      id: 'pwa',
      title: 'PWA機能',
      description: 'オフライン対応とネイティブ体験',
      component: <PWADemo />,
      duration: 30
    }
  ]

  useEffect(() => {
    let interval: NodeJS.Timeout
    if (isPlaying) {
      interval = setInterval(() => {
        setProgress(prev => {
          const newProgress = prev + 1
          if (newProgress >= demoSteps[currentStep].duration) {
            if (currentStep < demoSteps.length - 1) {
              setCurrentStep(currentStep + 1)
              return 0
            } else {
              setIsPlaying(false)
              return demoSteps[currentStep].duration
            }
          }
          return newProgress
        })
      }, 1000)
    }
    return () => clearInterval(interval)
  }, [isPlaying, currentStep, demoSteps])

  const handlePlay = () => setIsPlaying(!isPlaying)
  const handleReset = () => {
    setIsPlaying(false)
    setCurrentStep(0)
    setProgress(0)
  }
  const handleStepChange = (stepIndex: number) => {
    setCurrentStep(stepIndex)
    setProgress(0)
    setIsPlaying(false)
  }

  const progressPercentage = (progress / demoSteps[currentStep].duration) * 100

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/20 via-background to-secondary/20 p-4">
      <div className="max-w-6xl mx-auto">
        {/* ヘッダー */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-text mb-4">
            TE・A・TE ハッカソンデモ 🏆
          </h1>
          <p className="text-lg text-text/70">
            5分間で完全理解！メンタルヘルス支援PWAアプリ
          </p>
        </div>

        {/* コントロールパネル */}
        <div className="bg-white rounded-2xl p-6 mb-8 shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-4">
              <button
                onClick={handlePlay}
                className="flex items-center space-x-2 bg-primary text-white px-6 py-3 rounded-lg hover:bg-primary/80 transition-colors"
              >
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                <span>{isPlaying ? 'Pause' : 'Play'}</span>
              </button>
              <button
                onClick={handleReset}
                className="flex items-center space-x-2 bg-gray-500 text-white px-6 py-3 rounded-lg hover:bg-gray-600 transition-colors"
              >
                <RotateCcw className="w-5 h-5" />
                <span>Reset</span>
              </button>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-text">
                {Math.floor(progress / 60)}:{(progress % 60).toString().padStart(2, '0')}
              </div>
              <div className="text-sm text-text/60">
                Step {currentStep + 1} of {demoSteps.length}
              </div>
            </div>
          </div>

          {/* プログレスバー */}
          <div className="w-full bg-gray-200 rounded-full h-2 mb-4">
            <div
              className="bg-primary h-2 rounded-full transition-all duration-1000"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>

          {/* ステップナビゲーション */}
          <div className="flex space-x-2">
            {demoSteps.map((step, index) => (
              <button
                key={step.id}
                onClick={() => handleStepChange(index)}
                className={`flex-1 p-3 rounded-lg text-sm font-medium transition-colors ${
                  index === currentStep
                    ? 'bg-primary text-white'
                    : index < currentStep
                    ? 'bg-green-100 text-green-800'
                    : 'bg-gray-100 text-gray-600'
                }`}
              >
                {step.title}
              </button>
            ))}
          </div>
        </div>

        {/* メインデモエリア */}
        <div className="bg-white rounded-2xl p-8 shadow-lg">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-text mb-2">
              {demoSteps[currentStep].title}
            </h2>
            <p className="text-text/70">
              {demoSteps[currentStep].description}
            </p>
          </div>

          <motion.div
            key={currentStep}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            {demoSteps[currentStep].component}
          </motion.div>
        </div>

        {/* 技術スタック */}
        <div className="mt-8 bg-white rounded-2xl p-6 shadow-lg">
          <h3 className="text-xl font-bold text-text mb-4">技術スタック</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <TechBadge name="Next.js 15" color="bg-black" />
            <TechBadge name="Supabase" color="bg-green-500" />
            <TechBadge name="OpenAI" color="bg-blue-500" />
            <TechBadge name="PWA" color="bg-purple-500" />
          </div>
        </div>
      </div>
    </div>
  )
}

function IntroDemo() {
  return (
    <div className="text-center space-y-6">
      <motion.div
        animate={{ scale: [1, 1.1, 1] }}
        transition={{ duration: 2, repeat: Infinity }}
        className="w-32 h-32 mx-auto"
      >
        <img src="/rabbit-stay.png" alt="うさぎ" className="w-full h-full object-contain" />
      </motion.div>
      <div className="space-y-4">
        <h3 className="text-2xl font-bold text-text">TE・A・TE（てあて）</h3>
        <p className="text-lg text-text/70">
          うさぎのキャラクターがユーザーに寄り添い、<br />
          メンタルヘルスケアを包括的にサポート
        </p>
        <div className="flex justify-center space-x-8">
          <FeatureIcon icon={Zap} label="緊急時対応" />
          <FeatureIcon icon={Heart} label="日常ケア" />
          <FeatureIcon icon={Brain} label="AI会話" />
          <FeatureIcon icon={MessageCircle} label="記録分析" />
        </div>
      </div>
    </div>
  )
}

function CalmModeDemo() {
  return (
    <div className="space-y-6">
      <div className="text-center">
        <h3 className="text-xl font-bold text-text mb-4">パニック発作時の緊急対応</h3>
        <div className="relative">
          <motion.div
            animate={{ scale: [0.8, 1.2, 0.8] }}
            transition={{ duration: 4, repeat: Infinity }}
            className="w-40 h-40 mx-auto rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center"
          >
            <span className="text-white font-bold">呼吸</span>
          </motion.div>
          <div className="mt-4 text-lg text-text">
            「息を吸って... 止めて... 吐いて...」
          </div>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-4 text-center">
        <div className="p-4 bg-blue-50 rounded-lg">
          <div className="text-2xl mb-2">🎵</div>
          <div className="text-sm font-medium">432Hzヒーリング音楽</div>
        </div>
        <div className="p-4 bg-green-50 rounded-lg">
          <div className="text-2xl mb-2">📊</div>
          <div className="text-sm font-medium">セッション記録</div>
        </div>
        <div className="p-4 bg-purple-50 rounded-lg">
          <div className="text-2xl mb-2">💊</div>
          <div className="text-sm font-medium">発作ログ</div>
        </div>
      </div>
    </div>
  )
}

function ChatDemo() {
  const [messages, setMessages] = useState([
    { text: 'こんにちは！何でも話してくださいね！', sender: 'assistant' },
    { text: '今日は少し不安で...', sender: 'user' },
    { text: 'そうなんですね。不安な気持ち、とてもよく分かります。どんなことが不安にさせているのか、よろしければ教えてください。', sender: 'assistant' }
  ])

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h3 className="text-xl font-bold text-text mb-4">AI共感的対話</h3>
      </div>
      <div className="bg-gray-50 rounded-lg p-4 h-64 overflow-y-auto">
        {messages.map((msg, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.5 }}
            className={`flex mb-4 ${msg.sender === 'user' ? 'justify-end' : ''}`}
          >
            <div className={`max-w-xs p-3 rounded-lg ${
              msg.sender === 'user' 
                ? 'bg-primary text-white' 
                : 'bg-white border'
            }`}>
              {msg.text}
            </div>
          </motion.div>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-4 text-center">
        <div className="p-4 bg-blue-50 rounded-lg">
          <div className="text-2xl mb-2">🤖</div>
          <div className="text-sm font-medium">OpenAI GPT-3.5</div>
        </div>
        <div className="p-4 bg-green-50 rounded-lg">
          <div className="text-2xl mb-2">🔊</div>
          <div className="text-sm font-medium">音声読み上げ</div>
        </div>
      </div>
    </div>
  )
}

function AnalyticsDemo() {
  return (
    <div className="space-y-6">
      <div className="text-center">
        <h3 className="text-xl font-bold text-text mb-4">データ可視化・分析</h3>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-gray-50 rounded-lg p-4">
          <h4 className="font-bold mb-2">気分トレンド</h4>
          <div className="h-32 bg-gradient-to-r from-blue-200 to-green-200 rounded flex items-end justify-around p-2">
            {[3, 5, 4, 7, 6, 8, 7].map((height, index) => (
              <div
                key={index}
                className="bg-primary rounded-t"
                style={{ height: `${height * 10}%`, width: '10px' }}
              />
            ))}
          </div>
        </div>
        <div className="bg-gray-50 rounded-lg p-4">
          <h4 className="font-bold mb-2">統計情報</h4>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span>平均気分</span>
              <span className="font-bold">7.2</span>
            </div>
            <div className="flex justify-between">
              <span>連続記録</span>
              <span className="font-bold">15日</span>
            </div>
            <div className="flex justify-between">
              <span>トレーニング</span>
              <span className="font-bold">8回</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function PWADemo() {
  return (
    <div className="space-y-6">
      <div className="text-center">
        <h3 className="text-xl font-bold text-text mb-4">PWA機能</h3>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="text-center p-4 bg-blue-50 rounded-lg">
          <div className="text-3xl mb-2">📱</div>
          <div className="font-bold mb-1">ホーム画面追加</div>
          <div className="text-sm text-gray-600">ネイティブアプリ体験</div>
        </div>
        <div className="text-center p-4 bg-green-50 rounded-lg">
          <div className="text-3xl mb-2">🔄</div>
          <div className="font-bold mb-1">オフライン対応</div>
          <div className="text-sm text-gray-600">ネットワーク不要</div>
        </div>
        <div className="text-center p-4 bg-purple-50 rounded-lg">
          <div className="text-3xl mb-2">🔔</div>
          <div className="font-bold mb-1">プッシュ通知</div>
          <div className="text-sm text-gray-600">就寝時刻リマインダー</div>
        </div>
      </div>
      <div className="text-center">
        <div className="inline-flex items-center space-x-2 bg-green-100 text-green-800 px-4 py-2 rounded-lg">
          <span className="w-2 h-2 bg-green-500 rounded-full"></span>
          <span className="font-medium">PWAスコア: 100/100</span>
        </div>
      </div>
    </div>
  )
}

function FeatureIcon({ icon: Icon, label }: { icon: any, label: string }) {
  return (
    <div className="text-center">
      <div className="w-12 h-12 bg-primary/20 rounded-full flex items-center justify-center mx-auto mb-2">
        <Icon className="w-6 h-6 text-primary" />
      </div>
      <div className="text-sm font-medium text-text">{label}</div>
    </div>
  )
}

function TechBadge({ name, color }: { name: string, color: string }) {
  return (
    <div className={`${color} text-white px-3 py-2 rounded-lg text-center text-sm font-medium`}>
      {name}
    </div>
  )
}
'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { CheckCircle, Copy, ExternalLink, Zap, Database, Bot, Cloud } from 'lucide-react'
import { useLanguage } from '../providers/LanguageProvider'

export function QuickSetup() {
  const [copiedStep, setCopiedStep] = useState<string | null>(null)
  const [completedSteps, setCompletedSteps] = useState<string[]>([])

  const copyToClipboard = (text: string, stepId: string) => {
    navigator.clipboard.writeText(text)
    setCopiedStep(stepId)
    setTimeout(() => setCopiedStep(null), 2000)
  }

  const markComplete = (stepId: string) => {
    if (!completedSteps.includes(stepId)) {
      setCompletedSteps([...completedSteps, stepId])
    }
  }

  const setupSteps = [
    {
      id: 'install',
      title: '1. 依存関係インストール',
      description: 'プロジェクトの依存関係をインストール',
      command: 'npm install',
      icon: Zap,
      color: 'bg-blue-500'
    },
    {
      id: 'env',
      title: '2. 環境変数設定（オプション）',
      description: 'API機能を有効にする場合',
      command: 'cp .env.example .env.local',
      icon: Database,
      color: 'bg-green-500'
    },
    {
      id: 'dev',
      title: '3. 開発サーバー起動',
      description: 'ローカル環境でアプリを起動',
      command: 'npm run dev',
      icon: Bot,
      color: 'bg-purple-500'
    },
    {
      id: 'deploy',
      title: '4. デプロイ（オプション）',
      description: 'Vercelに即座にデプロイ',
      command: 'vercel --prod',
      icon: Cloud,
      color: 'bg-orange-500'
    }
  ]

  const envVariables = [
    {
      key: 'NEXT_PUBLIC_SUPABASE_URL',
      value: 'https://zdiegeugkmnslojrawfe.supabase.co',
      description: 'Supabaseプロジェクト URL'
    },
    {
      key: 'NEXT_PUBLIC_SUPABASE_ANON_KEY',
      value: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
      description: 'Supabase匿名キー'
    },
    {
      key: 'OPENAI_API_KEY',
      value: 'sk-proj-your-key-here',
      description: 'OpenAI API キー（AI会話機能用）'
    },
    {
      key: 'OPENWEATHER_API_KEY',
      value: 'your-weather-key-here',
      description: 'OpenWeatherMap API キー（天気機能用）'
    }
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/20 via-background to-secondary/20 p-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-text mb-4">
            ⚡ ハッカソン向けクイックセットアップ
          </h1>
          <p className="text-lg text-text/70">
            5分以内でTE・A・TEアプリを起動・デモ可能にします
          </p>
        </div>

        {/* セットアップステップ */}
        <div className="space-y-6 mb-8">
          {setupSteps.map((step) => (
            <div
              key={step.id}
              className="flex items-center space-x-3 p-3 bg-white rounded-lg shadow-sm"
            >
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                completedSteps.includes(step.id) ? 'bg-green-500 text-white' : 'bg-gray-200 text-gray-600'
              }`}>
                {completedSteps.includes(step.id) ? '✓' : <step.icon className="w-4 h-4" />}
                </div>
                <div className="flex-1">
                <h3 className="font-medium text-gray-800">{step.title}</h3>
                <p className="text-sm text-gray-600">{step.description}</p>
              </div>
            </div>
          ))}
        </div>

        {/* 環境変数設定 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-white rounded-2xl p-6 shadow-lg mb-8"
        >
          <h3 className="text-xl font-bold text-text mb-4">環境変数設定（.env.local）</h3>
          <p className="text-text/70 mb-4">
            以下の環境変数を設定することで、全機能が利用可能になります。設定しなくてもモックデータで動作します。
          </p>
          
          <div className="space-y-4">
            {envVariables.map((env, index) => (
              <div key={env.key} className="border rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <code className="text-sm font-mono text-blue-600">{env.key}</code>
                  <button
                    onClick={() => copyToClipboard(`${env.key}=${env.value}`, env.key)}
                    className="text-sm text-gray-500 hover:text-gray-700"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-sm text-text/60">{env.description}</p>
                <code className="text-xs text-gray-500 block mt-1 truncate">
                  {env.value}
                </code>
              </div>
            ))}
          </div>
        </motion.div>

        {/* クイックリンク */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="bg-white rounded-2xl p-6 shadow-lg"
        >
          <h3 className="text-xl font-bold text-text mb-4">クイックリンク</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <a
              href="/demo"
              className="flex items-center space-x-3 p-4 bg-primary/10 rounded-lg hover:bg-primary/20 transition-colors"
            >
              <Zap className="w-6 h-6 text-primary" />
              <div>
                <div className="font-medium text-text">ハッカソンデモ</div>
                <div className="text-sm text-text/60">5分間の完全デモ</div>
              </div>
              <ExternalLink className="w-4 h-4 text-text/40" />
            </a>
            
            <a
              href="/"
              className="flex items-center space-x-3 p-4 bg-secondary/10 rounded-lg hover:bg-secondary/20 transition-colors"
            >
              <Bot className="w-6 h-6 text-secondary-dark" />
              <div>
                <div className="font-medium text-text">メインアプリ</div>
                <div className="text-sm text-text/60">実際のアプリ体験</div>
              </div>
              <ExternalLink className="w-4 h-4 text-text/40" />
            </a>
            
            <a
              href="https://github.com/your-username/teate-wellness-app"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center space-x-3 p-4 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              <Database className="w-6 h-6 text-gray-600" />
              <div>
                <div className="font-medium text-text">GitHubリポジトリ</div>
                <div className="text-sm text-text/60">ソースコード確認</div>
              </div>
              <ExternalLink className="w-4 h-4 text-text/40" />
            </a>
            
            <a
              href="https://vercel.com/new"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center space-x-3 p-4 bg-green-100 rounded-lg hover:bg-green-200 transition-colors"
            >
              <Cloud className="w-6 h-6 text-green-600" />
              <div>
                <div className="font-medium text-text">Vercelデプロイ</div>
                <div className="text-sm text-text/60">即座に本番環境へ</div>
              </div>
              <ExternalLink className="w-4 h-4 text-text/40" />
            </a>
          </div>
        </motion.div>

        {/* 進捗表示 */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="mt-8 text-center"
        >
          <div className="inline-flex items-center space-x-2 bg-white px-6 py-3 rounded-full shadow-lg">
            <span className="text-text font-medium">
              進捗: {completedSteps.length}/{setupSteps.length}
            </span>
            <div className="w-24 bg-gray-200 rounded-full h-2">
              <div
                className="bg-primary h-2 rounded-full transition-all duration-500"
                style={{ width: `${(completedSteps.length / setupSteps.length) * 100}%` }}
              />
            </div>
            {completedSteps.length === setupSteps.length && (
              <CheckCircle className="w-5 h-5 text-green-500" />
            )}
          </div>
        </motion.div>
      </div>
    </div>
  )
}
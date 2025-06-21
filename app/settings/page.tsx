'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Globe, Bell, Moon, Music, User, ArrowLeft, LogOut } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useLanguage } from '../providers/LanguageProvider'
import { Header } from '../components/Header'
import { useSupabase } from '../providers/SupabaseProvider'

export default function SettingsPage() {
  const router = useRouter()
  const { language, setLanguage } = useLanguage()
  const { supabase } = useSupabase()
  const [settings, setSettings] = useState({
    userName: '',
    rabbitName: '',
    bedtime: '22:00',
    notifications: true,
    nightMode: false,
    backgroundMusic: 'forest'
  })

  useEffect(() => {
    loadSettings()
  }, [])

  const loadSettings = () => {
    const savedSettings = {
      userName: localStorage.getItem('userName') || '',
      rabbitName: localStorage.getItem('rabbitName') || 'ぴょん',
      bedtime: localStorage.getItem('bedtime') || '22:00',
      notifications: localStorage.getItem('notifications') !== 'false',
      nightMode: localStorage.getItem('nightMode') === 'true',
      backgroundMusic: localStorage.getItem('backgroundMusic') || 'forest'
    }
    setSettings(savedSettings)
  }

  const saveSettings = (key: string, value: any) => {
    localStorage.setItem(key, value.toString())
    setSettings(prev => ({ ...prev, [key]: value }))
  }

  const requestNotificationPermission = async () => {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission()
      if (permission === 'granted') {
        saveSettings('notifications', true)
        scheduleBedtimeNotification()
      } else {
        saveSettings('notifications', false)
      }
    }
  }

  const scheduleBedtimeNotification = () => {
    if ('serviceWorker' in navigator && settings.notifications) {
      console.log('Bedtime notification scheduled for', settings.bedtime)
    }
  }

  const handleResetApp = () => {
    if (confirm('アプリをリセットしますか？すべてのデータが削除されます。')) {
      // Clear all localStorage data
      localStorage.clear()
      // Redirect to onboarding
      router.push('/onboarding')
    }
  }

  const settingSections = [
    {
      title: 'プロフィール',
      icon: User,
      items: [
        {
          label: 'あなたの名前',
          type: 'input',
          value: settings.userName,
          onChange: (value: string) => saveSettings('userName', value),
          placeholder: 'お名前を入力してください'
        },
        {
          label: 'うさぎの名前',
          type: 'input',
          value: settings.rabbitName,
          onChange: (value: string) => saveSettings('rabbitName', value),
          placeholder: 'うさぎの名前を入力してください'
        }
      ]
    },
    {
      title: '言語設定',
      icon: Globe,
      items: [
        {
          label: '言語',
          type: 'select',
          value: language,
          onChange: setLanguage,
          options: [
            { value: 'ja', label: '日本語' },
            { value: 'en', label: 'English' }
          ]
        }
      ]
    },
    {
      title: '通知設定',
      icon: Bell,
      items: [
        {
          label: '通知を有効にする',
          type: 'toggle',
          value: settings.notifications,
          onChange: (value: boolean) => {
            if (value) {
              requestNotificationPermission()
            } else {
              saveSettings('notifications', false)
            }
          }
        },
        {
          label: '就寝時刻',
          type: 'time',
          value: settings.bedtime,
          onChange: (value: string) => {
            saveSettings('bedtime', value)
            if (settings.notifications) {
              scheduleBedtimeNotification()
            }
          }
        }
      ]
    },
    {
      title: '表示設定',
      icon: Moon,
      items: [
        {
          label: 'ナイトモード',
          type: 'toggle',
          value: settings.nightMode,
          onChange: (value: boolean) => saveSettings('nightMode', value)
        }
      ]
    },
    {
      title: '音楽設定',
      icon: Music,
      items: [
        {
          label: 'デフォルトBGM',
          type: 'select',
          value: settings.backgroundMusic,
          onChange: (value: string) => saveSettings('backgroundMusic', value),
          options: [
            { value: 'forest', label: '森の音' },
            { value: 'ocean', label: '海の音' },
            { value: 'none', label: 'なし' }
          ]
        }
      ]
    }
  ]

  const renderSettingItem = (item: any) => {
    switch (item.type) {
      case 'input':
        return (
          <input
            type="text"
            value={item.value}
            onChange={(e) => item.onChange(e.target.value)}
            placeholder={item.placeholder}
            className="w-full p-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
        )
      
      case 'select':
        return (
          <select
            value={item.value}
            onChange={(e) => item.onChange(e.target.value)}
            className="w-full p-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
          >
            {item.options.map((option: any) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        )
      
      case 'toggle':
        return (
          <button
            onClick={() => item.onChange(!item.value)}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              item.value ? 'bg-primary' : 'bg-gray-200'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                item.value ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        )
      
      case 'time':
        return (
          <input
            type="time"
            value={item.value}
            onChange={(e) => item.onChange(e.target.value)}
            className="w-full p-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
        )
      
      default:
        return null
    }
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'linear-gradient(135deg, rgba(166, 218, 244, 0.15) 0%, rgba(241, 191, 255, 0.15) 100%)' }}>
      {/* ヘッダー */}
      <Header />
      
      {/* メインコンテンツ */}
      <div className="flex-1 flex justify-center items-start" style={{ paddingLeft: '5%', paddingRight: '5%' }}>
        <div className="w-full max-w-2xl py-6 pb-20" style={{ margin: '0 auto' }}>
        {/* Header */}
        <div className="flex items-center mb-6">
          <button
            onClick={() => router.back()}
            className="p-2 rounded-full hover:bg-gray-100 transition-colors mr-3"
          >
            <ArrowLeft className="w-5 h-5 text-text" />
          </button>
          <h1 className="text-2xl font-light text-text">設定</h1>
        </div>

        {/* Settings Sections */}
        <div className="space-y-6">
          {settingSections.map((section, sectionIndex) => (
            <motion.div
              key={section.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: sectionIndex * 0.1 }}
              className="glass-effect rounded-2xl p-6"
            >
              <div className="flex items-center space-x-3 mb-4">
                <section.icon className="w-5 h-5 text-primary" />
                <h2 className="text-lg font-medium text-text">{section.title}</h2>
              </div>
              
              <div className="space-y-4">
                {section.items.map((item, itemIndex) => (
                  <div key={itemIndex} className="flex items-center justify-between">
                    <label className="text-text font-medium flex-1 mr-4">
                      {item.label}
                    </label>
                    <div className="flex-shrink-0">
                      {renderSettingItem(item)}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          ))}

          {/* Reset Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="glass-effect rounded-2xl p-6"
          >
            <div className="flex items-center space-x-3 mb-4">
              <LogOut className="w-5 h-5 text-red-500" />
              <h2 className="text-lg font-medium text-text">アプリのリセット</h2>
            </div>
            
            <div className="space-y-4">
              <p className="text-sm text-text/70">
                すべてのデータを削除して、初期状態に戻します。この操作は取り消せません。
              </p>
              <button
                onClick={handleResetApp}
                className="w-full p-3 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors font-medium"
              >
                アプリをリセット
              </button>
            </div>
          </motion.div>
        </div>

        {/* App Info */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="glass-effect rounded-2xl p-6 mt-6 text-center"
        >
          <h3 className="text-lg font-medium text-text mb-2">TE・A・TE</h3>
          <p className="text-sm text-text/70 mb-2">ウェルネス・メンタルヘルス支援アプリ</p>
          <p className="text-xs text-text/50">Version 1.0.0</p>
          <div className="mt-4 text-xs text-text/40">
            <p>認証方法: {localStorage.getItem('auth_method') === 'google' ? 'Google' : 'ゲスト'}</p>
            <p>ユーザーID: {localStorage.getItem('user_id')?.substring(0, 8)}...</p>
          </div>
        </motion.div>
        </div>
      </div>
    </div>
  )
}
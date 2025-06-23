'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Bell, User, ArrowLeft, LogOut, Download } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useLanguage } from '../providers/LanguageProvider'
import { Header } from '../components/Header'
import { useSupabase } from '../providers/SupabaseProvider'
import packageJson from '../../package.json'

type SettingItem = {
  label: string;
  type: 'input' | 'toggle' | 'select' | 'time';
  value: string | boolean;
  onChange: (value: any) => void;
  placeholder?: string;
  options?: { value: string; label: string }[];
  disabled?: boolean;
  description?: string;
};

type SettingSection = {
  title: string;
  icon: React.ElementType;
  items: SettingItem[];
};

export default function SettingsPage() {
  const router = useRouter()
  const { language, setLanguage, t } = useLanguage()
  const { supabase } = useSupabase()
  const [settings, setSettings] = useState({
    userName: '',
    rabbitName: '',
    bedtime: '20:00',
    notifications: true
  })
  const [openSelect, setOpenSelect] = useState<string | null>(null);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null)
  const [isAppInstalled, setIsAppInstalled] = useState(false)

  useEffect(() => {
    loadSettings()

    const checkAppInstalled = () => {
      const isStandalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as any).standalone === true
      setIsAppInstalled(isStandalone)
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e)
    }

    checkAppInstalled()
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('appinstalled', () => {
      setIsAppInstalled(true)
      setDeferredPrompt(null)
    })

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    }
  }, [])

  const handleInstallPWA = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt()
      const { outcome } = await deferredPrompt.userChoice
      if (outcome === 'accepted') {
        console.log('PWA installed successfully')
      }
      setDeferredPrompt(null)
    }
  }

  const loadSettings = () => {
    const savedSettings = {
      userName: localStorage.getItem('userName') || '',
      rabbitName: localStorage.getItem('rabbitName') || 'ぴょん',
      bedtime: localStorage.getItem('bedtime') || '20:00',
      notifications: localStorage.getItem('notifications') !== 'false'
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
    if (confirm(t('settings.reset_confirmation'))) {
      // Clear all localStorage data
      localStorage.clear()
      // Redirect to onboarding
      router.push('/onboarding')
    }
  }

  const isInstallable = !!deferredPrompt && !isAppInstalled
  const installDescription = isAppInstalled
    ? t('settings.add_to_homescreen_description_installed')
    : isInstallable
    ? t('settings.add_to_homescreen_description_installable')
    : t('settings.add_to_homescreen_description_unavailable')

  const settingSections: SettingSection[] = [
    {
      title: t('settings.app_settings'),
      icon: Download,
      items: [
        {
          label: t('settings.add_to_homescreen'),
          type: 'toggle',
          value: false,
          onChange: handleInstallPWA,
          disabled: !isInstallable,
          description: installDescription
        }
      ]
    },
    {
      title: t('settings.profile'),
      icon: User,
      items: [
        {
          label: t('settings.your_name'),
          type: 'input',
          value: settings.userName,
          onChange: (value: string) => saveSettings('userName', value),
          placeholder: t('settings.enter_your_name')
        },
        {
          label: t('settings.rabbit_name'),
          type: 'input',
          value: settings.rabbitName,
          onChange: (value: string) => saveSettings('rabbitName', value),
          placeholder: t('settings.enter_rabbit_name')
        }
      ]
    },
    {
      title: t('settings.notifications'),
      icon: Bell,
      items: [
        {
          label: t('settings.enable_notifications'),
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
          label: t('settings.bedtime'),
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
    }
  ]

  const renderSettingItem = (item: SettingItem) => {
    switch (item.type) {
      case 'input':
        if (typeof item.value !== 'string') return null;
        return (
          <input
            type="text"
            value={item.value}
            onChange={(e) => item.onChange(e.target.value)}
            placeholder={item.placeholder}
            className="w-full p-2 sm:p-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm sm:text-base"
          />
        )
      
      case 'select':
        if (typeof item.value !== 'string') return null;
        return (
          <select
            value={item.value}
            onChange={(e) => item.onChange(e.target.value)}
            className="w-full p-2 sm:p-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm sm:text-base"
          >
            {item.options?.map((option: any) => (
              <option key={option.value} value={option.value} className="text-sm">
                {option.label}
              </option>
            ))}
          </select>
        )
      
      case 'toggle':
        if (typeof item.value !== 'boolean') return null;
        return (
          <button
            onClick={() => !item.disabled && item.onChange(!item.value)}
            disabled={item.disabled}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              item.disabled ? 'bg-gray-100 cursor-not-allowed' : item.value ? 'bg-primary' : 'bg-gray-200'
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
        if (typeof item.value !== 'string') return null;
        {
          const timeOptions: { value: string, label: string }[] = [];
          for (let hour = 18; hour <= 24; hour++) {
            const h = hour === 24 ? 0 : hour;
            const ampm = h < 12 || h === 24 ? 'AM' : 'PM';
            let displayHour = h > 12 ? h - 12 : h;
            if (displayHour === 0) displayHour = 12;
            
            const timeString00 = `${String(h).padStart(2, '0')}:00`;
            timeOptions.push({ value: timeString00, label: `${displayHour}:00 ${ampm}` });
            
            if (hour < 24) {
              const timeString30 = `${String(h).padStart(2, '0')}:30`;
              timeOptions.push({ value: timeString30, label: `${displayHour}:30 ${ampm}` });
            }
          }
          // AM/PMの修正
          timeOptions.forEach(opt => {
            const [hourStr] = opt.value.split(':');
            const hour = parseInt(hourStr, 10);
            if (hour >= 18 || hour === 0) {
              if (opt.label.includes('AM') && hour !== 0) {
                opt.label = opt.label.replace('AM', 'PM');
              } else if(hour === 0) {
                 opt.label = opt.label.replace('PM', 'AM');
                 if(opt.label.startsWith('0:')) opt.label = '12' + opt.label.substring(1);
              }
            }
          });
          // 12:30 AM (00:30) を追加
          timeOptions.push({ value: '00:30', label: '12:30 AM' });
          // 時間でソート
          timeOptions.sort((a, b) => a.value.localeCompare(b.value));


          const selectedOption = timeOptions.find(opt => opt.value === item.value);
          const displayValue = selectedOption ? selectedOption.label : item.value;
          const isOpen = openSelect === item.label;

          return (
            <div className="relative w-full">
              <button
                type="button"
                className="w-full p-2 sm:p-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 text-xs sm:text-sm text-left bg-white flex justify-between items-center"
                onClick={() => setOpenSelect(isOpen ? null : item.label)}
              >
                <span>{displayValue}</span>
                <svg className={`w-4 h-4 text-gray-500 transition-transform transform ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
              </button>
              {isOpen && (
                <div 
                  className="absolute z-20 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg"
                  style={{ maxHeight: '160px', overflowY: 'auto' }}
                >
                  <div className="py-1">
                    {timeOptions.map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        className={`w-full text-left px-3 py-2 text-xs sm:text-sm ${item.value === option.value ? 'bg-primary/20' : 'hover:bg-gray-100'}`}
                        onClick={() => {
                          item.onChange(option.value);
                          setOpenSelect(null);
                        }}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        }
      
      default:
        return null
    }
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'linear-gradient(135deg, rgba(166, 218, 244, 0.15) 0%, rgba(241, 191, 255, 0.15) 100%)' }}>
      {/* ヘッダー */}
      <Header />
      
      {/* メインコンテンツ */}
      <div className="flex-1 flex justify-center items-start px-4 sm:px-5 lg:px-8">
        <div className="w-full max-w-2xl py-4 sm:py-6 pb-16 sm:pb-20" style={{ margin: '0 auto' }}>
        {/* Header */}
        <div className="flex items-center mb-4 sm:mb-6">
          <button
            onClick={() => router.back()}
            className="p-2 rounded-full hover:bg-gray-100 transition-colors mr-3"
          >
            <div className="w-5 h-5 text-text">
              <ArrowLeft size={undefined} />
            </div>
          </button>
          <h1 className="text-xl sm:text-2xl font-light text-text">{t('settings.title')}</h1>
        </div>

        {/* Settings Sections */}
        <div className="space-y-4 sm:space-y-6">
          {settingSections.map((section, sectionIndex) => {
            const IconComponent = section.icon as any;
            return (
            <motion.div
              key={section.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: sectionIndex * 0.1 }}
              className="glass-effect rounded-xl sm:rounded-2xl p-4 sm:p-6"
            >
              <div className="flex items-center space-x-3 mb-3 sm:mb-4">
                <div className="w-4 sm:w-5 h-4 sm:h-5 text-primary">
                  <IconComponent size={undefined} />
                </div>
                <h2 className="text-base sm:text-lg font-medium text-text">{section.title}</h2>
              </div>
              
              <div className="space-y-3 sm:space-y-4">
                {section.items.map((item, itemIndex) => (
                  <div key={itemIndex} className="space-y-2">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-4">
                      <label className={`text-text font-medium text-sm sm:text-base ${item.disabled ? 'text-gray-400' : ''}`}>
                        {item.label}
                      </label>
                      <div className="flex-shrink-0 w-full sm:w-auto">
                        {renderSettingItem(item)}
                      </div>
                    </div>
                    {item.description && (
                      <p className="text-xs text-text/60 ml-0">
                        {item.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </motion.div>
            )
          })}

          {/* Reset Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="glass-effect rounded-xl sm:rounded-2xl p-4 sm:p-6"
          >
            <div className="flex items-center space-x-3 mb-3 sm:mb-4">
              <div className="w-4 sm:w-5 h-4 sm:h-5 text-red-500">
                <LogOut size={undefined} />
              </div>
              <h2 className="text-base sm:text-lg font-medium text-text">{t('settings.reset_app')}</h2>
            </div>
            
            <div className="space-y-3 sm:space-y-4">
              <p className="text-xs sm:text-sm text-text/70">
                {t('settings.reset_description')}
              </p>
              <button
                onClick={handleResetApp}
                className="w-full p-3 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors font-medium text-sm sm:text-base"
              >
                {t('settings.reset_button')}
              </button>
            </div>
          </motion.div>
        </div>

        {/* App Info */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="glass-effect rounded-xl sm:rounded-2xl p-4 sm:p-6 mt-4 sm:mt-6 text-center"
        >
          <h3 className="text-base sm:text-lg font-medium text-text mb-2">TE・A・TE</h3>
          <p className="text-xs sm:text-sm text-text/70 mb-2">{t('settings.app_description')}</p>
          <p className="text-xs text-text/50">{t('settings.app_version', { version: packageJson.version })}</p>
          <div className="mt-3 sm:mt-4 text-xs text-text/40">
            <p>{t('settings.auth_method')}: {localStorage.getItem('auth_method') === 'google' ? t('settings.auth_google') : t('settings.auth_guest')}</p>
            <p>{t('settings.user_id')}: {localStorage.getItem('user_id')?.substring(0, 8)}...</p>
          </div>
        </motion.div>
        </div>
      </div>
    </div>
  )
}
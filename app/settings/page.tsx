'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Bell, User, ArrowLeft, LogOut, Download, Database, Wifi, WifiOff } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useLanguage } from '../providers/LanguageProvider'
import { Header } from '../components/Header'
import { useSupabase } from '../providers/SupabaseProvider'
import packageJson from '../../package.json'
import { BackButton } from '../components/BackButton'
import React from 'react'
import ReactDOM from 'react-dom'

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

function TimeDropdown({ value, onChange, label }: { value: string, onChange: (v: string) => void, label: string }) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [dropdownPos, setDropdownPos] = React.useState<{top: number, left: number, width: number}>({top: 0, left: 0, width: 0});
  const buttonRef = React.useRef<HTMLButtonElement>(null);
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  if (typeof value !== 'string') return null;

  // 時間リスト生成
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
  timeOptions.forEach(opt => {
    const [hourStr] = opt.value.split(':');
    const hour = parseInt(hourStr, 10);
    if (hour >= 18 || hour === 0) {
      if (opt.label.includes('AM') && hour !== 0) {
        opt.label = opt.label.replace('AM', 'PM');
      } else if (hour === 0) {
        opt.label = opt.label.replace('PM', 'AM');
        if (opt.label.startsWith('0:')) opt.label = '12' + opt.label.substring(1);
      }
    }
  });
  timeOptions.push({ value: '00:30', label: '12:30 AM' });
  timeOptions.sort((a, b) => a.value.localeCompare(b.value));

  // 外部クリック判定
  React.useEffect(() => {
    if (!isOpen) return;
    const handleClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        buttonRef.current && buttonRef.current.contains(target)
      ) return;
      if (
        dropdownRef.current && dropdownRef.current.contains(target)
      ) return;
      setIsOpen(false);
    };
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, [isOpen]);

  const dropdown = isOpen && typeof window !== 'undefined' ? ReactDOM.createPortal(
    <div
      ref={dropdownRef}
      className="fixed z-[99999] bg-red-500 border border-gray-200 rounded-lg shadow-lg"
      style={{
        top: dropdownPos.top,
        left: dropdownPos.left,
        width: 240,
        maxHeight: '160px',
        overflowY: 'auto',
      }}
    >
      <div className="py-1">
        {timeOptions.map((option) => (
          <button
            key={option.value}
            type="button"
            className={`w-full text-left px-3 py-2 text-xs sm:text-sm ${value === option.value ? 'bg-primary/20' : 'hover:bg-gray-100'}`}
            onClick={() => {
              onChange(option.value);
              setIsOpen(false);
            }}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>,
    document.body
  ) : null;

  return (
    <div className="relative w-full">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => {
          console.log('TimeDropdown clicked');
          if (buttonRef.current) {
            const rect = buttonRef.current.getBoundingClientRect();
            console.log('dropdownPos to set', rect);
            setDropdownPos({
              top: rect.bottom + window.scrollY,
              left: rect.left + window.scrollX,
              width: rect.width
            });
            setIsOpen(true);
          }
        }}
        className="w-full p-2 sm:p-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm sm:text-base text-left bg-white"
      >
        {timeOptions.find(opt => opt.value === value)?.label || value}
      </button>
      {(() => { if (isOpen && typeof window !== 'undefined') { console.log('dropdownPos actual', dropdownPos); } return dropdown })()}
    </div>
  );
}

export default function SettingsPage() {
  const router = useRouter()
  const { language, setLanguage, t } = useLanguage()
  const { supabase, isConnected } = useSupabase()
  const [settings, setSettings] = useState({
    userName: '',
    rabbitName: '',
    bedtime: '20:00',
    notifications: true,
    localMode: false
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

  // 設定が読み込まれた後にベッドタイム通知をスケジュール
  useEffect(() => {
    if (settings.bedtime && settings.notifications) {
      scheduleBedtimeNotification()
    }
  }, [settings.bedtime, settings.notifications])

  // 通知権限の状態を定期的に再確認
  useEffect(() => {
    const checkNotificationPermission = () => {
      if ('Notification' in window) {
        const currentPermission = Notification.permission;
        const savedNotifications = localStorage.getItem('notifications') !== 'false';
        
        // 権限がgrantedなのに設定がオフになっている場合、設定をオンに更新
        if (currentPermission === 'granted' && !savedNotifications) {
          saveSettings('notifications', true);
          scheduleBedtimeNotification();
        }
        // 権限がdeniedなのに設定がオンになっている場合、設定をオフに更新
        else if (currentPermission === 'denied' && savedNotifications) {
          saveSettings('notifications', false);
        }
      }
    };

    // 初回チェック
    checkNotificationPermission();
    
    // 定期的に権限状態を再確認（モバイルでの設定変更に対応）
    const interval = setInterval(checkNotificationPermission, 30000); // 30秒ごとに確認
    
    // ページの可視性変更時にも権限を再確認
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        checkNotificationPermission();
      }
    };
    
    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const handleInstallPWA = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt()
      const { outcome } = await deferredPrompt.userChoice
      if (outcome === 'accepted') {
        // console.log('PWA installed successfully')
        setDeferredPrompt(null)
      }
    }
  }

  const loadSettings = () => {
    const savedSettings = {
      userName: localStorage.getItem('userName') || '',
      rabbitName: localStorage.getItem('rabbitName') || 'ぴょん',
      bedtime: localStorage.getItem('bedtime') || '20:00',
      notifications: localStorage.getItem('notifications') !== 'false',
      localMode: localStorage.getItem('localMode') === 'true'
    }
    setSettings(savedSettings)
    
    // ベッドタイム設定が存在しない場合はデフォルト値を設定
    if (!localStorage.getItem('bedtime')) {
      localStorage.setItem('bedtime', '20:00')
    }
  }

  const saveSettings = (key: string, value: any) => {
    localStorage.setItem(key, value.toString())
    setSettings(prev => ({ ...prev, [key]: value }))
    
    // ベッドタイム設定が変更された場合、通知のスケジュールを更新
    if (key === 'bedtime' && settings.notifications) {
      scheduleBedtimeNotification()
    }
  }

  const requestNotificationPermission = async () => {
    if ('Notification' in window) {
      const currentPermission = Notification.permission;
      
      if (currentPermission === 'denied') {
        // モバイルでの詳細な案内
        const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        
        if (isMobile) {
          alert(
            '通知がブロックされています。\n\n' +
            '【設定方法】\n' +
            '1. ブラウザの設定を開く\n' +
            '2. 「サイトの設定」または「プライバシーとセキュリティ」を選択\n' +
            '3. 「通知」を選択\n' +
            '4. このサイトの通知を「許可」に変更\n\n' +
            '設定後、再度通知をオンにしてください。'
          );
        } else {
          alert('通知がブロックされています。ブラウザの設定から通知を許可してください。');
        }
        
        // 権限状態を再確認
        setTimeout(() => {
          const newPermission = Notification.permission;
          if (newPermission === 'granted') {
            saveSettings('notifications', true);
            scheduleBedtimeNotification();
          } else {
            saveSettings('notifications', false);
          }
        }, 2000);
        
        return;
      }
      
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        saveSettings('notifications', true);
        scheduleBedtimeNotification();
      } else {
        saveSettings('notifications', false);
      }
    }
  }

  const scheduleBedtimeNotification = () => {
    if ('serviceWorker' in navigator && settings.notifications) {
      // ベッドタイム通知をスケジュール
      handleBedtimeNotification()
      console.log('Bedtime notification scheduled for', settings.bedtime)
    }
  }

  const handleBedtimeNotification = () => {
    if (settings.bedtime) {
      const [hours, minutes] = settings.bedtime.split(':').map(Number)
      const now = new Date()
      const bedtime = new Date(now)
      bedtime.setHours(hours, minutes, 0, 0)
      
      // 今日のベッドタイムが既に過ぎている場合は明日に設定
      if (bedtime <= now) {
        bedtime.setDate(bedtime.getDate() + 1)
      }
      
      const timeUntilBedtime = bedtime.getTime() - now.getTime()
      
      // ベッドタイムの1時間前に通知をスケジュール
      const notificationTime = timeUntilBedtime - (60 * 60 * 1000) // 1時間前
      
      if (notificationTime > 0) {
        setTimeout(() => {
          if ('Notification' in window && Notification.permission === 'granted') {
            new Notification(t('notification.bedtime.title'), {
              body: t('notification.bedtime.message'),
              icon: '/icon-192x192.png',
              tag: 'bedtime-notification'
            })
          }
        }, notificationTime)
        
        console.log('Bedtime notification scheduled for', new Date(Date.now() + notificationTime))
      }
    }
  }

  const handleLocalModeToggle = () => {
    const newLocalMode = !settings.localMode
    setSettings(prev => ({ ...prev, localMode: newLocalMode }))
    localStorage.setItem('app_settings', JSON.stringify({ ...settings, localMode: newLocalMode }))
    
    if (newLocalMode) {
      // console.log('Local mode enabled')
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
      title: t('settings.data_storage'),
      icon: Database,
      items: [
        {
          label: t('settings.local_mode'),
          type: 'toggle',
          value: settings.localMode,
          onChange: handleLocalModeToggle,
          description: t('settings.local_mode_description')
        }
      ]
    },
    {
      title: t('settings.supabase_connection'),
      icon: isConnected ? Wifi : WifiOff,
      items: [
        {
          label: t('settings.supabase_status'),
          type: 'select',
          value: isConnected ? 'connected' : 'disconnected',
          onChange: () => { }, // 読み取り専用
          options: [
            { value: 'connected', label: t('settings.supabase_connected') },
            { value: 'disconnected', label: t('settings.supabase_disconnected') }
          ],
          disabled: true,
          description: t('settings.supabase_description')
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
              // 通知をオンにする場合
              if ('Notification' in window) {
                const currentPermission = Notification.permission;
                
                if (currentPermission === 'granted') {
                  // 既に許可されている場合は設定を更新
                  saveSettings('notifications', true);
                  scheduleBedtimeNotification();
                } else if (currentPermission === 'default') {
                  // 未設定の場合は権限を要求
                  requestNotificationPermission();
                } else if (currentPermission === 'denied') {
                  // 拒否されている場合は案内を表示
                  requestNotificationPermission();
                }
              }
            } else {
              // 通知をオフにする場合
              saveSettings('notifications', false);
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
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${item.disabled ? 'bg-gray-100 cursor-not-allowed' : item.value ? 'bg-primary' : 'bg-gray-200'
              }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${item.value ? 'translate-x-6' : 'translate-x-1'
                }`}
            />
          </button>
        )

      case 'time':
        if (typeof item.value !== 'string') return null;
        // 時間リスト生成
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
        timeOptions.forEach(opt => {
          const [hourStr] = opt.value.split(':');
          const hour = parseInt(hourStr, 10);
          if (hour >= 18 || hour === 0) {
            if (opt.label.includes('AM') && hour !== 0) {
              opt.label = opt.label.replace('AM', 'PM');
            } else if (hour === 0) {
              opt.label = opt.label.replace('PM', 'AM');
              if (opt.label.startsWith('0:')) opt.label = '12' + opt.label.substring(1);
            }
          }
        });
        timeOptions.push({ value: '00:30', label: '12:30 AM' });
        timeOptions.sort((a, b) => a.value.localeCompare(b.value));
        return (
          <select
            value={item.value}
            onChange={e => item.onChange(e.target.value)}
            className="w-full p-2 sm:p-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm sm:text-base"
          >
            {timeOptions.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        );

      default:
        return null
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="p-4 sm:p-6 pb-20">
        <div className="absolute top-16 left-4 md:hidden z-20">
          <BackButton />
        </div>
        <div className="relative max-w-2xl mx-auto pt-12">
          <div className="absolute top-12 -left-16 hidden md:block">
            <BackButton />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 text-center mb-8">{t('settings.title')}</h1>

          {settingSections.map((section, sectionIndex) => (
            <motion.div
              key={section.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: sectionIndex * 0.1 }}
              className="glass-effect rounded-xl sm:rounded-2xl p-4 sm:p-6"
            >
              <div className="flex items-center space-x-3 mb-3 sm:mb-4">
                <div className="w-4 sm:w-5 h-4 sm:h-5 text-primary">
                  {React.createElement(section.icon as React.ElementType, { size: 20, color: 'currentColor' })}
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
          ))}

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
  )
}
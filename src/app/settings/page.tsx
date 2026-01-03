'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Bell, User, ArrowLeft, LogOut, Download, Database, Wifi, WifiOff, AlertTriangle, Trash2, Settings, Shield } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useLanguage } from '../../providers/LanguageProvider'
import { Header } from '../../components/layout/Header'
import packageJson from '../../../package.json'
import React from 'react'
import ReactDOM from 'react-dom'

// TypeScriptの型定義を拡張
declare global {
  interface Window {
    bedtimeNotificationTimer?: NodeJS.Timeout;
  }
}

type SettingItem = {
  label: string | React.ReactNode;
  type: 'input' | 'toggle' | 'select' | 'time' | 'button';
  value: string | boolean;
  onChange: (value: any) => void;
  placeholder?: string;
  options?: { value: string; label: string }[];
  disabled?: boolean;
  description?: string | React.ReactNode | (() => string);
};

type SettingSection = {
  title: string;
  icon: React.ElementType;
  items: SettingItem[];
};

function TimeDropdown({ value, onChange, label }: { value: string, onChange: (v: string) => void, label: string }) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [dropdownPos, setDropdownPos] = React.useState<{ top: number, left: number, width: number }>({ top: 0, left: 0, width: 240 });
  const buttonRef = React.useRef<HTMLButtonElement>(null);
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  if (typeof value !== 'string') return null;

  // 時間リスト生成
  const timeOptions: { value: string, label: string }[] = [];
  for (let hour = 0; hour < 24; hour++) {
    const ampm = hour < 12 ? 'AM' : 'PM';
    const displayHour = hour % 12 === 0 ? 12 : hour % 12;

    timeOptions.push({
      value: `${String(hour).padStart(2, '0')}:00`,
      label: `${displayHour}:00 ${ampm}`
    });
    timeOptions.push({
      value: `${String(hour).padStart(2, '0')}:30`,
      label: `${displayHour}:30 ${ampm}`
    });
  }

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

  const openDropdown = () => {
    if (buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      const dropdownHeight = 200; // max-height と合わせる（少し余裕を持たせる）

      let top = rect.bottom;
      let left = rect.left;
      const width = rect.width; // ボタンと同じ幅にする

      // 画面下端にはみ出す場合は上に表示
      if (rect.bottom + dropdownHeight > window.innerHeight) {
        top = rect.top - dropdownHeight;
      }

      setDropdownPos({ top, left, width });
      setIsOpen(true);
    }
  };

  const dropdown = isOpen && typeof window !== 'undefined' ? ReactDOM.createPortal(
    <div
      ref={dropdownRef}
      className="fixed z-[999999] bg-white border border-gray-200 rounded-lg shadow-lg"
      style={{
        top: dropdownPos.top,
        left: dropdownPos.left,
        width: dropdownPos.width,
        maxHeight: '200px',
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
        onClick={openDropdown}
        className="w-full p-2 sm:p-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm sm:text-base text-left bg-white"
      >
        {timeOptions.find(opt => opt.value === value)?.label || value}
      </button>
      {dropdown}
    </div>
  );
}

export default function SettingsPage() {
  const router = useRouter()
  const { language, setLanguage, t } = useLanguage()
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
  const [isInstallable, setIsInstallable] = useState(false);
  const [deviceType, setDeviceType] = useState<'desktop' | 'mobile' | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && typeof navigator !== 'undefined') {
      const ua = navigator.userAgent;
      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
      setDeviceType(isMobile ? 'mobile' : 'desktop');
    }
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const standalone = window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone;
      setIsStandalone(!!standalone);
    }
  }, []);

  useEffect(() => {
    const loadData = async () => {
      await loadSettings()
    }
    loadData()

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

  useEffect(() => {
    const handler = (e: any) => {
      setIsInstallable(true);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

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
        // 権限がgrantedの場合は必ず設定をオンにする
        else if (currentPermission === 'granted') {
          saveSettings('notifications', true);
          scheduleBedtimeNotification();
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

  const loadSettings = async () => {
    const userName = localStorage.getItem('userName') || ''
    const rabbitName = localStorage.getItem('rabbitName') || 'ぴょん'

    const savedSettings = {
      userName: userName,
      rabbitName: rabbitName,
      bedtime: localStorage.getItem('bedtime') || '20:00',
      notifications: localStorage.getItem('notifications') !== 'false',
      localMode: localStorage.getItem('localMode') === 'true'
    }

    // 通知設定を権限状態に基づいて調整
    if ('Notification' in window) {
      const permission = Notification.permission;
      if (permission === 'granted') {
        savedSettings.notifications = true;
        localStorage.setItem('notifications', 'true');
      } else if (permission === 'denied') {
        savedSettings.notifications = false;
        localStorage.setItem('notifications', 'false');
      }
    }

    setSettings(savedSettings)

    // ベッドタイム設定が存在しない場合はデフォルト値を設定
    if (!localStorage.getItem('bedtime')) {
      localStorage.setItem('bedtime', '20:00')
    }
  }

  const saveSettings = async (key: string, value: any) => {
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
            '🔔 通知がブロックされています！\n\n' +
            '【設定方法】\n' +
            '📱 スマートフォンの場合：\n' +
            '1. ブラウザの設定を開く\n' +
            '2. 「サイトの設定」または「プライバシーとセキュリティ」を選択\n' +
            '3. 「通知」を選択\n' +
            '4. このサイトの通知を「許可」に変更\n\n' +
            '💻 デスクトップの場合：\n' +
            '1. アドレスバーの左側の🔒アイコンをクリック\n' +
            '2. 「通知」を「許可」に変更\n\n' +
            '設定後、再度通知をオンにしてください。'
          );
        } else {
          alert(
            '🔔 通知がブロックされています！\n\n' +
            '【設定方法】\n' +
            '1. アドレスバーの左側の🔒アイコンをクリック\n' +
            '2. 「通知」を「許可」に変更\n' +
            '3. ページを再読み込み\n\n' +
            '設定後、再度通知をオンにしてください。'
          );
        }

        // 権限状態を再確認
        setTimeout(() => {
          const newPermission = Notification.permission;
          if (newPermission === 'granted') {
            saveSettings('notifications', true);
            scheduleBedtimeNotification();
            alert('✅ 通知が許可されました！');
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
    if (settings.notifications && 'Notification' in window && Notification.permission === 'granted') {
      // 既存のタイマーをクリア
      if (window.bedtimeNotificationTimer) {
        clearTimeout(window.bedtimeNotificationTimer)
      }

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

      // ベッドタイムの1時間前の時刻を計算
      const notificationTime = new Date(bedtime.getTime() - (60 * 60 * 1000))

      // 通知時刻が過去の場合は明日に設定
      if (notificationTime <= now) {
        notificationTime.setDate(notificationTime.getDate() + 1)
      }

      const timeUntilNotification = notificationTime.getTime() - now.getTime()

      if (timeUntilNotification > 0) {
        window.bedtimeNotificationTimer = setTimeout(() => {
          if ('Notification' in window && Notification.permission === 'granted') {
            new Notification(t('notification.bedtime.title'), {
              body: t('notification.bedtime.message'),
              icon: '/icon-192x192.png',
              tag: 'bedtime-notification'
            })

            // 次の日の通知もスケジュール
            scheduleBedtimeNotification()
          }
        }, timeUntilNotification)

        console.log('ベッドタイム通知をスケジュール:', notificationTime.toLocaleString())
      }
    }
  }

  const handleLocalModeToggle = () => {
    const newLocalMode = !settings.localMode
    setSettings(prev => ({ ...prev, localMode: newLocalMode }))
    localStorage.setItem('app_settings', JSON.stringify({ ...settings, localMode: newLocalMode }))
  }

  const handleResetApp = () => {
    if (confirm(t('settings.reset_confirmation'))) {
      // Clear all localStorage data
      localStorage.clear()
      // Redirect to onboarding
      router.push('/onboarding')
    }
  }

  const handleResetOnboarding = () => {
    if (confirm(t('settings.confirm_reset_onboarding'))) {
      // オンボーディング関連のデータをクリア
      localStorage.removeItem('onboarding_completed')
      localStorage.removeItem('rabbitName')
      localStorage.removeItem('userName')

      console.log('Onboarding data cleared, redirecting to onboarding')

      // オンボーディングページに移動
      router.push('/onboarding')
    }
  }

  const settingSections: SettingSection[] = [
    ...(
      !isStandalone ? [
        {
          title: t('settings.app_settings'),
          icon: Download,
          items: [
            {
              label: t('settings.add_to_homescreen'),
              type: 'toggle' as const,
              value: false,
              onChange: () => { },
              disabled: true,
              description: (
                <>
                  {t('install.unsupported_browser')}
                  <br />
                  <span className="text-xs text-red-500">{t('install.maybe_installed')}</span>
                </>
              )
            }
          ]
        }
      ] : []
    ),
    /* {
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
    }, */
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
        },
        {
          label: t('settings.reset_onboarding'),
          type: 'button',
          value: '',
          onChange: handleResetOnboarding,
          description: t('settings.reset_onboarding_description')
        }
      ]
    },
    {
      title: t('settings.notifications'),
      icon: Bell,
      items: [
        {
          label: (
            <div className="flex items-center space-x-2">
              <span>{t('settings.enable_notifications')}</span>
              {('Notification' in window && Notification.permission === 'denied') && (
                <AlertTriangle className="w-4 h-4 text-red-500" />
              )}
            </div>
          ),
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
                  // 拒否されている場合は詳細な案内を表示
                  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

                  if (isMobile) {
                    alert(t('notification.permission_denied_mobile'));
                  } else {
                    alert(t('notification.permission_denied_desktop'));
                  }

                  // 権限状態を再確認
                  setTimeout(() => {
                    const newPermission = Notification.permission;
                    if (newPermission === 'granted') {
                      saveSettings('notifications', true);
                      scheduleBedtimeNotification();
                      alert(t('notification.permission_granted'));
                    } else {
                      saveSettings('notifications', false);
                    }
                  }, 2000);

                  return;
                }
              }
            } else {
              // 通知をオフにする場合
              saveSettings('notifications', false);
            }
          },
          description: (() => {
            // モバイル判定
            const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

            if (isMobile && !isStandalone) {
              return 'モバイルではインストールしないと使えません。';
            }

            if ('Notification' in window) {
              const permission = Notification.permission;
              if (permission === 'denied') {
                return t('notification.status.blocked');
              } else if (permission === 'default') {
                return t('notification.status.permission_needed');
              } else if (permission === 'granted') {
                return t('notification.status.enabled');
              }
            }
            return t('notification.status.not_supported');
          })(),
          disabled: false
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

  // 通知のデバッグ情報を表示
  const notificationDebugInfo = () => {
    if ('Notification' in window) {
      const permission = Notification.permission;
      const savedSetting = localStorage.getItem('notifications') !== 'false';
      const isEnabled = settings.notifications;

      return (
        <div className="mt-2 p-2 bg-gray-50 rounded text-xs text-gray-600">
          <p>{t('notification.debug.permission')}: {permission}</p>
          <p>{t('notification.debug.saved_setting')}: {savedSetting ? t('notification.debug.on') : t('notification.debug.off')}</p>
          <p>{t('notification.debug.current_setting')}: {isEnabled ? t('notification.debug.on') : t('notification.debug.off')}</p>
          <p>{t('notification.debug.consistency')}: {permission === 'granted' && isEnabled ? '✅' : permission === 'denied' && !isEnabled ? '✅' : '⚠️'}</p>
        </div>
      );
    }
    return null;
  };

  const renderSettingItem = (item: SettingItem) => {
    switch (item.type) {
      case 'input':
        if (typeof item.value !== 'string') return null;
        return (
          <input
            type="text"
            value={item.value}
            onChange={(e) => item.onChange(e.target.value)}
            className="w-full p-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 text-right bg-white"
            placeholder={item.placeholder}
          />
        );
      case 'time':
        if (typeof item.value !== 'string') return null;
        return (
          <div className="w-32">
            <TimeDropdown
              label=""
              value={item.value}
              onChange={item.onChange}
            />
          </div>
        );
      case 'toggle':
        if (typeof item.value !== 'boolean') return null;
        return (
          <button
            onClick={() => item.onChange(!item.value)}
            disabled={item.disabled}
            className={`w-12 h-6 rounded-full transition-colors relative ${item.value ? 'bg-primary' : 'bg-gray-300'} ${item.disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <div className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${item.value ? 'left-7' : 'left-1'}`} />
          </button>
        );
      case 'select':
        if (typeof item.value !== 'string' || !item.options) return null;
        return (
          <div className="relative">
            <button
              onClick={() => setOpenSelect(openSelect === item.label ? null : (item.label as string))}
              className="p-2 border border-gray-200 rounded-lg bg-white min-w-[120px] text-right"
              disabled={item.disabled}
            >
              {item.options.find(opt => opt.value === item.value)?.label || item.value}
            </button>
            {openSelect === item.label && (
              <div className="absolute right-0 top-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-10 min-w-[120px]">
                {item.options.map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => {
                      item.onChange(opt.value);
                      setOpenSelect(null);
                    }}
                    className="w-full p-2 text-left hover:bg-gray-50 text-sm"
                    disabled={item.disabled}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      case 'button':
        return (
          <button
            onClick={item.onChange}
            disabled={item.disabled}
            className={`px-4 py-2 rounded-lg text-sm bg-gray-100 hover:bg-gray-200 text-text transition-colors ${item.disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {t('settings.execute')}
          </button>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <Header />

      <main className="container mx-auto px-4 pt-4 max-w-lg">
        <h1 className="text-2xl font-bold text-text mb-6">{t('settings.title')}</h1>

        <div className="space-y-6">
          {settingSections.map((section, index) => (
            <motion.div
              key={section.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="bg-white rounded-2xl shadow-sm overflow-hidden"
            >
              <div className="p-4 bg-primary/5 flex items-center gap-2">
                <section.icon className="w-5 h-5 text-primary" />
                <h2 className="font-semibold text-text">{section.title}</h2>
              </div>

              <div className="divide-y divide-gray-100">
                {section.items.map((item, itemIndex) => (
                  <div key={itemIndex} className="p-4">
                    <div className="flex justify-between items-center mb-2">
                      <span className="font-medium text-text">{item.label}</span>
                      {renderSettingItem(item)}
                    </div>
                    {item.description && (
                      <p className="text-xs text-text/60 mt-1">
                        {typeof item.description === 'function' ? item.description() : item.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </motion.div>
          ))}

          {/* Version Info */}
          <div className="text-center text-xs text-text/40 py-8">
            <p>TEATE v{packageJson.version}</p>
            <button
              onClick={handleResetApp}
              className="mt-4 text-red-500 hover:text-red-600 underline"
            >
              {t('settings.reset_app')}
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}
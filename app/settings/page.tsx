'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Bell, User, ArrowLeft, LogOut, Download, Database, Wifi, WifiOff, AlertTriangle, Trash2, Settings, Shield } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useLanguage } from '../providers/LanguageProvider'
import { Header } from '../components/Header'
import { useSupabase } from '../providers/SupabaseProvider'
import packageJson from '../../package.json'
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
  const [dropdownPos, setDropdownPos] = React.useState<{top: number, left: number, width: number}>({top: 0, left: 0, width: 240});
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

  const openDropdown = () => {
    if (buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      let top = rect.bottom + window.scrollY;
      let left = rect.left + window.scrollX;
      const width = rect.width;
      // 画面右端にはみ出す場合は左に寄せる
      const dropdownWidth = 240;
      if (left + dropdownWidth > window.innerWidth) {
        left = window.innerWidth - dropdownWidth - 8; // 8px余白
      }
      // 画面下端にはみ出す場合は上に表示
      const dropdownHeight = 160;
      if (top + dropdownHeight > window.innerHeight + window.scrollY) {
        top = rect.top + window.scrollY - dropdownHeight;
      }
      setDropdownPos({ top, left, width: dropdownWidth });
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
  const { supabase, isConnected, user, loadUserProfile, saveUserProfile, deleteUserAccount } = useSupabase()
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
    let userName = ''
    let rabbitName = 'ぴょん'
    
    if (user && loadUserProfile) {
      // Supabaseからプロファイルを読み込み
      try {
        const profile = await loadUserProfile(user.id)
        if (profile) {
          userName = profile.userName
          rabbitName = profile.rabbitName
          // ローカルストレージも更新
          localStorage.setItem('userName', userName)
          localStorage.setItem('rabbitName', rabbitName)
        } else {
          // Supabaseにプロファイルがない場合はローカルから取得
          userName = localStorage.getItem('userName') || ''
          rabbitName = localStorage.getItem('rabbitName') || 'ぴょん'
        }
      } catch (error) {
        console.error('Error loading user profile:', error)
        // エラーの場合はローカルストレージを使用
        userName = localStorage.getItem('userName') || ''
        rabbitName = localStorage.getItem('rabbitName') || 'ぴょん'
      }
    } else {
      // ログインしていない場合はローカルストレージから取得
      userName = localStorage.getItem('userName') || ''
      rabbitName = localStorage.getItem('rabbitName') || 'ぴょん'
    }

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
    
    // ユーザー名またはウサギ名が変更された場合はSupabaseにも同期
    if ((key === 'userName' || key === 'rabbitName') && user && saveUserProfile) {
      try {
        const userName = key === 'userName' ? value : settings.userName
        const rabbitName = key === 'rabbitName' ? value : settings.rabbitName
        
        const success = await saveUserProfile(user.id, userName, rabbitName)
        if (success) {
          console.log(`${key} synced to Supabase successfully`)
        } else {
          console.error(`Failed to sync ${key} to Supabase`)
        }
      } catch (error) {
        console.error(`Error syncing ${key} to Supabase:`, error)
      }
    }
    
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

  const handleDeleteAccount = async () => {
    if (!user) {
      alert('アカウントにログインしていません')
      return
    }

    // 二重確認
    const firstConfirm = confirm(
      '⚠️ 警告: アカウントを削除すると、すべてのデータが永久に失われます。\n\n本当にアカウントを削除しますか？'
    )
    
    if (!firstConfirm) return

    const secondConfirm = confirm(
      '最終確認: この操作は取り消せません。\n\n• すべての気分記録\n• すべての呼吸セッション\n• すべてのチャット履歴\n• プロフィール情報\n\nが完全に削除されます。\n\n本当に削除しますか？'
    )
    
    if (!secondConfirm) return

    try {
      console.log('Starting account deletion...')
      const success = await deleteUserAccount()
      
      if (success) {
        alert('✅ アカウントが正常に削除されました。TEATEをご利用いただき、ありがとうございました。')
        // オンボーディングページにリダイレクト
        router.push('/onboarding')
      } else {
        alert('❌ アカウントの削除に失敗しました。しばらく後にもう一度お試しください。')
      }
    } catch (error) {
      console.error('Error deleting account:', error)
      alert('❌ アカウントの削除中にエラーが発生しました。')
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
              onChange: () => {},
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
    ...(user ? [
      {
        title: 'アカウント管理',
        icon: Shield,
        items: [
          {
            label: '⚠️ アカウント削除',
            type: 'button' as const,
            value: '',
            onChange: handleDeleteAccount,
            description: '⚠️ 警告: この操作は取り消せません。すべてのデータが永久に削除されます。',
            disabled: false
          }
        ]
      }
    ] : []),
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
        },
        // テスト通知ボタンをコメントアウト
        /*
        {
          label: 'テスト通知',
          type: 'button',
          value: '',
          onChange: () => {
            if ('Notification' in window && Notification.permission === 'granted') {
              new Notification(t('notification.bedtime.title'), {
                body: t('notification.bedtime.message'),
                icon: '/icon-192x192.png',
                tag: 'test-notification'
              })
            } else {
              alert('通知が許可されていません。')
            }
          },
          description: 'ベッドタイム通知をテスト送信します'
        },
        */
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
        const isNotificationDenied = 'Notification' in window && Notification.permission === 'denied';
        return (
          <button
            onClick={() => item.onChange(!item.value)}
            disabled={item.disabled}
            className={`
              relative inline-flex h-6 w-11 items-center rounded-full transition-colors
              ${item.value ? 'bg-pink-500' : 'bg-gray-300'}
              ${item.disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:opacity-80'}
              ${isNotificationDenied ? 'ring-2 ring-red-300' : ''}
            `}
            title={isNotificationDenied ? '通知がブロックされています。クリックして設定方法を確認してください。' : ''}
          >
            <span
              className={`
                inline-block h-4 w-4 transform rounded-full bg-white transition-transform
                ${item.value ? 'translate-x-6' : 'translate-x-1'}
              `}
            />
          </button>
        )

      case 'time':
        if (typeof item.value !== 'string') return null;
        // 18:00（6:00 PM）〜5:30 AMまでの選択肢を生成
        const options = [
          { value: '18:00', label: '6:00 PM' },
          { value: '18:30', label: '6:30 PM' },
          { value: '19:00', label: '7:00 PM' },
          { value: '19:30', label: '7:30 PM' },
          { value: '20:00', label: '8:00 PM' },
          { value: '20:30', label: '8:30 PM' },
          { value: '21:00', label: '9:00 PM' },
          { value: '21:30', label: '9:30 PM' },
          { value: '22:00', label: '10:00 PM' },
          { value: '22:30', label: '10:30 PM' },
          { value: '23:00', label: '11:00 PM' },
          { value: '23:30', label: '11:30 PM' },
          { value: '00:00', label: '12:00 AM' },
          { value: '00:30', label: '12:30 AM' },
          { value: '01:00', label: '1:00 AM' },
          { value: '01:30', label: '1:30 AM' },
          { value: '02:00', label: '2:00 AM' },
          { value: '02:30', label: '2:30 AM' },
          { value: '03:00', label: '3:00 AM' },
          { value: '03:30', label: '3:30 AM' },
          { value: '04:00', label: '4:00 AM' },
          { value: '04:30', label: '4:30 AM' },
          { value: '05:00', label: '5:00 AM' },
          { value: '05:30', label: '5:30 AM' },
        ];
        return (
          <select
            value={item.value}
            onChange={e => item.onChange(e.target.value)}
            className="w-full p-2 sm:p-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm sm:text-base"
          >
            {options.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        )

      case 'button':
        if (typeof item.value !== 'string') return null;
        return (
          <button
            onClick={item.onChange}
            className="w-full p-3 bg-primary text-white rounded-lg hover:bg-primary/80 transition-colors text-sm sm:text-base"
          >
            {item.label}
          </button>
        )

      default:
        return null
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="p-4 sm:p-6 pb-20">
        <div className="relative max-w-2xl mx-auto pt-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 text-center mb-8">{t('settings.title')}</h1>

          {/* PWAインストール案内・説明文 */}
          {/* 案内文はトグル下のdescriptionにのみ表示するため、ここは削除 */}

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
                <h2 className="text-base sm:text-lg text-text">{section.title}</h2>
              </div>

              <div className="space-y-3 sm:space-y-4">
                {section.items.map((item, itemIndex) => (
                  <div key={itemIndex} className="space-y-2">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-4">
                      <label className={`text-text text-sm sm:text-base ${item.disabled ? 'text-gray-400' : ''}`}>
                        {item.label}
                      </label>
                      <div className="flex-shrink-0 w-full sm:w-auto">
                        {renderSettingItem(item)}
                      </div>
                    </div>
                    {item.description && (
                      <p className="text-xs text-text/60 ml-0">
                        {typeof item.description === 'function' ? item.description() : item.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </motion.div>
          ))}

          {/* 通知デバッグ情報 */}
          {settingSections.find(section => section.title === t('settings.notifications')) && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="glass-effect rounded-xl sm:rounded-2xl p-4 sm:p-6 mt-4"
            >
              <h3 className="text-sm text-gray-700 mb-2">{t('notification.debug.title')}</h3>
              {notificationDebugInfo()}
            </motion.div>
          )}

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
              <h2 className="text-base sm:text-lg text-text">{t('settings.reset_app')}</h2>
            </div>

            <div className="space-y-3 sm:space-y-4">
              <p className="text-xs sm:text-sm text-text/70">
                {t('settings.reset_description')}
              </p>
              <button
                onClick={handleResetApp}
                className="w-full p-3 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors text-sm sm:text-base"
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
          <h3 className="text-base sm:text-lg text-text mb-2">TE・A・TE</h3>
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
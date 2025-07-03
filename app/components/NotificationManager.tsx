'use client'

import { useEffect, useState } from 'react'
import { useLanguage } from '../providers/LanguageProvider'
import { Bell, X } from 'lucide-react'
import { useSupabase } from '../providers/SupabaseProvider'

// TypeScriptの型定義を拡張
declare global {
  interface Window {
    bedtimeNotificationTimer?: NodeJS.Timeout;
  }
  
  interface BeforeInstallPromptEvent extends Event {
    readonly platforms: string[];
    readonly userChoice: Promise<{
      outcome: 'accepted' | 'dismissed';
      platform: string;
    }>;
    prompt(): Promise<void>;
  }
}

// Notification型を修正
type NotificationType = 'mood' | 'training' | 'chat' | 'gratitude' | 'bedtime' | 'lunch';
interface Notification {
  id: string;
  type: NotificationType;
  timestamp: Date;
  isRead: boolean;
}

export function NotificationManager({ open, onOpen, onClose }: { open?: boolean, onOpen?: () => void, onClose?: () => void } = {}) {
  const { t } = useLanguage()
  const { user } = useSupabase()
  const [isSupported, setIsSupported] = useState(false)
  const [permission, setPermission] = useState<NotificationPermission>('default')
  const [showSettings, setShowSettings] = useState(false)
  const [bedtimeHour, setBedtimeHour] = useState(22)
  const [bedtimeMinute, setBedtimeMinute] = useState(0)
  const [isEnabled, setIsEnabled] = useState(false)
  const [notificationType, setNotificationType] = useState<'daily' | 'bedtime' | 'both'>('daily')
  const [dailyTime, setDailyTime] = useState('09:00')
  const [weeklyReport, setWeeklyReport] = useState(false)
  const [showInstallPrompt, setShowInstallPrompt] = useState(false)
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [showNotifications, setShowNotifications] = useState(false)

  // 外部制御と同期
  useEffect(() => {
    if (typeof open === 'boolean') {
      setShowNotifications(open)
    }
  }, [open])

  const handleOpen = () => {
    setShowNotifications(true)
    if (onOpen) onOpen()
  }
  const handleClose = () => {
    setShowNotifications(false)
    if (onClose) onClose()
  }

  // 通知権限を確認・要求
  useEffect(() => {
    const checkPermission = () => {
      if ('Notification' in window) {
        const currentPermission = Notification.permission;
        setPermission(currentPermission);
        
        // 権限がdefaultの場合のみ自動で要求
        if (currentPermission === 'default') {
          Notification.requestPermission().then(permission => {
            setPermission(permission);
          });
        }
      }
    };

    // 初回チェック
    checkPermission();
    
    // 定期的に権限状態を再確認（モバイルでの設定変更に対応）
    const interval = setInterval(checkPermission, 30000); // 30秒ごとに確認
    
    // ページの可視性変更時にも権限を再確認
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        checkPermission();
      }
    };
    
    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // 通知を送信する関数
  const sendNotification = async (title: string, options: NotificationOptions) => {
    if (!isSupported || permission !== 'granted') return

    try {
      const notification = new Notification(title, options)
      
      notification.onclick = () => {
        window.focus()
        notification.close()
      }
      
      notification.onclose = () => {
        console.log('Notification closed')
      }
      
      notification.onerror = (event: Event) => {
        console.error('Notification error:', event)
      }
      
      return notification
    } catch (error) {
      console.error('Failed to send notification:', error)
    }
  }

  // テスト用の通知送信関数
  const sendTestNotification = () => {
    // 最新の言語設定で通知テキストを取得
    const title = t('notification.bedtime.title')
    const message = t('notification.bedtime.message')
    
    console.log('Sending test notification with current language:', { title, message })
    
    sendNotification(title, {
      body: message,
      icon: '/icon-192x192.png',
      badge: '/icon-192x192.png',
      tag: 'teate-notification'
    })
    addLocalNotification('bedtime')
  }

  // 通知テキストをtypeから取得する関数
  function getNotificationText(type: NotificationType, t: (key: string) => string) {
    switch (type) {
      case 'bedtime':
        return {
          title: t('notification.bedtime.title'),
          message: t('notification.bedtime.message'),
        };
      case 'lunch':
        return {
          title: t('notification.lunch.title'),
          message: t('notification.lunch.message'),
        };
      case 'mood':
        return {
          title: t('notification.lunch.title'),
          message: t('notification.lunch.message'),
        };
      // 必要に応じて他のタイプも追加
      default:
        return { title: '', message: '' };
    }
  }

  // ローカル通知を追加
  const addLocalNotification = (type: NotificationType) => {
    const newNotification: Notification = {
      id: Date.now().toString(),
      type,
      timestamp: new Date(),
      isRead: false,
    };
    setNotifications(prev => [newNotification, ...prev]);
    try {
      const storedData = localStorage.getItem('notifications');
      let storedNotifications: Notification[] = [];
      if (storedData) {
        const parsed = JSON.parse(storedData);
        if (Array.isArray(parsed)) {
          storedNotifications = parsed;
        } else {
          storedNotifications = [];
        }
      }
      storedNotifications.unshift(newNotification);
      localStorage.setItem('notifications', JSON.stringify(storedNotifications.slice(0, 50)));
    } catch (error) {
      localStorage.setItem('notifications', JSON.stringify([newNotification]));
    }
  };

  // 通知を既読にする
  const markAsRead = (id: string) => {
    setNotifications(prev => 
      prev.map(notification => 
        notification.id === id 
          ? { ...notification, isRead: true }
          : notification
      )
    )
    
    // ローカルストレージも更新
    try {
      const storedData = localStorage.getItem('notifications')
      if (storedData) {
        const parsed = JSON.parse(storedData)
        if (Array.isArray(parsed)) {
          const updatedNotifications = parsed.map((notification: Notification) =>
            notification.id === id 
              ? { ...notification, isRead: true }
              : notification
          )
          localStorage.setItem('notifications', JSON.stringify(updatedNotifications))
        }
      }
    } catch (error) {
      console.error('Error updating notification in localStorage:', error)
    }
  }

  // 通知を削除
  const removeNotification = (id: string) => {
    setNotifications(prev => prev.filter(notification => notification.id !== id))
    
    // ローカルストレージからも削除
    try {
      const storedData = localStorage.getItem('notifications')
      if (storedData) {
        const parsed = JSON.parse(storedData)
        if (Array.isArray(parsed)) {
          const filteredNotifications = parsed.filter((notification: Notification) => notification.id !== id)
          localStorage.setItem('notifications', JSON.stringify(filteredNotifications))
        }
      }
    } catch (error) {
      console.error('Error removing notification from localStorage:', error)
    }
  }

  // 通知を読み込み（初回マウント時に古いデータをクリア）
  useEffect(() => {
    try {
      const storedData = localStorage.getItem('notifications');
      let validNotifications: Notification[] = [];
      if (storedData) {
        const parsed = JSON.parse(storedData);
        // 新しい型かどうか判定
        if (Array.isArray(parsed) && parsed.every(n => n.type && n.timestamp)) {
          validNotifications = parsed.map((notification: any) => ({
            ...notification,
            timestamp: new Date(notification.timestamp),
            isRead: Boolean(notification.isRead),
          }));
        } else {
          // 古いデータはクリア
          localStorage.removeItem('notifications');
        }
      }
      setNotifications(validNotifications);
    } catch (error) {
      setNotifications([]);
      localStorage.removeItem('notifications');
    }
  }, []);

  // 定期的な通知チェック
  useEffect(() => {
    const checkNotifications = () => {
      const now = new Date()
      const hour = now.getHours()
      const minute = now.getMinutes()
      
      // 設定から通知時間を取得
      const lunchTime = parseInt(localStorage.getItem('notification_lunch_time') || '11')
      
      // ベッドタイムの設定を正しいキーで取得
      const bedtimeSetting = localStorage.getItem('bedtime') || '21:00'
      const [bedtimeHour, bedtimeMinute] = bedtimeSetting.split(':').map(Number)
      const bedtimeTime = bedtimeHour
      
      // 通知が有効かどうかを確認
      const notificationsEnabled = localStorage.getItem('notifications') !== 'false'
      
      // お昼の通知（設定時間の1時間前）
      if (notificationsEnabled && hour === (lunchTime - 1) && minute === 0) {
        // 最新の言語設定で通知テキストを取得
        const title = t('notification.lunch.title')
        const message = t('notification.lunch.message')
        
        console.log('Sending lunch notification with current language:', { title, message, hour, minute })
        
        sendNotification(title, {
          body: message,
          icon: '/icon-192x192.png',
          badge: '/icon-192x192.png',
          tag: 'teate-notification'
        })
        addLocalNotification('lunch')
      }
      
      // 寝る時間の通知（設定時間の1時間前）
      if (notificationsEnabled && hour === (bedtimeTime - 1) && minute === 0) {
        // 最新の言語設定で通知テキストを取得
        const title = t('notification.bedtime.title')
        const message = t('notification.bedtime.message')
        
        console.log('Sending bedtime notification with current language:', { title, message, hour, minute })
        
        sendNotification(title, {
          body: message,
          icon: '/icon-192x192.png',
          badge: '/icon-192x192.png',
          tag: 'teate-notification'
        })
        addLocalNotification('bedtime')
      }
    }

    // 初回チェック
    checkNotifications()
    
    // 1分ごとにチェック
    const interval = setInterval(checkNotifications, 60000)
    
    return () => clearInterval(interval)
  }, [t])

  // ベッドタイム通知のスケジュール機能
  useEffect(() => {
    const scheduleBedtimeNotification = () => {
      const bedtimeSetting = localStorage.getItem('bedtime') || '21:00'
      const notificationsEnabled = localStorage.getItem('notifications') !== 'false'
      
      if (!notificationsEnabled) return
      
      const [bedtimeHour, bedtimeMinute] = bedtimeSetting.split(':').map(Number)
      const now = new Date()
      const today = new Date(now)
      today.setHours(bedtimeHour, bedtimeMinute, 0, 0)
      
      // 今日のベッドタイムが既に過ぎている場合は明日に設定
      if (today <= now) {
        today.setDate(today.getDate() + 1)
      }
      
      // ベッドタイムの1時間前の時刻を計算
      const notificationTime = new Date(today.getTime() - (60 * 60 * 1000))
      
      // 通知時刻が過去の場合は明日に設定
      if (notificationTime <= now) {
        notificationTime.setDate(notificationTime.getDate() + 1)
      }
      
      const timeUntilNotification = notificationTime.getTime() - now.getTime()
      
      // 通知をスケジュール
      if (timeUntilNotification > 0) {
        const timeoutId = setTimeout(() => {
          if ('Notification' in window && Notification.permission === 'granted') {
            // 通知送信時に最新の言語設定を取得
            const title = t('notification.bedtime.title')
            const message = t('notification.bedtime.message')
            
            console.log('Sending scheduled bedtime notification with current language:', { title, message })
            
            sendNotification(title, {
              body: message,
              icon: '/icon-192x192.png',
              badge: '/icon-192x192.png',
              tag: 'teate-notification'
            })
            addLocalNotification('bedtime')
            
            // 次の日の通知もスケジュール
            scheduleBedtimeNotification()
          }
        }, timeUntilNotification)
        
        console.log('ベッドタイム通知をスケジュール:', notificationTime.toLocaleString())
        
        // クリーンアップ関数を返す
        return () => clearTimeout(timeoutId)
      }
    }
    
    // 初回スケジュール
    const cleanup = scheduleBedtimeNotification()
    
    // 設定変更時のリスナー
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'bedtime' || e.key === 'notifications') {
        scheduleBedtimeNotification()
      }
    }
    
    window.addEventListener('storage', handleStorageChange)
    
    return () => {
      if (cleanup) cleanup()
      window.removeEventListener('storage', handleStorageChange)
    }
  }, [t])

  // 未読通知数
  const unreadCount = Array.isArray(notifications) 
    ? notifications.filter(n => !n.isRead).length 
    : 0

  return (
    <>
      {/* 通知ベルボタン */}
      <div className="relative">
        <button
          onClick={() => {
            if ('Notification' in window) {
              const currentPermission = Notification.permission;
              if (currentPermission === 'denied') {
                // モバイルでの詳細な案内
                const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
                
                if (isMobile) {
                  alert(t('notification.permission_denied_mobile'));
                } else {
                  alert(t('notification.permission_denied_desktop'));
                }
                
                // 権限状態を再確認
                setTimeout(() => {
                  setPermission(Notification.permission);
                }, 1000);
              } else if (currentPermission === 'default') {
                Notification.requestPermission().then(permission => {
                  setPermission(permission);
                  if (permission === 'granted') {
                    alert(t('notification.permission_granted'));
                  }
                });
              } else if (currentPermission === 'granted') {
                // 通知が許可されている場合は通知パネルを表示
                showNotifications ? handleClose() : handleOpen();
              }
            } else {
              showNotifications ? handleClose() : handleOpen();
            }
          }}
          className={`p-1.5 sm:p-2 rounded-full shadow-lg hover:bg-gray-50 transition-colors relative ${
            unreadCount > 0 ? 'text-white' : 'bg-primary text-white'
          }`}
          style={unreadCount > 0 ? { backgroundColor: '#ff92c9', lineHeight: 0 } : { lineHeight: 0 }}
          title={t('notification.title')}
        >
          <Bell className="w-3 h-3 sm:w-5 sm:h-5" />
        </button>

        {/* 通知パネル */}
        {showNotifications && (
          <div className="absolute right-0 top-10 sm:top-12 w-60 sm:w-80 bg-white rounded-lg shadow-xl border z-50 max-h-72 sm:max-h-96 overflow-y-auto text-xs sm:text-sm">
            <div className="p-2 sm:p-4 border-b">
              <div className="flex items-center justify-between">
                <h3 className="font-medium text-gray-900 text-xs sm:text-base">{t('notification.title')}</h3>
                <button
                  onClick={handleClose}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-3 h-3 sm:w-4 sm:h-4" />
                </button>
              </div>
            </div>
            <div className="p-2">
              {!Array.isArray(notifications) || notifications.length === 0 ? (
                <div className="text-center py-4 sm:py-8 text-gray-500">
                  <Bell className="mx-auto mb-2 opacity-50 w-4 h-4 sm:w-6 sm:h-6" />
                  <p className="text-xs sm:text-sm">{t('notification.no_notifications')}</p>
                </div>
              ) : (
                notifications.map(notification => {
                  const { title, message } = getNotificationText(notification.type, t);
                  return (
                    <div
                      key={notification.id}
                      className={`p-2 sm:p-3 rounded-lg mb-2 cursor-pointer transition-colors ${
                        notification.isRead 
                          ? 'bg-gray-50 hover:bg-gray-100' 
                          : 'bg-blue-50 hover:bg-blue-100'
                      }`}
                      onClick={() => markAsRead(notification.id)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h4 className={`font-medium text-xs sm:text-sm ${
                            notification.isRead ? 'text-gray-700' : 'text-blue-900'
                          }`}>
                            {title}
                          </h4>
                          <p className={`text-[10px] sm:text-xs mt-1 ${
                            notification.isRead ? 'text-gray-500' : 'text-blue-700'
                          }`}>
                            {message}
                          </p>
                          <p className="text-[10px] sm:text-xs text-gray-400 mt-2">
                            {notification.timestamp.toLocaleTimeString([], { 
                              hour: 'numeric', 
                              minute: '2-digit',
                              hour12: true
                            })}
                          </p>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            removeNotification(notification.id)
                          }}
                          className="text-gray-400 hover:text-gray-600 ml-2"
                        >
                          <X className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </>
  )
}
'use client'

import { useEffect, useState } from 'react'
import { useLanguage } from '../providers/LanguageProvider'
import { Bell, X } from 'lucide-react'

interface Notification {
  id: string
  title: string
  message: string
  type: 'mood' | 'training' | 'chat' | 'gratitude'
  timestamp: Date
  isRead: boolean
}

export function NotificationManager() {
  const { t, language } = useLanguage()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [showNotifications, setShowNotifications] = useState(false)
  const [permission, setPermission] = useState<NotificationPermission>('default')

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
  const sendNotification = (title: string, message: string) => {
    if (permission === 'granted' && 'Notification' in window) {
      new Notification(title, {
        body: message,
        icon: '/icon-192x192.png',
        badge: '/icon-192x192.png',
        tag: 'teate-notification'
      })
    }
  }

  // ローカル通知を追加
  const addLocalNotification = (title: string, message: string, type: Notification['type']) => {
    const newNotification: Notification = {
      id: Date.now().toString(),
      title,
      message,
      type,
      timestamp: new Date(),
      isRead: false
    }
    
    setNotifications(prev => [newNotification, ...prev])
    
    // ローカルストレージに保存
    const storedNotifications = JSON.parse(localStorage.getItem('notifications') || '[]')
    storedNotifications.unshift(newNotification)
    localStorage.setItem('notifications', JSON.stringify(storedNotifications.slice(0, 50))) // 最新50件まで
  }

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
    const storedNotifications = JSON.parse(localStorage.getItem('notifications') || '[]')
    const updatedNotifications = storedNotifications.map((notification: Notification) =>
      notification.id === id 
        ? { ...notification, isRead: true }
        : notification
    )
    localStorage.setItem('notifications', JSON.stringify(updatedNotifications))
  }

  // 通知を削除
  const removeNotification = (id: string) => {
    setNotifications(prev => prev.filter(notification => notification.id !== id))
    
    // ローカルストレージからも削除
    const storedNotifications = JSON.parse(localStorage.getItem('notifications') || '[]')
    const filteredNotifications = storedNotifications.filter((notification: Notification) => notification.id !== id)
    localStorage.setItem('notifications', JSON.stringify(filteredNotifications))
  }

  // 通知を読み込み
  useEffect(() => {
    try {
      const storedNotifications = JSON.parse(localStorage.getItem('notifications') || '[]')
      
      // 配列であることを確認し、timestampをDateオブジェクトに変換
      const validNotifications = Array.isArray(storedNotifications) 
        ? storedNotifications.map((notification: any) => ({
            ...notification,
            timestamp: new Date(notification.timestamp),
            isRead: Boolean(notification.isRead)
          }))
        : []
      
      setNotifications(validNotifications)
    } catch (error) {
      console.error('Failed to load notifications:', error)
      setNotifications([])
      // 破損したデータをクリア
      localStorage.removeItem('notifications')
    }
  }, [])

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
        const title = t('notification.lunch.title')
        const message = t('notification.lunch.message')
        sendNotification(title, message)
        addLocalNotification(title, message, 'mood')
      }
      
      // 寝る時間の通知（設定時間の1時間前）
      if (notificationsEnabled && hour === (bedtimeTime - 1) && minute === 0) {
        const title = t('notification.bedtime.title')
        const message = t('notification.bedtime.message')
        sendNotification(title, message)
        addLocalNotification(title, message, 'gratitude')
      }
    }

    // 初回チェック
    checkNotifications()
    
    // 1分ごとにチェック
    const interval = setInterval(checkNotifications, 60000)
    
    return () => clearInterval(interval)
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
                  alert(
                    '通知がブロックされています。\n\n' +
                    '【設定方法】\n' +
                    '1. ブラウザの設定を開く\n' +
                    '2. 「サイトの設定」または「プライバシーとセキュリティ」を選択\n' +
                    '3. 「通知」を選択\n' +
                    '4. このサイトの通知を「許可」に変更\n\n' +
                    '設定後、このボタンを再度タップしてください。'
                  );
                } else {
                  alert('通知がブロックされています。ブラウザの設定から通知を許可してください。');
                }
                
                // 権限状態を再確認
                setTimeout(() => {
                  setPermission(Notification.permission);
                }, 1000);
              } else if (currentPermission === 'default') {
                Notification.requestPermission().then(permission => {
                  setPermission(permission);
                  if (permission === 'granted') {
                    alert('通知が許可されました！');
                  }
                });
              } else if (currentPermission === 'granted') {
                // 通知が許可されている場合は通知パネルを表示
                setShowNotifications(!showNotifications);
              }
            } else {
              setShowNotifications(!showNotifications);
            }
          }}
          className={`p-2 rounded-full shadow-lg hover:bg-gray-50 transition-colors relative ${
            unreadCount > 0 ? 'bg-pink-500 text-white' : 'bg-primary text-white'
          }`}
          title={t('notification.title')}
        >
          <Bell size={20} />
        </button>

        {/* 通知パネル */}
        {showNotifications && (
          <div className="absolute right-0 top-12 w-80 bg-white rounded-lg shadow-xl border z-50 max-h-96 overflow-y-auto">
            <div className="p-4 border-b">
              <div className="flex items-center justify-between">
                <h3 className="font-medium text-gray-900">{t('notification.title')}</h3>
                <button
                  onClick={() => setShowNotifications(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
            
            <div className="p-2">
              {!Array.isArray(notifications) || notifications.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Bell size={24} className="mx-auto mb-2 opacity-50" />
                  <p className="text-sm">{t('notification.no_notifications')}</p>
                </div>
              ) : (
                notifications.map(notification => (
                  <div
                    key={notification.id}
                    className={`p-3 rounded-lg mb-2 cursor-pointer transition-colors ${
                      notification.isRead 
                        ? 'bg-gray-50 hover:bg-gray-100' 
                        : 'bg-blue-50 hover:bg-blue-100'
                    }`}
                    onClick={() => markAsRead(notification.id)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className={`font-medium text-sm ${
                          notification.isRead ? 'text-gray-700' : 'text-blue-900'
                        }`}>
                          {notification.title}
                        </h4>
                        <p className={`text-xs mt-1 ${
                          notification.isRead ? 'text-gray-500' : 'text-blue-700'
                        }`}>
                          {notification.message}
                        </p>
                        <p className="text-xs text-gray-400 mt-2">
                          {notification.timestamp.toLocaleTimeString([], { 
                            hour: '2-digit', 
                            minute: '2-digit' 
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
                        <X size={14} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </>
  )
} 
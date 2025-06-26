const CACHE_NAME = 'teate-v2'
const urlsToCache = [
  '/',
  '/safety',
  '/training',
  '/chat',
  '/log',
  '/settings',
  '/calm_mode',
  '/onboarding',
  '/manifest.json',
  '/icon-192x192.png',
  '/icon-512x512.png',
  '/rabbit-stay.png',
  '/calm-rabbit.png',
  '/rabbit-chat.png',
  '/rabbit-sleeping.png'
]

// インストール時にキャッシュを作成
self.addEventListener('install', (event) => {
  console.log('Service Worker installing...')
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Opened cache')
        return cache.addAll(urlsToCache)
      })
      .then(() => {
        console.log('All resources cached successfully')
        return self.skipWaiting()
      })
  )
})

// アクティベート時に古いキャッシュを削除
self.addEventListener('activate', (event) => {
  console.log('Service Worker activating...')
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('Deleting old cache:', cacheName)
            return caches.delete(cacheName)
          }
        })
      )
    }).then(() => {
      console.log('Service Worker activated')
      return self.clients.claim()
    })
  )
})

// フェッチイベントの処理
self.addEventListener('fetch', (event) => {
  // 認証関連のリクエストはキャッシュしない
  if (event.request.url.includes('/auth/') || 
      event.request.url.includes('/api/') ||
      event.request.url.includes('supabase.co')) {
    return
  }

  event.respondWith(
    caches.match(event.request)
      .then((response) => {
        // キャッシュに存在する場合はキャッシュから返す
        if (response) {
          return response
        }

        // キャッシュにない場合はネットワークから取得
        return fetch(event.request)
          .then((response) => {
            // 成功したレスポンスのみキャッシュに保存
            if (!response || response.status !== 200 || response.type !== 'basic') {
              return response
            }

            // レスポンスをクローンしてキャッシュに保存
            const responseToCache = response.clone()
            caches.open(CACHE_NAME)
              .then((cache) => {
                cache.put(event.request, responseToCache)
              })

            return response
          })
          .catch(() => {
            // ネットワークエラーの場合、オフライン用のページを返す
            if (event.request.destination === 'document') {
              return caches.match('/')
            }
          })
      })
  )
})

// Push notification handler
self.addEventListener('push', (event) => {
  let title = 'TE・A・TE';
  let body = 'Gently by your side'; // デフォルトは英語
  let actionTitle = 'Open App';
  let closeTitle = 'Close';
  
  // プッシュデータがある場合は使用
  if (event.data) {
    try {
      const data = event.data.json();
      title = data.title || title;
      body = data.body || data.message || body;
      actionTitle = data.actionTitle || actionTitle;
      closeTitle = data.closeTitle || closeTitle;
    } catch (e) {
      // JSONパースに失敗した場合はテキストとして使用
      body = event.data.text() || body;
    }
  }

  const options = {
    body: body,
    icon: '/icon-192x192.png',
    badge: '/icon-192x192.png',
    vibrate: [100, 50, 100],
    data: {
      dateOfArrival: Date.now(),
      primaryKey: 1
    },
    actions: [
      {
        action: 'explore',
        title: actionTitle,
        icon: '/icon-192x192.png'
      },
      {
        action: 'close',
        title: closeTitle
      }
    ],
    requireInteraction: true,
    tag: 'teate-notification'
  }

  event.waitUntil(
    self.registration.showNotification(title, options)
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()

  if (event.action === 'explore') {
    event.waitUntil(
      clients.openWindow('/')
    )
  }
})

// バックグラウンド同期
self.addEventListener('sync', (event) => {
  if (event.tag === 'background-sync') {
    event.waitUntil(doBackgroundSync())
  }
})

function doBackgroundSync() {
  // バックグラウンド同期の処理
  console.log('Background sync triggered')
  return Promise.resolve()
}
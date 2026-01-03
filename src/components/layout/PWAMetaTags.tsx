'use client'

import { useEffect } from 'react'

export function PWAMetaTags() {
  useEffect(() => {
    // 既存のapple-mobile-web-app-capableメタタグを削除
    const existingMeta = document.querySelector('meta[name="apple-mobile-web-app-capable"]')
    if (existingMeta) {
      existingMeta.remove()
    }

    // 新しいPWAメタタグを追加
    const metaTags = [
      { name: 'mobile-web-app-capable', content: 'yes' },
      { name: 'apple-mobile-web-app-capable', content: 'yes' },
      { name: 'apple-mobile-web-app-status-bar-style', content: 'default' },
      { name: 'apple-mobile-web-app-title', content: 'TE・A・TE' },
      { name: 'application-name', content: 'TE・A・TE' },
      { name: 'msapplication-TileColor', content: '#a6daf4' },
      { name: 'theme-color', content: '#a6daf4' }
    ]

    metaTags.forEach(tag => {
      const meta = document.createElement('meta')
      meta.name = tag.name
      meta.content = tag.content
      document.head.appendChild(meta)
    })
  }, [])

  return null
} 
'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'

export function NavigationHandler() {
  const pathname = usePathname()

  useEffect(() => {
    // ページが変更されたときにグローバルBGM停止イベントを発火
    console.log('Page changed to:', pathname, 'stopping all BGM');
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('globalStopBgm'));
    }
  }, [pathname])

  return null // このコンポーネントは何もレンダリングしない
} 
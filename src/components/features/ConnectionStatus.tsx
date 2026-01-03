'use client'

import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Wifi, WifiOff } from 'lucide-react'
import { cn } from '@/lib/utils'

export function ConnectionStatus() {
  const [isOnline, setIsOnline] = useState(true)
  const [showStatus, setShowStatus] = useState(false)

  useEffect(() => {
    // クライアントサイドでのみ実行
    if (typeof window === 'undefined') return

    // 初期値の設定
    setIsOnline(navigator.onLine)

    const handleOnline = () => {
      setIsOnline(true)
      setShowStatus(true)

      // 3秒後に非表示
      const timer = setTimeout(() => setShowStatus(false), 3000)
      return () => clearTimeout(timer)
    }

    const handleOffline = () => {
      setIsOnline(false)
      setShowStatus(true)
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  if (!showStatus) return null

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -50, x: '-50%' }}
        animate={{ opacity: 1, y: 0, x: '-50%' }}
        exit={{ opacity: 0, y: -50, x: '-50%' }}
        className={cn(
          "fixed top-6 left-1/2 z-[100] flex items-center gap-2 px-4 py-2 rounded-full shadow-lg border backdrop-blur-md transition-colors duration-300",
          isOnline
            ? "bg-emerald-50/90 border-emerald-200 text-emerald-700"
            : "bg-rose-50/90 border-rose-200 text-rose-700"
        )}
      >
        {isOnline ? (
          <>
            <Wifi className="w-4 h-4" />
            <span className="text-sm font-medium">オンラインに復帰しました</span>
          </>
        ) : (
          <>
            <WifiOff className="w-4 h-4" />
            <span className="text-sm font-medium">オフライン（ローカルモード）</span>
          </>
        )}
      </motion.div>
    </AnimatePresence>
  )
}
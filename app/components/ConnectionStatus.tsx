'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { CheckCircle, AlertCircle, Wifi, WifiOff } from 'lucide-react'
import { useSupabase } from '../providers/SupabaseProvider'

export function ConnectionStatus() {
  const { isConnected } = useSupabase()
  const [showStatus, setShowStatus] = useState(false)

  useEffect(() => {
    // 接続状態が変わった時に一時的にステータスを表示
    setShowStatus(true)
    const timer = setTimeout(() => setShowStatus(false), 3000)
    return () => clearTimeout(timer)
  }, [isConnected])

  if (!showStatus) return null

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className={`flex items-center space-x-2 text-sm ${
        isConnected ? 'text-green-600' : 'text-orange-500'
      }`}
    >
      {isConnected ? (
        <>
          <CheckCircle className="w-4 h-4" />
          <span>Supabase接続済み</span>
        </>
      ) : (
        <>
          <AlertCircle className="w-4 h-4" />
          <span>オフラインモード</span>
        </>
      )}
    </motion.div>
  )
}
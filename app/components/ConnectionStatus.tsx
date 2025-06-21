'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { CheckCircle, AlertCircle, Wifi, WifiOff } from 'lucide-react'
import { useSupabase } from '../providers/SupabaseProvider'

export function ConnectionStatus() {
  const { supabase } = useSupabase()
  const [isConnected, setIsConnected] = useState(false)
  const [isChecking, setIsChecking] = useState(true)

  useEffect(() => {
    checkConnection()
  }, [])

  const checkConnection = async () => {
    setIsChecking(true)
    try {
      const { data, error } = await supabase
        .from('mood_logs')
        .select('count')
        .limit(1)
      
      if (!error) {
        setIsConnected(true)
      } else {
        setIsConnected(false)
      }
    } catch (error) {
      setIsConnected(false)
    } finally {
      setIsChecking(false)
    }
  }

  if (isChecking) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="flex items-center space-x-2 text-sm text-text/70"
      >
        <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        <span>接続確認中...</span>
      </motion.div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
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
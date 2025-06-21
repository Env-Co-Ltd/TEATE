'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { CheckCircle, XCircle, Database, RefreshCw } from 'lucide-react'
import { useSupabase } from '../providers/SupabaseProvider'

export function SupabaseTestPanel() {
  const { supabase } = useSupabase()
  const [testResults, setTestResults] = useState<{
    connection: 'pending' | 'success' | 'error'
    tables: 'pending' | 'success' | 'error'
    insert: 'pending' | 'success' | 'error'
    message: string
  }>({
    connection: 'pending',
    tables: 'pending', 
    insert: 'pending',
    message: ''
  })
  const [isRunning, setIsRunning] = useState(false)

  const runTests = async () => {
    setIsRunning(true)
    setTestResults({
      connection: 'pending',
      tables: 'pending',
      insert: 'pending',
      message: 'テスト開始...'
    })

    // Test 1: Basic connection
    try {
      const { data, error } = await supabase.from('mood_logs').select('count').limit(1)
      if (error) throw error
      
      setTestResults(prev => ({
        ...prev,
        connection: 'success',
        message: '基本接続: 成功'
      }))
    } catch (error) {
      setTestResults(prev => ({
        ...prev,
        connection: 'error',
        message: `接続エラー: ${error.message}`
      }))
      setIsRunning(false)
      return
    }

    // Test 2: Check tables
    try {
      const tables = ['mood_logs', 'gratitude_logs', 'breathing_sessions', 'user_settings']
      for (const table of tables) {
        const { error } = await supabase.from(table).select('count').limit(1)
        if (error) throw new Error(`Table ${table} not accessible: ${error.message}`)
      }
      
      setTestResults(prev => ({
        ...prev,
        tables: 'success',
        message: 'テーブル確認: 成功'
      }))
    } catch (error) {
      setTestResults(prev => ({
        ...prev,
        tables: 'error',
        message: `テーブルエラー: ${error.message}`
      }))
      setIsRunning(false)
      return
    }

    // Test 3: Insert test data
    try {
      const testUserId = `test_${Date.now()}`
      const { error } = await supabase
        .from('mood_logs')
        .insert({
          user_id: testUserId,
          score: 5,
          date: new Date().toISOString().split('T')[0]
        })
      
      if (error) throw error

      // Clean up test data
      await supabase
        .from('mood_logs')
        .delete()
        .eq('user_id', testUserId)
      
      setTestResults(prev => ({
        ...prev,
        insert: 'success',
        message: '全テスト完了: Supabase接続成功！'
      }))
    } catch (error) {
      setTestResults(prev => ({
        ...prev,
        insert: 'error',
        message: `データ挿入エラー: ${error.message}`
      }))
    }

    setIsRunning(false)
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="w-5 h-5 text-green-500" />
      case 'error':
        return <XCircle className="w-5 h-5 text-red-500" />
      default:
        return <div className="w-5 h-5 border-2 border-gray-300 border-t-primary rounded-full animate-spin" />
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-effect rounded-2xl p-6 mb-6"
    >
      <div className="flex items-center space-x-3 mb-4">
        <Database className="w-6 h-6 text-primary" />
        <h3 className="text-lg font-medium text-text">Supabase接続テスト</h3>
      </div>

      <div className="space-y-3 mb-4">
        <div className="flex items-center justify-between">
          <span className="text-sm text-text">基本接続</span>
          {getStatusIcon(testResults.connection)}
        </div>
        
        <div className="flex items-center justify-between">
          <span className="text-sm text-text">テーブル確認</span>
          {getStatusIcon(testResults.tables)}
        </div>
        
        <div className="flex items-center justify-between">
          <span className="text-sm text-text">データ操作</span>
          {getStatusIcon(testResults.insert)}
        </div>
      </div>

      <div className="mb-4">
        <p className="text-sm text-text/70">{testResults.message}</p>
      </div>

      <button
        onClick={runTests}
        disabled={isRunning}
        className="w-full flex items-center justify-center space-x-2 bg-primary text-white py-3 rounded-lg hover:bg-primary/80 disabled:opacity-50 transition-colors"
      >
        <RefreshCw className={`w-5 h-5 ${isRunning ? 'animate-spin' : ''}`} />
        <span>{isRunning ? 'テスト実行中...' : 'Supabase接続テスト'}</span>
      </button>

      {testResults.connection === 'success' && testResults.tables === 'success' && testResults.insert === 'success' && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg"
        >
          <div className="flex items-center space-x-2">
            <CheckCircle className="w-5 h-5 text-green-500" />
            <span className="text-green-700 font-medium">Supabase接続完了！</span>
          </div>
          <p className="text-green-600 text-sm mt-1">
            すべての機能が正常に動作します。データはSupabaseに保存されます。
          </p>
        </motion.div>
      )}

      {testResults.connection === 'error' && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mt-4 p-4 bg-orange-50 border border-orange-200 rounded-lg"
        >
          <div className="flex items-center space-x-2">
            <XCircle className="w-5 h-5 text-orange-500" />
            <span className="text-orange-700 font-medium">オフラインモード</span>
          </div>
          <p className="text-orange-600 text-sm mt-1">
            Supabaseに接続できませんが、すべての機能はローカルストレージで動作します。
          </p>
        </motion.div>
      )}
    </motion.div>
  )
}
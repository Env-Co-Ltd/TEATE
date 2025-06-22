'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { CheckCircle, XCircle, Database, RefreshCw, AlertTriangle, Info } from 'lucide-react'
import { useSupabase } from '../providers/SupabaseProvider'

export function SupabaseTestPanel() {
  const { supabase, isConnected } = useSupabase()
  const [testResults, setTestResults] = useState<{
    connection: 'pending' | 'success' | 'error'
    tables: 'pending' | 'success' | 'error'
    insert: 'pending' | 'success' | 'error'
    message: string
    details: string[]
  }>({
    connection: 'pending',
    tables: 'pending', 
    insert: 'pending',
    message: '',
    details: []
  })
  const [isRunning, setIsRunning] = useState(false)

  const runTests = async () => {
    setIsRunning(true)
    setTestResults({
      connection: 'pending',
      tables: 'pending',
      insert: 'pending',
      message: 'テスト開始...',
      details: []
    })

    const details: string[] = []

    // Test 1: 環境変数チェック
    details.push(`URL: ${process.env.NEXT_PUBLIC_SUPABASE_URL}`)
    details.push(`Key length: ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.length || 0}`)

    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      setTestResults(prev => ({
        ...prev,
        connection: 'error',
        message: '環境変数が設定されていません',
        details: [...details, 'NEXT_PUBLIC_SUPABASE_URL または NEXT_PUBLIC_SUPABASE_ANON_KEY が未設定']
      }))
      setIsRunning(false)
      return
    }

    // Test 2: 基本接続テスト
    try {
      console.log('Testing basic connection...')
      
      // より詳細な接続テスト
      const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/`, {
        method: 'GET',
        headers: {
          'apikey': process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
          'Authorization': `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`
        }
      })

      details.push(`HTTP Status: ${response.status}`)
      details.push(`Response OK: ${response.ok}`)

      if (!response.ok) {
        const errorText = await response.text()
        details.push(`Error: ${errorText}`)
        
        setTestResults(prev => ({
          ...prev,
          connection: 'error',
          message: `HTTP ${response.status}: ${response.statusText}`,
          details
        }))
        setIsRunning(false)
        return
      }

      setTestResults(prev => ({
        ...prev,
        connection: 'success',
        message: '基本接続: 成功',
        details
      }))
    } catch (error: any) {
      details.push(`Connection Error: ${error.message}`)
      
      setTestResults(prev => ({
        ...prev,
        connection: 'error',
        message: `接続エラー: ${error.message}`,
        details
      }))
      setIsRunning(false)
      return
    }

    // Test 3: テーブルアクセステスト
    try {
      const tables = ['mood_logs', 'gratitude_logs', 'breathing_sessions', 'user_settings']
      for (const table of tables) {
        const { error } = await supabase.from(table).select('count').limit(1)
        if (error) {
          details.push(`Table ${table}: ${error.message}`)
          throw new Error(`Table ${table} not accessible: ${error.message}`)
        } else {
          details.push(`Table ${table}: OK`)
        }
      }
      
      setTestResults(prev => ({
        ...prev,
        tables: 'success',
        message: 'テーブル確認: 成功',
        details
      }))
    } catch (error: any) {
      setTestResults(prev => ({
        ...prev,
        tables: 'error',
        message: `テーブルエラー: ${error.message}`,
        details
      }))
      setIsRunning(false)
      return
    }

    // Test 4: データ挿入テスト
    try {
      const testUserId = `test_${Date.now()}`
      const { error } = await supabase
        .from('mood_logs')
        .insert({
          user_id: testUserId,
          score: 5,
          date: new Date().toISOString().split('T')[0]
        })
      
      if (error) {
        details.push(`Insert Error: ${error.message}`)
        throw error
      }

      // テストデータをクリーンアップ
      await supabase
        .from('mood_logs')
        .delete()
        .eq('user_id', testUserId)
      
      details.push('Insert/Delete: OK')
      
      setTestResults(prev => ({
        ...prev,
        insert: 'success',
        message: '全テスト完了: Supabase接続成功！',
        details
      }))
    } catch (error: any) {
      details.push(`Insert Error: ${error.message}`)
      
      setTestResults(prev => ({
        ...prev,
        insert: 'error',
        message: `データ挿入エラー: ${error.message}`,
        details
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
        <h3 className="text-lg font-medium text-text">Supabase接続診断</h3>
      </div>

      {/* 現在の接続状態 */}
      <div className="mb-4 p-3 rounded-lg bg-gray-50">
        <div className="flex items-center space-x-2">
          {isConnected ? (
            <CheckCircle className="w-5 h-5 text-green-500" />
          ) : (
            <XCircle className="w-5 h-5 text-red-500" />
          )}
          <span className="font-medium">
            現在の状態: {isConnected ? '接続済み' : 'オフライン'}
          </span>
        </div>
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
        <p className="text-sm text-text/70 mb-2">{testResults.message}</p>
        
        {/* 詳細情報 */}
        {testResults.details.length > 0 && (
          <details className="text-xs text-text/60">
            <summary className="cursor-pointer hover:text-text/80">詳細情報</summary>
            <div className="mt-2 p-2 bg-gray-50 rounded text-xs font-mono">
              {testResults.details.map((detail, index) => (
                <div key={index}>{detail}</div>
              ))}
            </div>
          </details>
        )}
      </div>

      <button
        onClick={runTests}
        disabled={isRunning}
        className="w-full flex items-center justify-center space-x-2 bg-primary text-white py-3 rounded-lg hover:bg-primary/80 disabled:opacity-50 transition-colors"
      >
        <RefreshCw className={`w-5 h-5 ${isRunning ? 'animate-spin' : ''}`} />
        <span>{isRunning ? '診断実行中...' : 'Supabase接続診断'}</span>
      </button>

      {/* 結果に応じたメッセージ */}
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
          className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg"
        >
          <div className="flex items-center space-x-2">
            <AlertTriangle className="w-5 h-5 text-red-500" />
            <span className="text-red-700 font-medium">接続に問題があります</span>
          </div>
          <p className="text-red-600 text-sm mt-1">
            Supabaseプロジェクトの設定を確認してください。アプリはオフラインモードで動作します。
          </p>
          
          {/* トラブルシューティング */}
          <div className="mt-3 p-3 bg-white rounded border">
            <h4 className="text-sm font-medium text-red-800 mb-2">トラブルシューティング:</h4>
            <ul className="text-xs text-red-700 space-y-1">
              <li>• Supabaseプロジェクトが一時停止されていないか確認</li>
              <li>• APIキーが正しく設定されているか確認</li>
              <li>• ネットワーク接続を確認</li>
              <li>• ブラウザのコンソールでエラーメッセージを確認</li>
            </ul>
          </div>
        </motion.div>
      )}
    </motion.div>
  )
}
'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { CheckCircle, XCircle, Database, RefreshCw, AlertTriangle, Wifi, WifiOff, Search, User } from 'lucide-react'
import { useSupabase } from '../providers/SupabaseProvider'
import { useLanguage } from '../providers/LanguageProvider'
import { userDataManager } from '../../lib/userDataManager'

export function SupabaseTestPanel() {
  const { supabase, isConnected, user } = useSupabase()
  const [testResults, setTestResults] = useState<{
    connection: 'pending' | 'success' | 'error'
    tables: 'pending' | 'success' | 'error'
    insert: 'pending' | 'success' | 'error'
    dataFetch: 'pending' | 'success' | 'error'
    message: string
    details: string[]
  }>({
    connection: 'pending',
    tables: 'pending', 
    insert: 'pending',
    dataFetch: 'pending',
    message: '',
    details: []
  })
  const [isRunning, setIsRunning] = useState(false)
  const [dataDebugInfo, setDataDebugInfo] = useState<any>(null)

  const runTests = async () => {
    setIsRunning(true)
    setTestResults({
      connection: 'pending',
      tables: 'pending',
      insert: 'pending',
      dataFetch: 'pending',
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
      const { data, error } = await supabase.from('mood_logs').select('count').limit(1)
      
      if (error) {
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
      const tables = ['mood_logs', 'gratitude_logs', 'breathing_sessions', 'user_profiles']
      const tableResults: any = {}
      
      for (const table of tables) {
        const { data, error, count } = await supabase.from(table).select('*', { count: 'exact', head: true })
        if (error) {
          details.push(`Table ${table}: ERROR - ${error.message}`)
          tableResults[table] = { error: error.message, count: 0 }
        } else {
          details.push(`Table ${table}: OK (${count} records)`)
          tableResults[table] = { count: count || 0 }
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
        message: 'データ挿入テスト: 成功',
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

    // Test 5: 実際のユーザーデータ取得テスト
    try {
      const userId = userDataManager.getUserId(user)
      details.push(`Testing data fetch for user: ${userId}`)
      
      if (user?.id) {
        // 認証ユーザーの場合、Supabaseからデータを取得
        const { data: moodData, error: moodError } = await supabase
          .from('mood_logs')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(10)
        
        const { data: gratitudeData, error: gratitudeError } = await supabase
          .from('gratitude_logs')
          .select('*')
          .eq('user_id', user.id)
          .limit(5)
          
        const { data: breathingData, error: breathingError } = await supabase
          .from('breathing_sessions')
          .select('*')
          .eq('user_id', user.id)
          .limit(5)

        const debugInfo = {
          userId: user.id,
          moodData: moodData?.length || 0,
          moodError: moodError?.message,
          gratitudeData: gratitudeData?.length || 0,
          gratitudeError: gratitudeError?.message,
          breathingData: breathingData?.length || 0,
          breathingError: breathingError?.message,
          sampleMoodRecord: moodData?.[0],
          allMoodRecords: moodData
        }
        
        setDataDebugInfo(debugInfo)
        
        details.push(`Mood records found: ${moodData?.length || 0}`)
        details.push(`Gratitude records found: ${gratitudeData?.length || 0}`)
        details.push(`Breathing records found: ${breathingData?.length || 0}`)
        
        if (moodError) details.push(`Mood fetch error: ${moodError.message}`)
        if (gratitudeError) details.push(`Gratitude fetch error: ${gratitudeError.message}`)
        if (breathingError) details.push(`Breathing fetch error: ${breathingError.message}`)
        
        setTestResults(prev => ({
          ...prev,
          dataFetch: 'success',
          message: '全テスト完了: データ取得テスト成功！',
          details
        }))
      } else {
        details.push('No authenticated user - testing local storage only')
        
        // ローカルストレージのデータチェック
        userDataManager.debugAllMoodData()
        
        setTestResults(prev => ({
          ...prev,
          dataFetch: 'success',
          message: 'ローカルストレージテスト完了',
          details
        }))
      }
    } catch (error: any) {
      details.push(`Data Fetch Error: ${error.message}`)
      
      setTestResults(prev => ({
        ...prev,
        dataFetch: 'error',
        message: `データ取得エラー: ${error.message}`,
        details
      }))
    }

    setIsRunning(false)
  }

  // デバッグ用の詳細データ表示
  const runDebugAnalysis = () => {
    console.log('=== 🔍 Supabase Debug Analysis ===')
    
    // 環境変数確認
    console.log('Environment Variables:')
    console.log('- SUPABASE_URL:', process.env.NEXT_PUBLIC_SUPABASE_URL)
    console.log('- ANON_KEY length:', process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.length)
    
    // ユーザー情報確認
    console.log('User Info:')
    console.log('- Auth User:', user)
    console.log('- User ID:', user?.id)
    console.log('- Is Connected:', isConnected)
    
    // ローカルストレージデータ確認
    console.log('Local Storage Analysis:')
    userDataManager.debugAllMoodData()
    
    alert('デバッグ情報をコンソールに出力しました。開発者ツールのコンソールタブを確認してください。')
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
        {user && (
          <div className="flex items-center space-x-2 mt-2">
            <User className="w-4 h-4 text-blue-500" />
            <span className="text-sm text-gray-600">
              ユーザーID: {user.id}
            </span>
          </div>
        )}
      </div>

      {/* テスト結果 */}
      <div className="space-y-3 mb-4">
        <div className="flex items-center space-x-3">
          {getStatusIcon(testResults.connection)}
          <span>基本接続テスト</span>
        </div>
        <div className="flex items-center space-x-3">
          {getStatusIcon(testResults.tables)}
          <span>テーブルアクセステスト</span>
        </div>
        <div className="flex items-center space-x-3">
          {getStatusIcon(testResults.insert)}
          <span>データ挿入テスト</span>
        </div>
        <div className="flex items-center space-x-3">
          {getStatusIcon(testResults.dataFetch)}
          <span>実データ取得テスト</span>
        </div>
      </div>

      {/* テスト実行ボタン */}
      <div className="flex space-x-3 mb-4">
        <button
          onClick={runTests}
          disabled={isRunning}
          className="px-4 py-2 bg-primary text-white rounded-lg flex items-center space-x-2 disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${isRunning ? 'animate-spin' : ''}`} />
          <span>{isRunning ? 'テスト中...' : 'テスト実行'}</span>
        </button>
        
        <button
          onClick={runDebugAnalysis}
          className="px-4 py-2 bg-blue-500 text-white rounded-lg flex items-center space-x-2"
        >
          <Search className="w-4 h-4" />
          <span>詳細デバッグ</span>
        </button>
      </div>

      {/* メッセージ */}
      {testResults.message && (
        <div className="mb-4 p-3 rounded-lg bg-blue-50">
          <p className="font-medium text-blue-800">{testResults.message}</p>
        </div>
      )}

      {/* 詳細情報 */}
      {testResults.details.length > 0 && (
        <div className="mb-4">
          <h4 className="font-medium mb-2">詳細情報:</h4>
          <div className="bg-gray-100 rounded-lg p-3 max-h-60 overflow-y-auto">
            {testResults.details.map((detail, index) => (
              <div key={index} className="text-sm text-gray-700 mb-1">
                {detail}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* データデバッグ情報 */}
      {dataDebugInfo && (
        <div className="mb-4">
          <h4 className="font-medium mb-2">データデバッグ情報:</h4>
          <div className="bg-gray-100 rounded-lg p-3 max-h-40 overflow-y-auto">
            <pre className="text-xs">{JSON.stringify(dataDebugInfo, null, 2)}</pre>
          </div>
        </div>
      )}

      {/* 警告メッセージ */}
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
        <div className="flex items-start space-x-2">
          <AlertTriangle className="w-5 h-5 text-yellow-500 mt-0.5" />
          <div className="text-sm text-yellow-800">
            <p className="font-medium mb-1">本番環境でのデバッグについて:</p>
            <p>本番環境でデータが表示されない場合は、「詳細デバッグ」ボタンを押してコンソールでローカルストレージとSupabaseの状況を確認してください。</p>
          </div>
        </div>
      </div>
    </motion.div>
  )
}
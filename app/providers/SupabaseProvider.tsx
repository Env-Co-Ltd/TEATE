'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import { createBrowserClient } from '@supabase/ssr'
import type { User } from '@supabase/supabase-js'
import type { Database } from '../../lib/supabase'

interface SupabaseContextType {
  supabase: ReturnType<typeof createBrowserClient<Database>>
  user: User | null
  loading: boolean
  isConnected: boolean
}

const SupabaseContext = createContext<SupabaseContextType>({
  supabase: null as any,
  user: null,
  loading: true,
  isConnected: false
})

export const useSupabase = () => {
  const context = useContext(SupabaseContext)
  if (!context) {
    throw new Error('useSupabase must be used within SupabaseProvider')
  }
  return context
}

export function SupabaseProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [isConnected, setIsConnected] = useState(false)
  
  // Supabaseクライアントの初期化
  const supabase = createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  // Supabase接続テスト（より詳細なエラーハンドリング）
  const testConnection = async () => {
    try {
      console.log('Testing Supabase connection...')
      console.log('URL:', process.env.NEXT_PUBLIC_SUPABASE_URL)
      console.log('Key length:', process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.length)

      // 環境変数チェック
      if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
        console.warn('Supabase environment variables not set')
        setIsConnected(false)
        return false
      }

      // より軽量な接続テスト - プロジェクト情報を取得
      let data, error
      
      try {
        const result = await supabase.rpc('get_project_info')
        data = result.data
        error = result.error
      } catch (rpcError) {
        // RPCが失敗した場合は、より基本的なテストを実行
        const fallbackResult = await supabase.from('mood_logs').select('count').limit(0)
        data = fallbackResult.data
        error = fallbackResult.error
      }
      
      if (!error) {
        console.log('Supabase connection successful')
        setIsConnected(true)
        return true
      } else {
        console.warn('Supabase connection failed:', error)
        
        // 特定のエラーに対する詳細な処理
        if (error.message.includes('JWT')) {
          console.error('JWT Token error - API key may be invalid')
        } else if (error.message.includes('network')) {
          console.error('Network error - check internet connection')
        } else if (error.message.includes('CORS')) {
          console.error('CORS error - check domain configuration')
        }
        
        setIsConnected(false)
        return false
      }
    } catch (error: any) {
      console.error('Supabase connection test failed:', error)
      
      // ネットワークエラーの詳細分析
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        console.error('Network fetch error - Supabase may be unreachable')
      } else if (error.message.includes('CORS')) {
        console.error('CORS policy error - domain not allowed')
      }
      
      setIsConnected(false)
      return false
    }
  }

  useEffect(() => {
    const initializeAuth = async () => {
      try {
        // 接続テストを実行
        const connected = await testConnection()

        if (connected) {
          // 接続が成功した場合のみ認証を試行
          try {
            const { data: { user }, error } = await supabase.auth.getUser()
            if (error && !error.message.includes('Auth session missing')) {
              console.error('Auth error:', error)
            }
            setUser(user)
          } catch (authError) {
            console.warn('Auth initialization failed:', authError)
            setUser(null)
          }
        } else {
          console.log('Running in offline mode')
          setUser(null)
        }
      } catch (error) {
        console.error('Auth initialization error:', error)
        setUser(null)
      } finally {
        setLoading(false)
      }
    }

    initializeAuth()
  }, [])

  useEffect(() => {
    // 接続が成功した場合のみ認証状態の監視を設定
    if (!isConnected) return

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('Auth state changed:', event, session?.user?.email)
        
        if (event === 'SIGNED_IN' && session?.user) {
          setUser(session.user)
          
          // ユーザー設定の初期化（認証済みユーザーのみ）
          try {
            const { error } = await supabase
              .from('user_settings')
              .upsert({
                user_id: session.user.id,
                settings: {
                  language: 'ja',
                  notifications: true,
                  bedtime: '22:00'
                }
              }, {
                onConflict: 'user_id'
              })
            
            if (error) {
              console.error('Error initializing user settings:', error)
            }
          } catch (error) {
            console.error('Error initializing user settings:', error)
          }
        } else if (event === 'SIGNED_OUT') {
          setUser(null)
        } else {
          setUser(session?.user ?? null)
        }
        
        setLoading(false)
      }
    )

    return () => subscription.unsubscribe()
  }, [isConnected, supabase])

  return (
    <SupabaseContext.Provider value={{ supabase, user, loading, isConnected }}>
      {children}
    </SupabaseContext.Provider>
  )
}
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
  
  // Supabaseクライアントの初期化（環境変数チェック付き）
  const supabase = createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co',
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-key'
  )

  // Supabase接続テスト
  const testConnection = async () => {
    try {
      // 環境変数が設定されていない場合はスキップ
      if (!process.env.NEXT_PUBLIC_SUPABASE_URL || 
          !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
          process.env.NEXT_PUBLIC_SUPABASE_URL === 'https://placeholder.supabase.co') {
        console.log('Supabase not configured, running in offline mode')
        setIsConnected(false)
        setLoading(false)
        return
      }

      // 簡単な接続テスト
      const { data, error } = await supabase
        .from('mood_logs')
        .select('count')
        .limit(1)
      
      if (!error) {
        setIsConnected(true)
        console.log('Supabase connection successful')
      } else {
        console.warn('Supabase connection failed:', error.message)
        setIsConnected(false)
      }
    } catch (error) {
      console.warn('Supabase connection test failed:', error)
      setIsConnected(false)
    }
  }

  useEffect(() => {
    const initializeAuth = async () => {
      try {
        // 接続テストを実行
        await testConnection()

        // 接続が成功した場合のみ認証を試行
        if (isConnected) {
          const { data: { user }, error } = await supabase.auth.getUser()
          if (error && !error.message.includes('Auth session missing')) {
            console.error('Auth error:', error)
          }
          setUser(user)
        }
      } catch (error) {
        console.error('Auth initialization error:', error)
        setUser(null)
      } finally {
        setLoading(false)
      }
    }

    initializeAuth()

    // 接続が成功した場合のみ認証状態の監視を設定
    let subscription: any = null
    
    if (isConnected) {
      const { data } = supabase.auth.onAuthStateChange(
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
      subscription = data.subscription
    }

    return () => {
      if (subscription) {
        subscription.unsubscribe()
      }
    }
  }, [isConnected])

  return (
    <SupabaseContext.Provider value={{ supabase, user, loading, isConnected }}>
      {children}
    </SupabaseContext.Provider>
  )
}
'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import { createSupabaseClient } from '../../lib/supabase'
import type { User } from '@supabase/supabase-js'
import type { Database } from '../../lib/supabase'

interface SupabaseContextType {
  supabase: ReturnType<typeof createSupabaseClient>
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
  
  // 環境変数の存在確認
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  // Supabaseクライアントの初期化（lib/supabase.tsの関数を使用）
  const supabase = createSupabaseClient()

  // Supabase接続テスト（より詳細なエラーハンドリング）
  const testConnection = async () => {
    try {
      console.log('Testing Supabase connection...')
      console.log('URL:', supabaseUrl)
      console.log('Key length:', supabaseKey?.length)

      // 環境変数チェック
      if (!supabaseUrl || !supabaseKey) {
        console.warn('Supabase environment variables not set')
        setIsConnected(false)
        return false
      }

      // 軽量な接続テスト - mood_logsテーブルから0件取得
      const { data, error } = await supabase
        .from('mood_logs')
        .select('count')
        .limit(0)
      
      if (!error) {
        console.log('Supabase connection successful')
        setIsConnected(true)
        return true
      } else {
        console.warn('Supabase connection failed:', error)
        setIsConnected(false)
        return false
      }
    } catch (error: any) {
      console.error('Supabase connection test failed:', error)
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
            console.log('Initial user state:', user)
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

  const syncLocalData = async (userId: string) => {
    console.log('Starting data sync for user:', userId);

    // 1. Mood Logs
    try {
      const moodKeys = Object.keys(localStorage).filter(key => key.startsWith('mood_') && !key.startsWith('mood_time_') && !key.startsWith('mood_source_'));
      if (moodKeys.length > 0) {
        console.log(`Syncing ${moodKeys.length} mood logs...`);
        const moodLogsToSync = moodKeys.map(key => {
          const date = key.replace('mood_', '');
          const score = localStorage.getItem(key);
          const time = localStorage.getItem(`mood_time_${date}`);
          const source = localStorage.getItem(`mood_source_${date}`);
          
          if (score) {
            return {
              user_id: userId,
              date: date,
              score: parseInt(score),
              created_at: time || new Date(date).toISOString(),
              source: source || 'home',
              is_synced: true,
            };
          }
          return null;
        }).filter(Boolean);

        if (moodLogsToSync.length > 0) {
          const { error } = await supabase.from('mood_logs').upsert(moodLogsToSync, { onConflict: 'user_id,date' });
          if (error) {
            console.error('Error syncing mood logs:', error);
          } else {
            console.log('Mood logs synced successfully.');
            // 同期成功したキーを削除
            moodKeys.forEach(key => {
              const date = key.replace('mood_', '');
              localStorage.removeItem(key);
              localStorage.removeItem(`mood_time_${date}`);
              localStorage.removeItem(`mood_source_${date}`);
            });
          }
        }
      }
    } catch (error) {
      console.error('Error during mood logs sync:', error);
    }

    // 2. Gratitude Logs (and other training data)
    try {
      const gratitudeKeys = Object.keys(localStorage).filter(key => key.startsWith('gratitude_'));
      if (gratitudeKeys.length > 0) {
        console.log(`Syncing ${gratitudeKeys.length} gratitude logs...`);
        const gratitudeLogsToSync = gratitudeKeys.map(key => {
          const date = key.replace('gratitude_', '');
          const text = localStorage.getItem(key);
          const reflection = localStorage.getItem(`reflection_${date}`);
          
          if (text) {
            return {
              user_id: userId,
              date: date,
              text: text,
              reflection_answers: reflection ? JSON.parse(reflection) : {},
            };
          }
          return null;
        }).filter(Boolean);

        if (gratitudeLogsToSync.length > 0) {
          const { error } = await supabase.from('gratitude_logs').upsert(gratitudeLogsToSync, { onConflict: 'user_id,date' });
          if (error) {
            console.error('Error syncing gratitude logs:', error);
          } else {
            console.log('Gratitude logs synced successfully.');
            gratitudeKeys.forEach(key => {
                const date = key.replace('gratitude_', '');
                localStorage.removeItem(key);
                localStorage.removeItem(`reflection_${date}`);
            });
          }
        }
      }
    } catch(error) {
      console.error('Error during gratitude logs sync:', error);
    }
    
    // 3. Panic Attack Logs
    try {
        const localPanicLogs = JSON.parse(localStorage.getItem('panic_attack_logs') || '[]');
        const unsyncedPanicLogs = localPanicLogs.filter((log: any) => log.is_local);

        if (unsyncedPanicLogs.length > 0) {
            console.log(`Syncing ${unsyncedPanicLogs.length} panic logs...`);
            const logsToInsert = unsyncedPanicLogs.map((log: any) => ({
                user_id: userId,
                had_attack: log.had_attack,
                attack_strength: log.attack_strength,
                took_medication: log.took_medication,
                recovery_time: log.recovery_time,
                created_at: log.created_at,
            }));

            const { error } = await supabase.from('panic_attack_logs').insert(logsToInsert);

            if (error) {
                console.error('Error syncing panic logs:', error);
            } else {
                console.log('Panic logs synced successfully.');
                const syncedIds = new Set(unsyncedPanicLogs.map((l:any) => l.id));
                const updatedLogs = localPanicLogs.filter((l:any) => !syncedIds.has(l.id));
                localStorage.setItem('panic_attack_logs', JSON.stringify(updatedLogs));
            }
        }
    } catch (error) {
        console.error('Error during panic logs sync:', error);
    }

    console.log('Data sync finished.');
  };

  useEffect(() => {
    // 接続が成功した場合のみ認証状態の監視を設定
    if (!isConnected || !supabaseUrl || !supabaseKey) return

    if (user) {
        syncLocalData(user.id);
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('Auth state changed:', event, session?.user?.email)
        console.log('Session details:', {
          event,
          hasSession: !!session,
          hasUser: !!session?.user,
          userEmail: session?.user?.email,
          userId: session?.user?.id
        })
        
        if (event === 'INITIAL_SESSION') {
          // 初期セッションの処理
          if (session?.user) {
            console.log('Initial session found:', session.user.email)
            setUser(session.user)
            syncLocalData(session.user.id);
          } else {
            console.log('No initial session found')
            setUser(null)
          }
        } else if (event === 'SIGNED_IN' && session?.user) {
          console.log('User signed in:', session.user.email)
          setUser(session.user)
          syncLocalData(session.user.id);
          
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
          console.log('User signed out')
          setUser(null)
        } else if (event === 'TOKEN_REFRESHED') {
          console.log('Token refreshed')
          if (session?.user) {
            setUser(session.user)
          }
        }
      }
    )

    return () => subscription.unsubscribe()
  }, [isConnected, supabaseUrl, supabaseKey, user])

  return (
    <SupabaseContext.Provider value={{ supabase, user, loading, isConnected }}>
      {children}
    </SupabaseContext.Provider>
  )
}
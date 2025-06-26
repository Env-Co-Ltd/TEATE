'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { User, SupabaseClient } from '@supabase/supabase-js'

type AuthState = {
  isAuthenticated: boolean
  authMethod: 'supabase' | 'guest' | null
  isOnboardingCompleted: boolean
  shouldRedirect: boolean
  redirectTo: string | null
}

type SupabaseContextType = {
  supabase: SupabaseClient
  user: User | null
  loading: boolean
  isConnected: boolean
  authState: AuthState
  checkAuthState: () => void
  syncLocalData: (userId: string) => Promise<void>
};

const SupabaseContext = createContext<SupabaseContextType | undefined>(undefined)

export const useSupabase = () => {
  const context = useContext(SupabaseContext)
  if (context === undefined) {
    throw new Error('useSupabase must be used within a SupabaseProvider')
  }
  return context
}

export function SupabaseProvider({ children }: { children?: React.ReactNode }) {
  const [supabase] = useState(() => createClient())
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [isConnected, setIsConnected] = useState(false)
  const [authState, setAuthState] = useState<AuthState>({
    isAuthenticated: false,
    authMethod: null,
    isOnboardingCompleted: false,
    shouldRedirect: false,
    redirectTo: null
  })
  
  const checkAuthState = () => {
    const authMethod = localStorage.getItem('auth_method')
    let isOnboardingCompleted = !!localStorage.getItem('onboarding_completed')
    
    // 現在のURLを確認
    const currentUrl = typeof window !== 'undefined' ? window.location.href : ''
    const isReturningUserLogin = currentUrl.includes('/login') && currentUrl.includes('from=onboarding&returning=true')
    
    // Supabaseユーザーの場合、オンボーディングを完了済みとして扱う
    if (user && !isOnboardingCompleted) {
      localStorage.setItem('onboarding_completed', 'true')
      isOnboardingCompleted = true
    }
    
    let isAuthenticated = false
    let shouldRedirect = false
    let redirectTo: string | null = null
    
    // 返却ユーザーのログインページの場合は、オンボーディング完了チェックをスキップ
    if (isReturningUserLogin) {
      console.log('Returning user login detected, staying on login page')
      // ログイン画面に留まらせる（リダイレクトしない）
      isAuthenticated = false
      shouldRedirect = false
      redirectTo = null
    }
    // オンボーディング未完了の場合は、認証方法に関係なくオンボーディングにリダイレクト
    else if (!isOnboardingCompleted) {
      console.log('Onboarding not completed, redirecting to onboarding')
      shouldRedirect = true
      redirectTo = '/onboarding'
      // オンボーディング中は認証済みとして扱う（リダイレクトループを防ぐため）
      isAuthenticated = true
    }
    // オンボーディング完了後の認証チェック
    else {
      // Supabase認証の場合
      if (user) {
        isAuthenticated = true
      }
      // ゲスト認証の場合
      else if (authMethod === 'guest') {
        isAuthenticated = true
      }
      // 未認証の場合
      else {
        isAuthenticated = false
        shouldRedirect = true
        redirectTo = '/login'
      }
    }
    
    setAuthState({
      isAuthenticated,
      authMethod: user ? 'supabase' : (authMethod as 'supabase' | 'guest' | null),
      isOnboardingCompleted,
      shouldRedirect,
      redirectTo
    })
    
    // ローディング状態を更新
    if (loading) {
      setLoading(false)
    }
  }
  
  useEffect(() => {
  const testConnection = async () => {
    try {
        const { error } = await supabase.from('mood_logs').select('count').limit(0)
        setIsConnected(!error)
      } catch {
        setIsConnected(false)
      }
    }
    testConnection()
  }, [supabase])

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      setUser(session?.user ?? null)
      setLoading(false)
      
      // 返却ユーザーのログイン時のみローカルデータを自動同期
      if (event === 'SIGNED_IN' && session?.user) {
        // URLを確認して返却ユーザーからのログインかチェック
        const currentUrl = typeof window !== 'undefined' ? window.location.href : ''
        const isReturningUserLogin = currentUrl.includes('from=onboarding&returning=true')
        
        if (isReturningUserLogin) {
          const hasLocalData = Object.keys(localStorage).some(key => 
            key.startsWith('mood_') || 
            key.startsWith('gratitude_') || 
            key === 'panic_attack_logs'
          )
          
          if (hasLocalData) {
            // より安全なデータ同期：以前のユーザーIDと一致するかチェック
            const previousUserId = localStorage.getItem('previous_supabase_user_id')
            
            if (previousUserId === session.user.id) {
              console.log('Auto-syncing local data for returning user (user ID verified)')
              try {
                await syncLocalData(session.user.id)
              } catch (error) {
                console.error('Auto-sync failed:', error)
              }
            } else {
              console.log('Different user detected, clearing local data to prevent mix-up')
              // 違うユーザーの場合はローカルデータをクリア
              const keysToRemove = Object.keys(localStorage).filter(key => 
                key.startsWith('mood_') || 
                key.startsWith('gratitude_') || 
                key === 'panic_attack_logs' ||
                key.startsWith('mood_time_') ||
                key.startsWith('mood_source_') ||
                key.startsWith('training_moods_')
              )
              keysToRemove.forEach(key => localStorage.removeItem(key))
            }
            
            // 現在のユーザーIDを保存
            localStorage.setItem('previous_supabase_user_id', session.user.id)
          }
        } else {
          console.log('Regular login detected, skipping auto-sync')
          // 通常ログインでもユーザーIDは保存しておく
          localStorage.setItem('previous_supabase_user_id', session.user.id)
        }
      }
    })

    return () => subscription.unsubscribe()
  }, [])
  
  useEffect(() => {
    if (!loading) {
      checkAuthState()
    }
  }, [user, loading])
  
  const syncLocalData = async (userId: string) => {
    try {
      const moodKeys = Object.keys(localStorage).filter(key => key.startsWith('mood_'));
      
      for (const key of moodKeys) {
        try {
          const moodValue = localStorage.getItem(key);
          if (moodValue) {
            const date = key.replace('mood_', '');
            const moodTime = localStorage.getItem(`mood_time_${date}`);
            const moodSource = localStorage.getItem(`mood_source_${date}`) || 'home';
            
            const { error } = await supabase.from('mood_logs').insert({
              user_id: userId,
              date: date,
              score: parseInt(moodValue),
              created_at: moodTime || new Date().toISOString(),
              source: moodSource
            });

            if (!error) {
              localStorage.removeItem(key);
              localStorage.removeItem(`mood_time_${date}`);
              localStorage.removeItem(`mood_source_${date}`);
            }
          }
        } catch (error) {
          console.error('Error syncing mood logs:', error);
        }
      }
      
    } catch (error) {
      console.error('Error during mood logs sync:', error);
    }

    try {
      const gratitudeKeys = Object.keys(localStorage).filter(key => key.startsWith('gratitude_'));
      
      for (const key of gratitudeKeys) {
        try {
          const gratitudeText = localStorage.getItem(key);
          if (gratitudeText) {
            const date = key.replace('gratitude_', '');
            
            const { error } = await supabase.from('gratitude_logs').insert({
              user_id: userId,
              date: date,
              text: gratitudeText,
              created_at: new Date().toISOString()
            });

            if (!error) {
              localStorage.removeItem(key);
            }
          }
        } catch (error) {
          console.error('Error syncing gratitude logs:', error);
        }
      }
      
    } catch (error) {
      console.error('Error during gratitude logs sync:', error);
    }

    try {
      const localPanicLogs = JSON.parse(localStorage.getItem('panic_attack_logs') || '[]');
      const unsyncedPanicLogs = localPanicLogs.filter((log: any) => log.is_local);
      
      for (const log of unsyncedPanicLogs) {
        try {
          const { error } = await supabase.from('panic_attack_logs').insert({
            user_id: userId,
            had_attack: log.had_attack,
            attack_strength: log.attack_strength,
            took_medication: log.took_medication,
            recovery_time: log.recovery_time,
            created_at: log.created_at
          });

          if (!error) {
            const updatedLogs = localPanicLogs.filter((l: any) => l.id !== log.id);
            localStorage.setItem('panic_attack_logs', JSON.stringify(updatedLogs));
          }
        } catch (error) {
          console.error('Error syncing panic logs:', error);
        }
      }
      
    } catch (error) {
      console.error('Error during panic logs sync:', error);
    }
  };

  return (
    <SupabaseContext.Provider value={{ supabase, user, loading, isConnected, authState, checkAuthState, syncLocalData }}>
      {children}
    </SupabaseContext.Provider>
  )
}
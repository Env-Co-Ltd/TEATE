'use client'

import { createContext, useContext, useEffect, useState, useCallback } from 'react'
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
  loadUserProfile: (userId: string) => Promise<{ userName: string; rabbitName: string } | null>
  saveUserProfile: (userId: string, userName: string, rabbitName: string) => Promise<boolean>
  deleteUserAccount: (t: (key: string) => string) => Promise<boolean>
  checkIsFirstTimeUser: (userId: string) => Promise<boolean>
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
  
  const checkAuthState = useCallback(() => {
    console.log('Checking auth state...')
    const authMethod = (typeof window !== 'undefined') ? localStorage.getItem('auth_method') : null
    const isOnboardingCompleted = (typeof window !== 'undefined') ? localStorage.getItem('onboarding_completed') === 'true' : false

    // 現在のパスを確認（クライアントサイドでのみ）
    const currentPath = typeof window !== 'undefined' ? window.location.pathname : ''
    const isReturningUserLogin = typeof window !== 'undefined' ? 
      window.location.search.includes('from=onboarding&returning=true') : false

    let isAuthenticated = false
    let shouldRedirect = false
    let redirectTo: string | null = null
    
    console.log('Auth state check:', { 
      user: !!user, 
      authMethod, 
      isOnboardingCompleted, 
      currentPath,
      isReturningUserLogin 
    })
    
    // 返却ユーザーのログインページの場合は、オンボーディング完了チェックをスキップ
    if (isReturningUserLogin) {
      console.log('Returning user login detected, staying on login page')
      // ログイン画面に留まらせる（リダイレクトしない）
      isAuthenticated = false
      shouldRedirect = false
      redirectTo = null
    }
    // Supabaseログイン済みの場合（認証コールバック後）
    else if (user) {
      console.log('Supabase user authenticated')
      isAuthenticated = true
      // Supabaseログイン時はauth_methodを設定
      if (authMethod !== 'supabase') {
        localStorage.setItem('auth_method', 'supabase')
      }
      // オンボーディング未完了でもログイン済みならホームにリダイレクト
      if (!isOnboardingCompleted) {
        localStorage.setItem('onboarding_completed', 'true')
      }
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
      // ゲスト認証の場合
      if (authMethod === 'guest') {
        isAuthenticated = true
      }
      // 未認証の場合（ゲスト終了直後を含む）
      else {
        console.log('User not authenticated, checking if logout in progress...')
        isAuthenticated = false
        
        // ゲスト終了直後の場合は即座にオンボーディングにリダイレクト
        if (!authMethod && !user && isOnboardingCompleted) {
          console.log('Guest logout detected, redirecting to onboarding immediately')
          
          // ローディング状態をすぐに解除して即座にリダイレクト（状態更新をせずに）
          if (typeof window !== 'undefined') {
            // オンボーディング完了状態をクリアしてリダイレクト
            localStorage.removeItem('onboarding_completed')
            localStorage.removeItem('auth_method')
            window.location.href = '/onboarding'
          }
          return
        } 
        // オンボーディング完了済みで認証方法が未設定の場合（完了直後など）
        else if (!authMethod && isOnboardingCompleted) {
          console.log('Onboarding completed but auth method not set, setting as guest')
          localStorage.setItem('auth_method', 'guest')
          isAuthenticated = true
        }
        else {
          shouldRedirect = true
          redirectTo = '/login'
        }
      }
    }
    
    setAuthState({
      isAuthenticated,
      authMethod: user ? 'supabase' : (authMethod as 'supabase' | 'guest' | null),
      isOnboardingCompleted: user ? true : isOnboardingCompleted,
      shouldRedirect,
      redirectTo
    })
    
    // ローディング状態を更新
    if (loading) {
      setLoading(false)
    }
  }, [user, loading])
  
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
      
      // 認証状態の変更時は常にローディング状態を解除
      if (loading) {
        setLoading(false)
      }
      
      // Supabaseログイン成功時の処理
      if (event === 'SIGNED_IN' && session?.user) {
        console.log('Supabase user signed in, setting auth state')
        
        // 認証方法とオンボーディング完了状態を設定
        localStorage.setItem('auth_method', 'supabase')
        localStorage.setItem('onboarding_completed', 'true')
        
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
  }, [user, loading, checkAuthState])
  
  // ローディングタイムアウト機能を追加
  useEffect(() => {
    // 3秒後にローディングを強制終了
    const loadingTimeout = setTimeout(() => {
      if (loading) {
        console.warn('Loading timeout - forcing loading to false')
        setLoading(false)
        
        // ゲスト終了後と思われる場合は強制的にオンボーディングにリダイレクト
        const authMethod = localStorage.getItem('auth_method')
        const isOnboardingCompleted = localStorage.getItem('onboarding_completed') === 'true'
        
        if (!authMethod && !user && isOnboardingCompleted) {
          console.log('Forcing redirect to onboarding due to loading timeout')
          // オンボーディング完了状態をクリアしてリダイレクト
          localStorage.removeItem('onboarding_completed')
          window.location.href = '/onboarding'
        }
      }
    }, 3000)

    // ローディングが正常に終了した場合はタイムアウトをクリア
    if (!loading) {
      clearTimeout(loadingTimeout)
    }

    return () => clearTimeout(loadingTimeout)
  }, [loading, user])
  
  const syncLocalData = async (userId: string) => {
    // まずユーザープロファイルを同期
    try {
      const userName = localStorage.getItem('userName') || '';
      const rabbitName = localStorage.getItem('rabbitName') || 'ぴょん';
      
      // 既存のプロファイルを確認
      const { data: existingProfile } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('user_id', userId)
        .single();
      
      if (existingProfile) {
        // プロファイルが存在する場合は更新
        const { error } = await supabase
          .from('user_profiles')
          .update({
            user_name: userName,
            rabbit_name: rabbitName
          })
          .eq('user_id', userId);
        
        if (error) {
          console.error('Error updating user profile:', error);
        } else {
          console.log('User profile updated successfully');
        }
      } else {
        // プロファイルが存在しない場合は作成
        const { error } = await supabase
          .from('user_profiles')
          .insert({
            user_id: userId,
            user_name: userName,
            rabbit_name: rabbitName
          });
        
        if (error) {
          console.error('Error creating user profile:', error);
        } else {
          console.log('User profile created successfully');
        }
      }
    } catch (error) {
      console.error('Error syncing user profile:', error);
    }

    // 既存の気分ログ同期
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
              created_at: moodTime || new Date().toISOString()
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
          } else {
            // テーブルが存在しない場合のエラーは無視
            if (error.code === '42P01' || error.message.includes('relation') || error.message.includes('does not exist')) {
              console.log('panic_attack_logs table does not exist, keeping log in localStorage');
            } else {
              console.error('Error syncing panic logs:', error);
            }
          }
        } catch (error) {
          console.error('Error syncing panic logs:', error);
        }
      }
      
    } catch (error) {
      console.error('Error during panic logs sync:', error);
    }
  };

  // ユーザープロファイルを読み込む関数
  const loadUserProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('user_name, rabbit_name')
        .eq('user_id', userId)
        .single();
      
      if (error) {
        console.error('Error loading user profile:', error);
        return null;
      }
      
      return {
        userName: data.user_name || '',
        rabbitName: data.rabbit_name || 'ぴょん'
      };
    } catch (error) {
      console.error('Error loading user profile:', error);
      return null;
    }
  };

  // ユーザープロファイルを保存する関数
  const saveUserProfile = async (userId: string, userName: string, rabbitName: string) => {
    try {
      // upsert（存在しない場合は挿入、存在する場合は更新）
      const { error } = await supabase
        .from('user_profiles')
        .upsert({
          user_id: userId,
          user_name: userName,
          rabbit_name: rabbitName
        }, {
          onConflict: 'user_id'
        });
      
      if (error) {
        console.error('Error saving user profile:', error);
        return false;
      }
      
      // ローカルストレージも同期
      localStorage.setItem('userName', userName);
      localStorage.setItem('rabbitName', rabbitName);
      
      console.log('User profile saved successfully');
      return true;
    } catch (error) {
      console.error('Error saving user profile:', error);
      return false;
    }
  };

  // アカウント削除機能
  const deleteUserAccount = async (t: (key: string) => string) => {
    try {
      console.log('Starting account deletion process...')
      
      // 現在のユーザーを確認
      if (!user) {
        console.error('No user found for deletion')
        alert(t('error.no_user_found'))
        return false
      }
      
      console.log('Deleting user:', user.id)
      
      // 認証セッションを取得
      const { data: { session }, error: sessionError } = await supabase.auth.getSession()
      
      if (sessionError || !session) {
        console.error('Failed to get session:', sessionError)
        alert(t('error.no_user_found'))
        return false
      }
      
      console.log('Session obtained, access token length:', session.access_token.length)
      
      // APIエンドポイントを呼び出してアカウントを削除
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      }
      
      // アクセストークンをAuthorizationヘッダーに追加
      if (session.access_token) {
        headers['Authorization'] = `Bearer ${session.access_token}`
        console.log('Added Authorization header to request')
      }
      
      const response = await fetch('/api/delete-user', {
        method: 'DELETE',
        headers,
      })
      
      console.log('API response status:', response.status)
      
      const result = await response.json()
      console.log('API response:', result)
      
      if (!response.ok) {
        console.error('Account deletion failed:', result)
        const errorMessage = result.details || result.error || t('error.account_deletion_failed')
        alert(`${t('error.deletion_failed')}: ${errorMessage}`)
        return false
      }
      
      console.log('Account deletion successful:', result)
      
      // ローカルストレージをクリア
      localStorage.clear()
      
      // セッションストレージもクリア
      sessionStorage.clear()
      
      console.log('Local data cleared')
      return true
      
    } catch (error) {
      console.error('Error during account deletion:', error)
      alert(`${t('error.deletion_process_error')}: ${error instanceof Error ? error.message : String(error)}`)
      return false
    }
  };

  // 初回ユーザーかどうかをチェックする関数
  const checkIsFirstTimeUser = async (userId: string) => {
    try {
      // user_profilesテーブルでユーザープロファイルの存在をチェック
      const { data: profile, error } = await supabase
        .from('user_profiles')
        .select('id')
        .eq('user_id', userId)
        .single();
      
      if (error && error.code === 'PGRST116') {
        // プロファイルが見つからない = 初回ユーザー
        console.log('First time user detected - no profile found');
        return true;
      }
      
      if (profile) {
        // プロファイルが存在 = 既存ユーザー
        console.log('Existing user detected - profile found');
        return false;
      }
      
      // その他のエラーの場合は初回として扱う（安全側に倒す）
      console.log('Error checking user profile, treating as first time user:', error);
      return true;
      
    } catch (error) {
      console.error('Error checking if first time user:', error);
      // エラーの場合は初回として扱う
      return true;
    }
  };

  return (
    <SupabaseContext.Provider value={{ supabase, user, loading, isConnected, authState, checkAuthState, syncLocalData, loadUserProfile, saveUserProfile, deleteUserAccount, checkIsFirstTimeUser }}>
      {children}
    </SupabaseContext.Provider>
  )
}
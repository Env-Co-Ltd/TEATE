import { createBrowserClient } from '@supabase/ssr'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

// クライアントコンポーネント用
export const createSupabaseClient = () => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  // 環境変数が設定されていない場合はダミー値を使用
  return createBrowserClient<Database>(
    supabaseUrl || 'https://dummy.supabase.co',
    supabaseKey || 'dummy-key'
  )
}

// サーバーサイド用
export const createSupabaseServerClient = () => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Missing Supabase environment variables')
  }

  return createServerClient<Database>(
    supabaseUrl,
    supabaseKey,
    {
      cookies: {
        getAll() {
          return cookies().getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookies().set(name, value, options)
            )
          } catch {
            // The `setAll` method was called from a Server Component.
            // This can be ignored if you have middleware refreshing
            // user sessions.
          }
        },
      },
    }
  )
}

// 型定義
export type Database = {
  public: {
    Tables: {
      mood_logs: {
        Row: {
          id: string
          user_id: string
          date: string
          score: number
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          date?: string
          score: number
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          date?: string
          score?: number
          created_at?: string
        }
      }
      gratitude_logs: {
        Row: {
          id: string
          user_id: string
          date: string
          text: string
          reflection_answers: any
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          date?: string
          text?: string
          reflection_answers?: any
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          date?: string
          text?: string
          reflection_answers?: any
          created_at?: string
        }
      }
      breathing_sessions: {
        Row: {
          id: string
          user_id: string
          date: string
          duration: number
          cycles: number
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          date?: string
          duration?: number
          cycles?: number
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          date?: string
          duration?: number
          cycles?: number
          created_at?: string
        }
      }
      panic_attack_logs: {
        Row: {
          id: string
          user_id: string
          had_attack: boolean
          attack_strength: number | null
          took_medication: boolean | null
          recovery_time: number | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          had_attack: boolean
          attack_strength?: number | null
          took_medication?: boolean | null
          recovery_time?: number | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          had_attack?: boolean
          attack_strength?: number | null
          took_medication?: boolean | null
          recovery_time?: number | null
          created_at?: string
          updated_at?: string
        }
      }
      user_settings: {
        Row: {
          id: string
          user_id: string
          settings: any
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          settings?: any
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          settings?: any
          created_at?: string
          updated_at?: string
        }
      }
    }
  }
}
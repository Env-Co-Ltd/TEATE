import { createBrowserClient } from '@supabase/ssr'

// クライアントコンポーネント用
export const createSupabaseClient = () => {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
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
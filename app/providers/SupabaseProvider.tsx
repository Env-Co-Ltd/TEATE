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
  
  // Supabaseクライアントの初期化（lib/supabase.tsの関数を使用）
  const supabase = createSupabaseClient()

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
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        console.log('Auth state changed:', event, session?.user?.email)
        setUser(session?.user ?? null)
        setLoading(false)
        
        if (event === 'SIGNED_IN' && session?.user) {
          syncLocalData(session.user.id);
        }
      }
    )

    return () => {
      subscription.unsubscribe()
    }
  }, [supabase])
  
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

  return (
    <SupabaseContext.Provider value={{ supabase, user, loading, isConnected }}>
      {children}
    </SupabaseContext.Provider>
  )
}
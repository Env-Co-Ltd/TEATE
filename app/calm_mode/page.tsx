'use client'

import { useState, useEffect, useRef } from 'react'
import { Play, Pause, RotateCcw } from 'lucide-react'
import { useLanguage } from '../providers/LanguageProvider'
import { useSupabase } from '../providers/SupabaseProvider'
import { Header } from '../components/Header'
import BreathingCircle from '../components/BreathingCircle'

export default function CalmModePage() {
  const { t } = useLanguage()
  const { supabase } = useSupabase()

  const [isActive, setIsActive] = useState(false)
  const [cycle, setCycle] = useState(0)
  const [totalTime, setTotalTime] = useState(0)
  const [breathingPhase, setBreathingPhase] = useState<'initial' | 'inhale' | 'hold' | 'exhale'>('initial');
  
  const totalTimeIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const cycleIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const audioBeepRef = useRef<HTMLAudioElement | null>(null);
  const audioSwitchRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    audioBeepRef.current = new Audio('/beep-313342.mp3');
    audioSwitchRef.current = new Audio('/beep-329314.mp3');
    if (audioSwitchRef.current) {
      audioSwitchRef.current.volume = 0.5;
    }

    return () => {
        if (totalTimeIntervalRef.current) clearInterval(totalTimeIntervalRef.current);
        if (cycleIntervalRef.current) clearInterval(cycleIntervalRef.current);
    }
  }, []);

  useEffect(() => {
    if (!isActive) {
      if (cycleIntervalRef.current) clearInterval(cycleIntervalRef.current);
      setBreathingPhase('initial');
      return;
    }

    const DURATION = { inhale: 5, hold: 5, exhale: 7 };
    const PHASE_SEQUENCE: ('inhale' | 'hold' | 'exhale')[] = ['inhale', 'hold', 'exhale'];
    
    let phaseIndex = 0;
    let countdown = DURATION[PHASE_SEQUENCE[phaseIndex]];
    
    setBreathingPhase(PHASE_SEQUENCE[phaseIndex]);
    audioBeepRef.current?.play().catch(e => console.error(e));

    cycleIntervalRef.current = setInterval(() => {
        countdown--;

        if (countdown >= 1) {
            if (countdown === 1) {
                audioSwitchRef.current?.play().catch(e => console.error(e));
            } else {
                audioBeepRef.current?.play().catch(e => console.error(e));
            }
        } else {
            phaseIndex = (phaseIndex + 1) % PHASE_SEQUENCE.length;
            const newPhase = PHASE_SEQUENCE[phaseIndex];
            
            if (newPhase === 'inhale') {
                setCycle(c => c + 1);
            }

            setBreathingPhase(newPhase);
            countdown = DURATION[newPhase];
            audioBeepRef.current?.play().catch(e => console.error(e));
        }
    }, 1000);

    return () => {
      if (cycleIntervalRef.current) clearInterval(cycleIntervalRef.current);
    }
  }, [isActive]);

  const startBreathingSession = () => {
    const startTime = Date.now() - (totalTime * 1000)
    totalTimeIntervalRef.current = setInterval(() => {
        setTotalTime(Math.floor((Date.now() - startTime) / 1000))
    }, 1000)
  }

  const stopBreathingSession = () => {
    if (totalTimeIntervalRef.current) {
      clearInterval(totalTimeIntervalRef.current)
    }
  }

  const handleStart = () => {
    setIsActive(true)
    startBreathingSession()
  }

  const handleStop = async () => {
    setIsActive(false)
    stopBreathingSession()
    await saveBreathingSession()
  }

  const saveBreathingSession = async () => {
    if (totalTime === 0) return

    const { data: { user } } = await supabase.auth.getUser()
    const userId = user?.id
    if (!userId) {
      console.log('User not logged in. Session not saved.')
      return
    }

    const today = new Date().toISOString().split('T')[0]
    
    try {
      const { error } = await supabase
        .from('breathing_sessions')
        .insert({
          user_id: userId,
          duration: totalTime,
          cycles: cycle,
          date: today,
          created_at: new Date().toISOString()
        })
      if (error) throw error
    } catch (error) {
      console.error('Error saving breathing session:', error)
    }
  }

  const handleReset = () => {
    setIsActive(false)
    stopBreathingSession()
    setCycle(0)
    setTotalTime(0)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', backgroundColor: '#F9FAFB', color: '#374151' }}>
      <Header />
      <main style={{ flexGrow: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: '100%', maxWidth: '28rem', padding: '1rem', textAlign: 'center' }}>
          
          <p style={{ fontSize: '1.125rem', color: '#4B5563', marginBottom: '1.5rem' }}>
            {t('breathing.instruction')}
          </p>
          
          <div style={{ display: 'inline-block', marginBottom: '2rem' }}>
            <BreathingCircle breathingState={breathingPhase} />
          </div>

          <div style={{ marginBottom: '2rem', marginTop: '2rem' }}>
            <p style={{ fontSize: '3.75rem', fontWeight: 'bold', letterSpacing: '-0.025em', fontFamily: 'tabular-nums' }}>
              {String(Math.floor(totalTime / 60)).padStart(2, '0')}:
              {String(totalTime % 60).padStart(2, '0')}
            </p>
            <p style={{ fontSize: '0.875rem', color: '#6B7280', marginTop: '0.25rem' }}>{t('breathing.total_time')}</p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', columnGap: '1rem' }}>
            <button 
              onClick={handleReset} 
              style={{ padding: '1rem', borderRadius: '9999px', color: '#6B7280' }}
              aria-label="リセット"
              disabled={!isActive && totalTime === 0}
            >
              <RotateCcw size={24} />
            </button>

            {!isActive ? (
              <button
                onClick={handleStart}
                style={{ width: '5rem', height: '5rem', backgroundColor: '#3B82F6', color: 'white', borderRadius: '9999px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                aria-label="開始"
              >
                <Play size={36} style={{ marginLeft: '0.25rem' }} />
              </button>
            ) : (
              <button
                onClick={handleStop}
                style={{ width: '5rem', height: '5rem', backgroundColor: '#EF4444', color: 'white', borderRadius: '9999px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                aria-label="停止"
              >
                <Pause size={36} />
              </button>
            )}

            <div style={{ width: '2.5rem', height: '2.5rem' }} />
          </div>
        </div>
      </main>
    </div>
  )
} 
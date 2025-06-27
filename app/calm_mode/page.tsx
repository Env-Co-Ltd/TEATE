'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { Play, Pause, RotateCcw } from 'lucide-react'
import { useLanguage } from '../providers/LanguageProvider'
import { useSupabase } from '../providers/SupabaseProvider'
import { Header } from '../components/Header'
import BreathingCircle from '../components/BreathingCircle'
import { motion, useScroll, useSpring } from "framer-motion"
import SoundSettingsPanel from '../components/SoundSettingsPanel'
import { useBgmPlayer } from '../components/useBgmPlayer'
import { useRouter } from 'next/navigation'

// Web Audio API用の変数
let audioCtx: AudioContext | null = null;
let beepBuffer: AudioBuffer | null = null;
let switchBuffer: AudioBuffer | null = null;
let beepGain: GainNode | null = null;
let switchGain: GainNode | null = null;

interface AudioState {
  audio: HTMLAudioElement | null;
  isPlaying: boolean;
  volume: number;
}

interface AudioElements {
  [key: string]: HTMLAudioElement;
}

export default function CalmModePage() {
  const { t, language } = useLanguage()
  const { supabase, user } = useSupabase()
  const router = useRouter()

  useEffect(() => {
    console.log('Current language in CalmModePage:', language);
  }, [language]);

  const [isActive, setIsActive] = useState(false)
  const [cycle, setCycle] = useState(0)
  const [totalTime, setTotalTime] = useState(0)
  const [breathingPhase, setBreathingPhase] = useState<'initial' | 'inhale' | 'hold' | 'exhale' | 'pause'>('initial');
  
  // 音楽コントロール用の状態
  const [countSoundLevel, setCountSoundLevel] = useState(1) // 0: ミュート, 1: オン
  
  // BGM機能をカスタムフックで管理
  const {
    bgmEnabled,
    setBgmEnabled,
    selectedBgm,
    setSelectedBgm,
    bgmVolume,
    setBgmVolume,
    isAudioInitialized,
    audioError,
    setAudioError,
    toggleBgm,
    initializeAudio,
    stopBgm,
  } = useBgmPlayer();
  
  // 発作記録用の状態
  const [hadAttack, setHadAttack] = useState(false)
  const [attackStrength, setAttackStrength] = useState(3)
  const [tookMedication, setTookMedication] = useState(false)
  const [recoveryTime, setRecoveryTime] = useState(15)
  
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001
  });
  
  const totalTimeIntervalRef = useRef<NodeJS.Timeout | null>(null);
  
  // 追加: useRefで経過秒数・前回の秒数を管理
  const animationStartTime = useRef<number | null>(null);
  const prevElapsedSeconds = useRef<number>(0);
  const animationFrameRef = useRef<number | null>(null);

  const PHASE_SEQUENCE = ['inhale', 'hold', 'exhale', 'pause'] as const;
  const DURATION = { inhale: 4, hold: 4, exhale: 7, pause: 1 };
  const PHASE_TOTAL = PHASE_SEQUENCE.map(phase => DURATION[phase]);
  const CYCLE_LENGTH = PHASE_TOTAL.reduce((a, b) => a + b, 0);
  const phaseCount = PHASE_SEQUENCE.length;

  // 再生中のbeep BufferSourceを管理
  const activeBeepSources = useRef<AudioBufferSourceNode[]>([]);

  const [audioElements, setAudioElements] = useState<AudioElements>({});

  const getCountVolume = useCallback(() => {
    return countSoundLevel === 0 ? 0 : 0.8;
  }, [countSoundLevel]);

  // カウント音レベルを切り替え（0:ミュート, 1:オン）
  const toggleCountSoundLevel = () => {
    setCountSoundLevel((prev) => (prev === 0 ? 1 : 0));
  };

  // Web Audio APIの初期化
  const initWebAudio = async () => {
    if (audioCtx && beepBuffer && switchBuffer) {
      return;
    }
    
    try {
      audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      const beepResponse = await fetch('/sound/beep-313342.mp3');
      const beepArrayBuffer = await beepResponse.arrayBuffer();
      beepBuffer = await audioCtx.decodeAudioData(beepArrayBuffer);
      
      const switchResponse = await fetch('/sound/beep-329314.mp3');
      const switchArrayBuffer = await switchResponse.arrayBuffer();
      switchBuffer = await audioCtx.decodeAudioData(switchArrayBuffer);
      
      beepGain = audioCtx.createGain();
      switchGain = audioCtx.createGain();
      beepGain.connect(audioCtx.destination);
      switchGain.connect(audioCtx.destination);
        } catch (error) {
      console.error('Failed to initialize Web Audio:', error);
          throw error;
        }
  };

  // カウント音の音量をWeb Audio APIにも反映
  useEffect(() => {
    const newVolume = getCountVolume();
    
    // Web Audio APIの音量を更新
    if (beepGain) {
      beepGain.gain.value = newVolume;
      }
  }, [getCountVolume]);

  // Web Audio APIでbeep音再生
  const playBeepWebAudio = () => {
    if (!audioCtx || !beepBuffer || !beepGain) {
      return;
    }
    
    // AudioContextが一時停止状態の場合は再開
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    
    const volume = getCountVolume();
    beepGain.gain.value = volume;
    
    const src = audioCtx.createBufferSource();
    src.buffer = beepBuffer;
    src.connect(beepGain);
    src.start();
    activeBeepSources.current.push(src);
    src.onended = () => {
      activeBeepSources.current = activeBeepSources.current.filter(s => s !== src);
    };
  };
  // Web Audio APIでswitch音再生
  const playSwitchWebAudio = () => {
    if (!audioCtx || !switchBuffer || !switchGain) return;
    const src = audioCtx.createBufferSource();
    src.buffer = switchBuffer;
    src.connect(switchGain);
    src.start();
  };

  // 既存のplaySoundSafelyをWeb Audio API対応
  const playSoundSafely = async (_audioRef: HTMLAudioElement | null, soundType: 'beep' | 'switch') => {
    await initWebAudio();
    if (soundType === 'beep') {
      playBeepWebAudio();
    }
    if (soundType === 'switch') {
      playSwitchWebAudio();
    }
  };

  useEffect(() => {
    // コンポーネントマウント時にWeb Audio APIを初期化
    initWebAudio();

    return () => {
      // クリーンアップ
      if (totalTimeIntervalRef.current) clearInterval(totalTimeIntervalRef.current);
      
      // Web Audio APIのクリーンアップ
      if (audioCtx && audioCtx.state !== 'closed') {
        try {
          audioCtx.close();
        } catch (error) {
          console.log('AudioContext already closed or closing');
        }
      }
    }
  }, []);

  // コンポーネントアンマウント時にBGMを停止
  useEffect(() => {
    return () => {
      console.log('Calm page: component unmounting, stopping BGM');
      stopBgm();
    };
  }, []);

  // ミュート時に全てのbeep音をstop/disconnect
  useEffect(() => {
    if (getCountVolume() === 0) {
      activeBeepSources.current.forEach(src => {
        try {
          src.stop();
          src.disconnect();
        } catch { }
      });
      activeBeepSources.current = [];
    }
  }, [getCountVolume]);

  // runAccurateAnimation内でフェーズ切り替え時のみbeep音を鳴らす
  const runAccurateAnimation = () => {
    if (!isActive) return;
    if (animationStartTime.current === null) animationStartTime.current = Date.now() - totalTime * 1000;
    const now = Date.now();
    const elapsed = Math.floor((now - animationStartTime.current) / 1000);
    setTotalTime(elapsed);

    // 呼吸サイクル進行
    const cycleElapsed = elapsed % CYCLE_LENGTH;
    let acc = 0;
    let phaseIndex = 0;
    for (; phaseIndex < phaseCount; phaseIndex++) {
      if (cycleElapsed < acc + PHASE_TOTAL[phaseIndex]) break;
      acc += PHASE_TOTAL[phaseIndex];
    }
    const currentPhase = PHASE_SEQUENCE[phaseIndex];

    // フェーズ切り替え時の音（beep）
    if (prevElapsedSeconds.current !== elapsed) {
      let prevPhaseIndex = 0; // 変数を外側で定義
      
      // 最初の実行時（prevElapsedSeconds.current === -1）は特別処理
      if (prevElapsedSeconds.current === -1) {
        // 最初のフェーズ開始時に音を鳴らす
        if (
          getCountVolume() > 0 &&
          isAudioInitialized &&
          (currentPhase === 'inhale' || currentPhase === 'hold' || currentPhase === 'exhale')
        ) {
          playSoundSafely(null, 'beep');
          }
      } else {
        const prevCycleElapsed = prevElapsedSeconds.current % CYCLE_LENGTH;
        let prevAcc = 0;
        for (; prevPhaseIndex < phaseCount; prevPhaseIndex++) {
          if (prevCycleElapsed < prevAcc + PHASE_TOTAL[prevPhaseIndex]) break;
          prevAcc += PHASE_TOTAL[prevPhaseIndex];
        }
        // フェーズが変わった瞬間のみbeep音（inhale, hold, exhale開始時のみ）
        if (
          phaseIndex !== prevPhaseIndex &&
          getCountVolume() > 0 &&
          isAudioInitialized &&
          (currentPhase === 'inhale' || currentPhase === 'hold' || currentPhase === 'exhale')
        ) {
      playSoundSafely(null, 'beep');
    }
      }
      // サイクル数更新
      if (currentPhase === 'inhale' && prevPhaseIndex === phaseCount - 1) {
                setCycle(c => c + 1);
            }
      setBreathingPhase(currentPhase);
    }
    prevElapsedSeconds.current = elapsed;
    animationFrameRef.current = requestAnimationFrame(runAccurateAnimation);
  };
            
  // useEffectでアニメーション開始・停止を管理
  useEffect(() => {
    if (isActive) {
      animationStartTime.current = Date.now() - totalTime * 1000;
      animationFrameRef.current = requestAnimationFrame(runAccurateAnimation);
    } else {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      animationStartTime.current = null;
    }
    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive]);

  const startBreathingSession = () => {
    const startTime = Date.now() - (totalTime * 1000)
    // 最初のフェーズ開始時に音が鳴るよう、prevElapsedSecondsを-1に初期化
    prevElapsedSeconds.current = -1
    totalTimeIntervalRef.current = setInterval(() => {
        setTotalTime(Math.floor((Date.now() - startTime) / 1000))
    }, 1000)
  }

  const stopBreathingSession = () => {
    if (totalTimeIntervalRef.current) {
      clearInterval(totalTimeIntervalRef.current)
    }
  }

  const handleStart = async () => {
    setIsActive(true)
    startBreathingSession()
    await saveBreathingSession()
  }

  const handleStop = async () => {
    setIsActive(false)
    stopBreathingSession()
    stopBgm() // BGMを停止
    // アニメーションを完全にリセット
    setCycle(0)
    setTotalTime(0)
    setBreathingPhase('initial')
    // アニメーション関連のrefをリセット
    animationStartTime.current = null
    prevElapsedSeconds.current = 0
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current)
      animationFrameRef.current = null
    }
    await saveBreathingSession()
  }

  const saveBreathingSession = async () => {
    if (totalTime === 0) return

    if (!user) {
      return;
    }

    const today = new Date().toISOString().split('T')[0]
    
    try {
      const { data, error } = await supabase
        .from('breathing_sessions')
        .insert({
          user_id: user.id,
          duration: totalTime,
          date: today,
          cycles: cycle,
          activityType: 'meditation', // 気分未入力（呼吸だけ）の場合はmeditationで保存
        })
        .select();

      if (error) {
        console.error('Supabase insert error object:', error);
        throw error;
      }

      // 保存成功後にログ画面へ即時反映イベントを発火
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('refreshLogData'));
      }

    } catch (error: any) {
      console.error('Error saving breathing session:', error.message || error);
    }
  }

  // ローカルストレージに発作記録を保存する関数
  const saveToLocalStorage = (logData: {
    had_attack: boolean;
    attack_strength?: number;
    took_medication?: boolean;
    recovery_time?: number;
  }) => {
    try {
      const existingLogs = JSON.parse(localStorage.getItem('panic_attack_logs') || '[]');
      const newLog = {
        ...logData,
        id: `local_${Date.now()}`,
        created_at: new Date().toISOString(),
        is_local: true
      };
      existingLogs.push(newLog);
      localStorage.setItem('panic_attack_logs', JSON.stringify(existingLogs));
      return true;
    } catch (error) {
      console.error('Error saving to localStorage:', error);
      return false;
    }
  };

  // ローカルストレージのデータをSupabaseに同期する関数
  const syncLocalDataToSupabase = useCallback(async () => {
    if (!user) return;

    try {
      const localLogs = JSON.parse(localStorage.getItem('panic_attack_logs') || '[]');
      const unsyncedLogs = localLogs.filter((log: { is_local?: boolean }) => log.is_local);

      if (unsyncedLogs.length === 0) return;

      for (const log of unsyncedLogs) {
        const { error } = await supabase.from('panic_attack_logs').insert({
          user_id: user.id,
          had_attack: log.had_attack,
          attack_strength: log.attack_strength,
          took_medication: log.took_medication,
          recovery_time: log.recovery_time,
        });

        if (!error) {
          // 同期成功したログをローカルストレージから削除
          const updatedLogs = localLogs.filter((l: { id: string }) => l.id !== log.id);
          localStorage.setItem('panic_attack_logs', JSON.stringify(updatedLogs));
        } else {
          // テーブルが存在しない場合のエラーは無視
          if (error.code === '42P01' || error.message.includes('relation') || error.message.includes('does not exist')) {
            console.log('panic_attack_logs table does not exist, keeping log in localStorage:', log.id);
          } else {
            console.error('Error syncing log:', log.id, error);
          }
        }
      }
    } catch (error) {
      console.error('Error syncing local data:', error);
    }
  }, [user, supabase]);

  // ユーザーのログイン状態が変わった時にローカルデータを同期
  useEffect(() => {
    if (user) {
      syncLocalDataToSupabase();
    }
  }, [user, syncLocalDataToSupabase]);

  // 発作記録を保存する関数
  const handleSavePanicLog = async () => {
    // 保存するデータを準備
    const logData = {
      had_attack: hadAttack,
      attack_strength: hadAttack ? attackStrength : null,
      took_medication: hadAttack ? tookMedication : null,
      recovery_time: hadAttack ? recoveryTime : null,
    };

    // ユーザーがログインしていない場合、またはSupabaseの環境変数が設定されていない場合はローカルストレージに保存
    if (!user || !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      const success = saveToLocalStorage(logData);
      
      if (success) {
        alert(t('log.save_success'));
        // 状態をリセット
        setHadAttack(false);
        setAttackStrength(3);
        setTookMedication(false);
        setRecoveryTime(15);
      } else {
        alert(t('error.save_failed'));
      }
      return;
    }
    
    // ログインしている場合はSupabaseに保存を試行
    try {
      const { error } = await supabase.from('panic_attack_logs').insert({
        user_id: user.id,
        ...logData
      });

      if (error) {
        console.error('Error saving panic attack log:', error);
        
        // テーブルが存在しない場合のエラー (42P01) をチェック
        if (error.code === '42P01' || error.message.includes('relation') || error.message.includes('does not exist')) {
          console.log('panic_attack_logs table does not exist, saving to localStorage');
        }
        
        // Supabaseでの保存に失敗した場合、ローカルストレージに保存
        const success = saveToLocalStorage(logData);
        
        if (success) {
          alert(t('log.save_success'));
          // 状態をリセット
          setHadAttack(false);
          setAttackStrength(3);
          setTookMedication(false);
          setRecoveryTime(15);
        } else {
          alert(t('error.save_failed'));
        }
      } else {
        alert(t('log.save_success'));
        // 状態をリセット
        setHadAttack(false);
        setAttackStrength(3);
        setTookMedication(false);
        setRecoveryTime(15);
      }
    } catch (error: unknown) {
      console.error('Error saving panic attack log:', error);
      console.error('Error type:', typeof error);
      console.error('Error stringified:', JSON.stringify(error, null, 2));
      
      // 例外が発生した場合もローカルストレージに保存
      const success = saveToLocalStorage(logData);
      
      if (success) {
        alert(t('log.save_success'));
        // 状態をリセット
        setHadAttack(false);
        setAttackStrength(3);
        setTookMedication(false);
        setRecoveryTime(15);
      } else {
        alert(t('error.save_failed'));
      }
    }
  };

  const handleReset = () => {
    setTotalTime(0);
    setCycle(0);
    setBreathingPhase('initial');
    setIsActive(false);
    stopBgm(); // BGMを停止
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    animationStartTime.current = null;
    prevElapsedSeconds.current = -1;
  };

  const handleAudioError = useCallback((url: string) => {
    console.error(`Failed to load audio: ${url}`);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      syncLocalDataToSupabase();
    }, 2000);
    return () => clearTimeout(timer);
  }, [syncLocalDataToSupabase]);

  const handleBgmError = (url: string) => {
    console.error(`Failed to load BGM: ${url}`);
  };

  return (
    <>
      <motion.div className="fixed top-0 left-0 right-0 h-1 bg-primary z-[90]" style={{ scaleX }}></motion.div>
      <div className="bg-gradient-to-br from-[#dce6f2] via-[#f9eef2] to-[#e8f3f8] text-text min-h-screen">
      <Header />
 
        <main>
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="min-h-screen flex flex-col md:flex-row items-start justify-center p-4 pt-0 md:pt-8 pb-10 gap-12 w-full max-w-4xl mx-auto">
            
            {/* 音声エラー通知 */}
            {audioError && (
              <div className="fixed top-20 left-1/2 transform -translate-x-1/2 z-50 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded shadow-lg max-w-md">
                <div className="flex items-center justify-between">
                  <span className="text-sm">{audioError}</span>
                  <button 
                    onClick={() => setAudioError(null)}
                    className="ml-2 text-red-500 hover:text-red-700"
                  >
                    ×
                  </button>
                </div>
              </div>
            )}

            {/* 音声初期化状態のインジケーター */}
            {!isAudioInitialized && (
              <div className="fixed top-20 left-1/2 transform -translate-x-1/2 z-40 bg-blue-100 border border-blue-400 text-blue-700 px-4 py-2 rounded shadow-lg">
                <span className="text-sm">{t('audio.initializing')}</span>
              </div>
            )}
            
            {/* ここから背景画像部分の幅をmax-w-mdに制限（PC時は左側に寄せる） */}
            <div className="w-full max-w-md mx-auto rounded-2xl overflow-hidden mb-8 md:mb-0 md:mr-8">
              {/* ここに背景画像やウサギ画像を配置する場合はこのdiv内に */}
              {/* 例: <img src="/your-bg-image.png" alt="..." className="w-full" /> */}
              {/* 既存の背景やウサギ画像のJSXをここに移動・または複製 */}
              {/* ↓既存の背景やウサギ画像の内容をここに配置してください↓ */}
              {/* 例: <img src="/calm-rabbit.png" alt="Calm Rabbit" className="mx-auto" /> */}
            </div>
            {/* ↑ここまでmax-w-md中央揃え背景エリア↑ */}

            <div className="w-full md:w-[420px] max-w-[420px] mx-auto flex flex-col items-center">
              <div className="flex items-center mx-auto mt-[-8px] md:mt-8 mb-0 justify-start sm:justify-center" style={{ minHeight: '56px', paddingLeft: '0.5rem', maxWidth: '420px', paddingTop: 0 }}>
                  <div className="flex items-center">
                      {/* Speech bubble */}
                  <div className="relative bg-primary text-text py-2 px-4 sm:py-3 sm:px-6 rounded-xl shadow-md min-h-[36px] max-w-[80vw] flex items-center">
                    <p className="text-base sm:text-xl md:text-2xl font-medium whitespace-nowrap overflow-hidden text-ellipsis">
            {t('breathing.instruction_calm')}
          </p>
                    {/* 吹き出しの三角形 */}
                          <div 
                      className="absolute left-full top-1/2 w-0 h-0 border-solid border-y-[10px] border-y-transparent border-l-[12px] border-l-primary sm:border-y-[15px] sm:border-l-[15px]"
                            style={{
                              transform: 'translateY(-50%)',
                            }}
                          />
                      </div>
                      {/* Rabbit */}
                      <div
                    className="w-12 h-12 sm:w-20 sm:h-20 md:w-24 md:h-24 rounded-full flex items-center justify-center shadow-lg ml-3 sm:ml-5"
                          style={{ background: 'linear-gradient(to top left, rgb(98, 104, 128), rgb(151, 169, 171))' }}
                      >
                          <img
                              src="/app_images/calm-rabbit.png"
                              alt="Calm Rabbit"
                      className="w-10 h-10 sm:w-16 sm:h-16 md:w-20 md:h-20 object-contain"
                          />
                  </div>
                </div>
              </div>
              {/* 1サイクル文言（中央・小さめ・バランス良く） */}
                <div className="w-full flex justify-center mb-1">
                  <p className="text-xs text-text text-center">
                    {t('breathing.cycle_4471')}
                  </p>
                </div>
              <div style={{ position: 'relative', display: 'inline-block', marginBottom: '0' }}>
            <BreathingCircle breathingState={breathingPhase} />
            <div style={{ 
              position: 'absolute', 
              bottom: '1rem', 
              left: '50%', 
              transform: 'translateX(-50%)',
              zIndex: 50,
              pointerEvents: 'auto',
              width: '4rem',
              height: '3rem'
            }}>
              {!isActive ? (
                <button
                  onClick={() => {
                    handleStart();
                  }}
                  style={{ 
                    width: '4rem', height: '3rem', 
                    backgroundColor: 'rgb(136, 166, 218)', 
                    color: 'white', 
                    borderRadius: '10px', 
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    boxShadow: '0 0 15px rgba(90, 105, 130, 0.5)',
                    border: 'none',
                    cursor: 'pointer',
                    zIndex: 51,
                    position: 'relative',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgb(120, 150, 200)';
                    e.currentTarget.style.transform = 'scale(1.05)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgb(136, 166, 218)';
                    e.currentTarget.style.transform = 'scale(1)';
                  }}
                  aria-label="開始"
                >
                        <Play size={28} />
                </button>
              ) : (
                <button
                  onClick={() => {
                    handleStop();
                  }}
                  style={{ 
                    width: '4rem', height: '3rem', 
                    backgroundColor: 'rgba(90, 105, 130, 0.9)', 
                    color: 'white', 
                    borderRadius: '10px', 
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    boxShadow: '0 0 15px rgba(90, 105, 130, 0.5)',
                    border: 'none',
                    cursor: 'pointer',
                    zIndex: 51,
                    position: 'relative',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(70, 85, 110, 0.9)';
                    e.currentTarget.style.transform = 'scale(1.05)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(90, 105, 130, 0.9)';
                    e.currentTarget.style.transform = 'scale(1)';
                  }}
                  aria-label="停止"
                >
                  <Pause size={28} />
                </button>
              )}
            </div>
          </div>
              <div className="flex justify-center items-center w-[180px] sm:w-[220px] md:w-[260px] mx-auto my-1 p-2 bg-gray-100 rounded-full shadow-sm">
            <button
              onClick={handleReset}
                    className="p-2 rounded-full text-gray-600 hover:bg-white/80 disabled:opacity-50 transition"
              aria-label="リセット"
              disabled={!isActive && totalTime === 0}
            >
                    <RotateCcw size={20} />
            </button>
                <div className="flex-1 text-center">
                    <span className="text-xl text-gray-800 font-bold">
                {cycle}
              </span>
                    <p className="text-[10px] text-gray-600 mt-0.5">
                {t('breathing.cycles')}
              </p>
            </div>
                <div className="flex-1 text-center">
                    <p className="text-xl font-bold tabular-nums text-gray-800">
                {String(Math.floor(totalTime / 60)).padStart(2, '0')}:
                {String(totalTime % 60).padStart(2, '0')}
              </p>
                    <p className="text-[10px] text-gray-600 mt-0.5">{t('breathing.total_time')}</p>
            </div>
          </div>
              </div>
            {/* 右：サウンド設定＋発作記録（PC時は横並び） */}
            <div className="w-full md:w-[420px] flex flex-col items-center gap-6 md:mt-24 self-start">
                {/* サウンド設定 */}
                <SoundSettingsPanel
                  countSoundLevel={countSoundLevel}
                  toggleCountSoundLevel={toggleCountSoundLevel}
                  bgmEnabled={bgmEnabled}
                  setBgmEnabled={setBgmEnabled}
                  selectedBgm={selectedBgm}
                  setSelectedBgm={setSelectedBgm}
                  bgmVolume={bgmVolume}
                  setBgmVolume={setBgmVolume}
                  onResetAudio={initializeAudio}
                toggleBgm={toggleBgm}
                isAudioInitialized={isAudioInitialized}
                />
                {/* 発作記録 */}
                <div style={{ width: '100%', maxWidth: '320px', padding: '1.5rem', backgroundColor: 'white', borderRadius: '0.75rem', boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)', border: '1px solid #E5E7EB' }}>
            <h3 style={{ fontSize: '0.875rem', fontWeight: '600', marginBottom: '1rem', color: '#3a4664' }}>
              {t('panic.record_title')}
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '0.875rem', color: '#3a4664' }}>{t('panic.had_attack')}</span>
                <button
                  onClick={() => setHadAttack(!hadAttack)}
                  style={{
                    position: 'relative',
                    display: 'inline-flex',
                    height: '1.5rem',
                    width: '2.75rem',
                    alignItems: 'center',
                    borderRadius: '9999px',
                    transition: 'background-color 0.2s',
                    backgroundColor: hadAttack ? '#ff92c9' : '#D1D5DB',
                    border: 'none',
                    cursor: 'pointer'
                  }}
                >
                  <span
                    style={{
                      display: 'inline-block',
                      height: '1rem',
                      width: '1rem',
                      transform: `translateX(${hadAttack ? '1.5rem' : '0.25rem'})`,
                      borderRadius: '9999px',
                      backgroundColor: 'white',
                      transition: 'transform 0.2s'
                    }}
                  />
                </button>
              </div>
              {hadAttack && (
                <>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <label style={{ fontSize: '0.875rem', color: '#3a4664' }}>
                      {t('panic.strength')}: {attackStrength}
                    </label>
                    <input
                      type="range"
                      min="1"
                      max="5"
                      value={attackStrength}
                      onChange={(e) => setAttackStrength(parseInt(e.target.value))}
                      style={{
                        width: '100%',
                        height: '0.5rem',
                        backgroundColor: '#E5E7EB',
                        borderRadius: '0.5rem',
                        outline: 'none',
                        cursor: 'pointer',
                        accentColor: 'rgb(136, 166, 218)'
                      }}
                    />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '0.875rem', color: '#3a4664' }}>{t('panic.took_medication')}</span>
                    <button
                      onClick={() => setTookMedication(!tookMedication)}
                      style={{
                        position: 'relative',
                        display: 'inline-flex',
                        height: '1.5rem',
                        width: '2.75rem',
                        alignItems: 'center',
                        borderRadius: '9999px',
                        transition: 'background-color 0.2s',
                            backgroundColor: tookMedication ? '#ff92c9' : '#D1D5DB',
                        border: 'none',
                        cursor: 'pointer'
                      }}
                    >
                      <span
                        style={{
                          display: 'inline-block',
                          height: '1rem',
                          width: '1rem',
                          transform: `translateX(${tookMedication ? '1.5rem' : '0.25rem'})`,
                          borderRadius: '9999px',
                          backgroundColor: 'white',
                          transition: 'transform 0.2s'
                        }}
                      />
                    </button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <label style={{ fontSize: '0.875rem', color: '#3a4664' }}>{t('panic.recovery_time')}</label>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <input
                              type="number"
                      value={recoveryTime}
                      onChange={(e) => setRecoveryTime(parseInt(e.target.value))}
                      style={{
                        padding: '0.5rem',
                        borderRadius: '0.5rem',
                        border: '1px solid #D1D5DB',
                        backgroundColor: 'white',
                        fontSize: '0.875rem',
                                width: '5rem'
                      }}
                            />
                            <span style={{ fontSize: '0.875rem', color: '#3a4664' }}>{t('panic.minutes')}</span>
                          </div>
                  </div>
                </>
              )}
              <button
                onClick={handleSavePanicLog}
                style={{
                  width: '100%',
                  marginTop: '1rem',
                  padding: '0.75rem 1rem',
                  backgroundColor: 'rgb(136, 166, 218)',
                  color: 'white',
                  fontWeight: '600',
                  borderRadius: '0.5rem',
                  border: 'none',
                  cursor: 'pointer',
                        transition: 'background-color 0.2s'
                }}
                      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'rgb(120, 150, 200)'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'rgb(136, 166, 218)'; }}
              >
                {t('log.save')}
              </button>
          </div>
        </div>
            </div>
          </motion.div>
      </main>
      </div>
    </>
  )
}


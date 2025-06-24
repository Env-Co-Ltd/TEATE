'use client'

import { useState, useEffect, useRef } from 'react'
import { Play, Pause, RotateCcw, Volume2, VolumeX, Music, Volume1, Volume, ArrowDown } from 'lucide-react'
import { useLanguage } from '../providers/LanguageProvider'
import { useSupabase } from '../providers/SupabaseProvider'
import { Header } from '../components/Header'
import BreathingCircle from '../components/BreathingCircle'
import { BackButton } from '../components/BackButton'
import { motion, useScroll, useSpring } from "framer-motion"

// Web Audio API用の変数
let audioCtx: AudioContext | null = null;
let beepBuffer: AudioBuffer | null = null;
let switchBuffer: AudioBuffer | null = null;
let beepGain: GainNode | null = null;
let switchGain: GainNode | null = null;

export default function CalmModePage() {
  const { t, language } = useLanguage()
  const { supabase, user } = useSupabase()

  useEffect(() => {
    console.log('Current language in CalmModePage:', language);
  }, [language]);

  const [isActive, setIsActive] = useState(false)
  const [cycle, setCycle] = useState(0)
  const [totalTime, setTotalTime] = useState(0)
  const [breathingPhase, setBreathingPhase] = useState<'initial' | 'inhale' | 'hold' | 'exhale' | 'pause'>('initial');
  
  // 音楽コントロール用の状態
  const [countSoundLevel, setCountSoundLevel] = useState(1) // 0: 無音, 1: 小, 2: 中, 3: 大
  const [bgmEnabled, setBgmEnabled] = useState(false)
  const [selectedBgm, setSelectedBgm] = useState('1')
  const [bgmVolume, setBgmVolume] = useState(0.5)
  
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
  const cycleIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const audioBeepRef = useRef<HTMLAudioElement | null>(null);
  const audioSwitchRef = useRef<HTMLAudioElement | null>(null);
  const bgmRef = useRef<HTMLAudioElement | null>(null);
  
  // 音声再生の状態管理
  const [isAudioInitialized, setIsAudioInitialized] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);

  // 音声プール（モバイル対応）
  const audioPool = useRef<HTMLAudioElement[]>([]);
  const switchAudioPool = useRef<HTMLAudioElement[]>([]);
  const poolIndex = useRef(0);
  const switchPoolIndex = useRef(0);
  const lastPlayTime = useRef(0);

  // 追加: useRefで経過秒数・前回の秒数を管理
  const animationStartTime = useRef<number | null>(null);
  const prevElapsedSeconds = useRef<number>(0);
  const animationFrameRef = useRef<number | null>(null);

  const PHASE_SEQUENCE = ['inhale', 'hold', 'exhale', 'pause'] as const;
  const DURATION = { inhale: 5, hold: 5, exhale: 6, pause: 1 };
  const PHASE_TOTAL = PHASE_SEQUENCE.map(phase => DURATION[phase]);
  const CYCLE_LENGTH = PHASE_TOTAL.reduce((a, b) => a + b, 0);
  const phaseCount = PHASE_SEQUENCE.length;

  // カウント音の音量を設定
  const getCountVolume = () => {
    switch (countSoundLevel) {
      case 0: return 0
      case 1: return 0.3
      case 2: return 0.6
      case 3: return 1.0
      default: return 0.3
    }
  }

  // カウント音のアイコンを取得
  const getCountIcon = () => {
    switch (countSoundLevel) {
      case 0: return VolumeX
      case 1: return Volume
      case 2: return Volume1
      case 3: return Volume2
      default: return Volume
    }
  }

  // カウント音レベルを切り替え
  const toggleCountSoundLevel = () => {
    setCountSoundLevel((prev) => (prev + 1) % 4);
  }

  // Web Audio APIの初期化
  const initWebAudio = async () => {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (!beepBuffer) {
      const res = await fetch('/beep-313342.mp3');
      const buf = await res.arrayBuffer();
      beepBuffer = await audioCtx.decodeAudioData(buf);
    }
    if (!switchBuffer) {
      const res = await fetch('/beep-329314.mp3');
      const buf = await res.arrayBuffer();
      switchBuffer = await audioCtx.decodeAudioData(buf);
    }
    if (!beepGain) {
      beepGain = audioCtx.createGain();
      beepGain.connect(audioCtx.destination);
    }
    if (!switchGain) {
      switchGain = audioCtx.createGain();
      switchGain.connect(audioCtx.destination);
    }
  };

  // カウント音の音量をWeb Audio APIにも反映
  useEffect(() => {
    if (beepGain) beepGain.gain.value = getCountVolume();
  }, [countSoundLevel]);

  // Web Audio APIでbeep音再生
  const playBeepWebAudio = () => {
    if (!audioCtx || !beepBuffer || !beepGain) return;
    const src = audioCtx.createBufferSource();
    src.buffer = beepBuffer;
    src.connect(beepGain);
    src.start();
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
  const playSoundSafely = async (_audioRef: any, soundType: 'beep' | 'switch') => {
    await initWebAudio();
    if (soundType === 'beep') playBeepWebAudio();
    if (soundType === 'switch') playSwitchWebAudio();
  };

  // 音声ファイルを初期化する関数（モバイル対応版）
  const initializeAudio = async () => {
    try {
      // 既存の音声をクリーンアップ
      if (audioBeepRef.current) {
        audioBeepRef.current.pause();
        audioBeepRef.current = null;
      }
      if (audioSwitchRef.current) {
        audioSwitchRef.current.pause();
        audioSwitchRef.current = null;
      }
      if (bgmRef.current) {
        bgmRef.current.pause();
        bgmRef.current = null;
      }

      // 音声プールをクリア
      audioPool.current.forEach(audio => {
        audio.pause();
        audio.src = '';
      });
      audioPool.current = [];
      poolIndex.current = 0;

      switchAudioPool.current.forEach(audio => {
        audio.pause();
        audio.src = '';
      });
      switchAudioPool.current = [];
      switchPoolIndex.current = 0;

      // 音声プールを作成（ビープ音用に複数のインスタンス）
      const poolSize = 5; // モバイルでは複数の音声インスタンスを用意
      for (let i = 0; i < poolSize; i++) {
        const audio = new Audio('/beep-313342.mp3');
        audio.preload = 'auto';
        audio.volume = getCountVolume();
        audioPool.current.push(audio);
      }

      // 切り替え音用の音声プールを作成
      const switchPoolSize = 3; // 切り替え音は少なめで十分
      for (let i = 0; i < switchPoolSize; i++) {
        const audio = new Audio('/beep-329314.mp3');
        audio.preload = 'auto';
        audio.volume = getCountVolume();
        switchAudioPool.current.push(audio);
      }

      // BGMの設定
      bgmRef.current = new Audio(`/${selectedBgm}.mp3`);
      bgmRef.current.loop = true;
      bgmRef.current.volume = bgmVolume;
      bgmRef.current.preload = 'auto';
      
      // 音声の読み込みを待つ（タイムアウト付き）
      const loadPromises = [
        ...audioPool.current.map(audio => 
          new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
              reject(new Error('Audio load timeout'));
            }, 5000); // 5秒タイムアウト
            
            audio.addEventListener('canplaythrough', () => {
              clearTimeout(timeout);
              resolve(true);
            });
            audio.addEventListener('error', (e) => {
              clearTimeout(timeout);
              reject(e);
            });
            audio.load();
          })
        ),
        ...switchAudioPool.current.map(audio => 
          new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
              reject(new Error('Switch audio load timeout'));
            }, 5000);
            
            audio.addEventListener('canplaythrough', () => {
              clearTimeout(timeout);
              resolve(true);
            });
            audio.addEventListener('error', (e) => {
              clearTimeout(timeout);
              reject(e);
            });
            audio.load();
          })
        )
      ];
      
      await Promise.all(loadPromises);
      
      setIsAudioInitialized(true);
      setAudioError(null);
    } catch (error) {
      console.error('Failed to initialize audio:', error);
      setAudioError('音声ファイルの初期化に失敗しました');
      setIsAudioInitialized(false);
    }
  };

  useEffect(() => {
    // コンポーネントマウント時に音声を初期化
    initializeAudio();

    return () => {
      // クリーンアップ
      if (totalTimeIntervalRef.current) clearInterval(totalTimeIntervalRef.current);
      if (cycleIntervalRef.current) clearInterval(cycleIntervalRef.current);
      
      // 音声プールをクリーンアップ
      audioPool.current.forEach(audio => {
        audio.pause();
        audio.src = '';
      });
      audioPool.current = [];
      
      // 切り替え音プールをクリーンアップ
      switchAudioPool.current.forEach(audio => {
        audio.pause();
        audio.src = '';
      });
      switchAudioPool.current = [];
      
      if (bgmRef.current) {
        bgmRef.current.pause();
        bgmRef.current = null;
      }
    }
  }, []);

  // カウント音レベルが変更された時の処理
  useEffect(() => {
    // 音声プールの音量を更新
    audioPool.current.forEach(audio => {
      audio.volume = getCountVolume();
    });
    
    // 切り替え音プールの音量を更新
    switchAudioPool.current.forEach(audio => {
      audio.volume = getCountVolume();
    });
  }, [countSoundLevel]);

  // BGM選択が変更された時の処理
  useEffect(() => {
    if (bgmRef.current && isAudioInitialized) {
      const wasPlaying = !bgmRef.current.paused;
      bgmRef.current.src = `/${selectedBgm}.mp3`;
      bgmRef.current.volume = bgmVolume;
      bgmRef.current.loop = true;
      
      if (wasPlaying && bgmEnabled) {
        bgmRef.current.play().catch(e => {
          console.error('BGM play error after selection:', e);
        });
      }
    }
  }, [selectedBgm, isAudioInitialized]);

  // BGM音量が変更された時の処理
  useEffect(() => {
    if (bgmRef.current) {
      bgmRef.current.volume = bgmVolume;
    }
  }, [bgmVolume]);

  // BGM再生/停止の処理
  useEffect(() => {
    if (bgmRef.current && isAudioInitialized) {
      if (bgmEnabled) {
        bgmRef.current.play().catch(e => {
          console.error('BGM play error:', e);
          if (e.name === 'NotAllowedError') {
            setAudioError('BGMの自動再生がブロックされました。ユーザーの操作が必要です。');
          }
        });
      } else {
        bgmRef.current.pause();
      }
    }
  }, [bgmEnabled, isAudioInitialized]);

  // 追加: 正確な1秒単位アニメーション進行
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
    const phaseElapsed = cycleElapsed - acc;
    const phaseRemaining = PHASE_TOTAL[phaseIndex] - phaseElapsed;

    // フェーズ切り替え時の音
    if (prevElapsedSeconds.current !== elapsed) {
      // フェーズが変わった瞬間
      const prevCycleElapsed = prevElapsedSeconds.current % CYCLE_LENGTH;
      let prevAcc = 0, prevPhaseIndex = 0;
      for (; prevPhaseIndex < phaseCount; prevPhaseIndex++) {
        if (prevCycleElapsed < prevAcc + PHASE_TOTAL[prevPhaseIndex]) break;
        prevAcc += PHASE_TOTAL[prevPhaseIndex];
      }
      if (phaseIndex !== prevPhaseIndex && getCountVolume() > 0 && isAudioInitialized && currentPhase !== 'pause') {
        playSoundSafely(null, 'switch');
      }
      // beep音はpause以外のフェーズで毎秒
      if (getCountVolume() > 0 && isAudioInitialized && currentPhase !== 'pause') {
        playSoundSafely(null, 'beep');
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
      prevElapsedSeconds.current = totalTime;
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
        })
        .select();

      if (error) {
        console.error('Supabase insert error object:', error);
        throw error;
      }

    } catch (error: any) {
      console.error('Error saving breathing session:', error.message || error);
    }
  }

  // ローカルストレージに発作記録を保存する関数
  const saveToLocalStorage = (logData: any) => {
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
  const syncLocalDataToSupabase = async () => {
    if (!user) return;

    try {
      const localLogs = JSON.parse(localStorage.getItem('panic_attack_logs') || '[]');
      const unsyncedLogs = localLogs.filter((log: any) => log.is_local);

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
          const updatedLogs = localLogs.filter((l: any) => l.id !== log.id);
          localStorage.setItem('panic_attack_logs', JSON.stringify(updatedLogs));
        } else {
          console.error('Error syncing log:', log.id, error);
        }
      }
    } catch (error) {
      console.error('Error syncing local data:', error);
    }
  };

  // ユーザーのログイン状態が変わった時にローカルデータを同期
  useEffect(() => {
    if (user) {
      syncLocalDataToSupabase();
    }
  }, [user]);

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
    } catch (error: any) {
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
    setIsActive(false)
    stopBreathingSession()
    setCycle(0)
    setTotalTime(0)
    setBreathingPhase('initial')
    setRecoveryTime(15)
  }

  // isActiveの状態変化を追跡
  useEffect(() => {
  }, [isActive]);

  // breathingPhaseの状態変化を追跡
  useEffect(() => {
  }, [breathingPhase]);

  return (
    <>
      <motion.div className="fixed top-0 left-0 right-0 h-1 bg-primary z-50" style={{ scaleX }} />
      <div className="bg-gradient-to-br from-[#dce6f2] via-[#f9eef2] to-[#e8f3f8] text-text min-h-screen">
      <Header />
      <div className="fixed top-28 left-4 z-40">
        <BackButton />
      </div>
        <main>
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="min-h-screen flex flex-col items-center justify-center p-4 pb-10">
            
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
                <span className="text-sm">音声を初期化中...</span>
              </div>
            )}
            
            <div className="relative w-full max-w-4xl mx-auto flex flex-col md:flex-row items-start justify-center gap-8 md:gap-16">
              {/* 左：アニメーション */}
              <div className="w-full md:w-1/2 flex flex-col items-center">
                <div className="w-full flex justify-center items-center mb-4" style={{ minHeight: '96px', paddingLeft: '4rem' }}>
                  <div className="flex items-center">
                      {/* Speech bubble */}
                      <div className="relative bg-primary text-text py-3 px-6 rounded-xl shadow-md">
                          <p className="text-xl md:text-2xl font-medium">
            {t('breathing.instruction_calm')}
          </p>
                          <div 
                            className="absolute left-full top-1/2 w-0 h-0 border-solid border-t-transparent border-b-transparent border-l-primary"
                            style={{
                              transform: 'translateY(-50%)',
                              borderTopWidth: '15px',
                              borderBottomWidth: '15px',
                              borderLeftWidth: '15px',
                            }}
                          />
                      </div>
                      {/* Rabbit */}
                      <div
                          className="w-20 h-20 md:w-24 md:h-24 rounded-full flex items-center justify-center shadow-lg ml-5"
                          style={{ background: 'linear-gradient(to top left, rgb(98, 104, 128), rgb(151, 169, 171))' }}
                      >
                          <img
                              src="/calm-rabbit.png"
                              alt="Calm Rabbit"
                              className="w-16 h-16 md:w-20 md:h-20"
                              style={{ objectFit: 'contain' }}
                          />
                      </div>
                  </div>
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
                          console.log('Play button clicked'); // デバッグログ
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
                          console.log('Pause button clicked'); // デバッグログ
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
                <div className="flex justify-around items-center w-full max-w-xs mx-auto my-2 p-2 bg-white/50 rounded-full shadow-inner">
                  <button
                    onClick={handleReset}
                    className="p-2 rounded-full text-gray-600 hover:bg-white/80 disabled:opacity-50 transition"
                    aria-label="リセット"
                    disabled={!isActive && totalTime === 0}
                  >
                    <RotateCcw size={20} />
                  </button>
                  <div className="text-center">
                    <span className="text-xl text-gray-800 font-bold">
                      {cycle}
                    </span>
                    <p className="text-[10px] text-gray-600 mt-0.5">
                      {t('breathing.cycles')}
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-xl font-bold tabular-nums text-gray-800">
                      {String(Math.floor(totalTime / 60)).padStart(2, '0')}:
                      {String(totalTime % 60).padStart(2, '0')}
                    </p>
                    <p className="text-[10px] text-gray-600 mt-0.5">{t('breathing.total_time')}</p>
                  </div>
                </div>
              </div>
              {/* 右：サウンド設定＋発作記録 */}
              <div className="w-full md:w-1/2 flex flex-col items-center gap-6 md:mt-24">
                {/* サウンド設定 */}
                <div style={{ width: '100%', maxWidth: '320px', padding: '1.5rem', backgroundColor: 'white', borderRadius: '0.75rem', boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)', border: '1px solid #E5E7EB' }}>
                  <h3 style={{ fontSize: '0.875rem', fontWeight: '600', marginBottom: '0.75rem', color: '#3a4664', textAlign: 'center' }}>
                    {t('music.settings')}
                  </h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{ fontSize: '0.75rem', color: '#3a4664' }}>{t('music.count_sound')}</span>
                      <button
                        onClick={toggleCountSoundLevel}
                        style={{
                          padding: '0.375rem',
                          borderRadius: '0.375rem',
                          backgroundColor: getCountVolume() > 0 ? 'rgb(136, 166, 218)' : '#E5E7EB',
                          color: getCountVolume() > 0 ? 'white' : '#3a4664',
                          border: 'none',
                          cursor: 'pointer'
                        }}
                      >
                        {(() => {
                          const IconComponent = getCountIcon();
                          return <IconComponent size={14} />;
                        })()}
                      </button>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{ fontSize: '0.75rem', color: '#3a4664' }}>{t('music.bgm')}</span>
                      <select
                        value={selectedBgm}
                        onChange={(e) => setSelectedBgm(e.target.value)}
                        style={{
                          padding: '0.375rem',
                          borderRadius: '0.375rem',
                          border: '1px solid #D1D5DB',
                          backgroundColor: 'white',
                          fontSize: '0.75rem',
                          width: '4rem',
                          color: '#3a4664'
                        }}
                      >
                        <option value="1">1</option>
                        <option value="2">2</option>
                      </select>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{ fontSize: '0.75rem', color: '#3a4664' }}>{t('music.play')}</span>
                      <button
                        onClick={() => setBgmEnabled(!bgmEnabled)}
                        style={{
                          padding: '0.375rem',
                          borderRadius: '0.375rem',
                          backgroundColor: bgmEnabled ? '#E5E7EB' : 'rgb(136, 166, 218)',
                          color: bgmEnabled ? '#3a4664' : 'white',
                          border: 'none',
                          cursor: 'pointer'
                        }}
                      >
                        {bgmEnabled ? <Pause size={14} /> : <Play size={14} />}
                      </button>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1, minWidth: '120px' }}>
                      <Music size={14} />
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.1"
                        value={bgmVolume}
                        onChange={(e) => setBgmVolume(parseFloat(e.target.value))}
                        style={{
                          flex: 1,
                          height: '0.375rem',
                          borderRadius: '0.25rem',
                          background: '#E5E7EB',
                          outline: 'none',
                          cursor: 'pointer',
                          accentColor: 'rgb(136, 166, 218)'
                        }}
                      />
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'center', marginTop: '0.75rem' }}>
                    <button
                      onClick={async () => {
                        setAudioError(null);
                        setIsAudioInitialized(false);
                        await initializeAudio();
                      }}
                      style={{
                        padding: '0.5rem 1rem',
                        borderRadius: '0.375rem',
                        backgroundColor: '#6B7280',
                        color: 'white',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: '0.75rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.25rem'
                      }}
                    >
                      <RotateCcw size={12} />
                      音声をリセット
                    </button>
                  </div>
                </div>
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
                          backgroundColor: hadAttack ? 'rgb(236, 72, 153)' : '#D1D5DB',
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
                              backgroundColor: tookMedication ? 'rgb(236, 72, 153)' : '#D1D5DB',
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
            </div>
          </motion.div>
        </main>
      </div>
    </>
  )
}

function Controls({ isActive, onStart, onStop, onReset, t, onSavePanicLog }: any) {
  return (
    <div className="flex flex-col items-center gap-6 mt-8">
      <div className="flex gap-4">
        {!isActive ? (
          <button
            onClick={onStart}
            className="w-20 h-20 bg-green-500 text-white rounded-full flex items-center justify-center shadow-lg hover:bg-green-600 transition-colors"
          >
            <Play size={36} />
          </button>
        ) : (
          <button
            onClick={onStop}
            className="w-20 h-20 bg-red-500 text-white rounded-full flex items-center justify-center shadow-lg hover:bg-red-600 transition-colors"
          >
            <Pause size={36} />
          </button>
        )}
        <button
          onClick={onReset}
          className="w-20 h-20 bg-gray-500 text-white rounded-full flex items-center justify-center shadow-lg hover:bg-gray-600 transition-colors"
        >
          <RotateCcw size={32} />
        </button>
      </div>
      <button
        onClick={onSavePanicLog}
        className="mt-4 px-6 py-3 bg-blue-500 text-white rounded-lg shadow-md hover:bg-blue-600 transition-colors"
      >
        {t('calm.save_panic_log')}
      </button>
    </div>
  )
}


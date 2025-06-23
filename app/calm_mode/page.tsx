'use client'

import { useState, useEffect, useRef } from 'react'
import { Play, Pause, RotateCcw, Volume2, VolumeX, Music, Volume1, Volume, ArrowDown } from 'lucide-react'
import { useLanguage } from '../providers/LanguageProvider'
import { useSupabase } from '../providers/SupabaseProvider'
import { Header } from '../components/Header'
import BreathingCircle from '../components/BreathingCircle'
import { BackButton } from '../components/BackButton'
import { motion, useScroll, useSpring } from "framer-motion"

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
    // 現在の音声の再生位置を保存
    const currentBeepTime = audioBeepRef.current?.currentTime || 0;
    const currentSwitchTime = audioSwitchRef.current?.currentTime || 0;
    
    setCountSoundLevel((prev) => (prev + 1) % 4);
    
    // 音声の再生位置を復元（次のフレームで実行）
    setTimeout(() => {
      if (audioBeepRef.current) {
        audioBeepRef.current.currentTime = currentBeepTime;
      }
      if (audioSwitchRef.current) {
        audioSwitchRef.current.currentTime = currentSwitchTime;
      }
    }, 0);
  }

  // 音声再生のヘルパー関数
  const playSound = async (audioRef: React.MutableRefObject<HTMLAudioElement | null>) => {
    if (!audioRef.current) return;
    
    try {
      // 音声が既に再生中の場合は、現在の位置から再生を継続
      if (!audioRef.current.paused) {
        return;
      }
      
      // 新しい音声の場合は最初から再生
      audioRef.current.currentTime = 0;
      await audioRef.current.play();
    } catch (error) {
      console.error('Audio play error:', error);
    }
  };

  useEffect(() => {
    // 音声ファイルの初期化を遅延させる
    const initializeAudio = () => {
      if (!audioBeepRef.current) {
        audioBeepRef.current = new Audio('/beep-313342.mp3');
      }
      if (!audioSwitchRef.current) {
        audioSwitchRef.current = new Audio('/beep-329314.mp3');
      }
      if (!bgmRef.current) {
        bgmRef.current = new Audio(`/${selectedBgm}.mp3`);
        bgmRef.current.loop = true;
      }
      
      // 音量を設定
      if (audioSwitchRef.current) {
        audioSwitchRef.current.volume = getCountVolume();
      }
      if (bgmRef.current) {
        bgmRef.current.volume = bgmVolume;
      }
    };

    // コンポーネントマウント時に音声を初期化
    initializeAudio();

    return () => {
        if (totalTimeIntervalRef.current) clearInterval(totalTimeIntervalRef.current);
        if (cycleIntervalRef.current) clearInterval(cycleIntervalRef.current);
    }
  }, []);

  // カウント音レベルが変更された時の処理
  useEffect(() => {
    if (audioBeepRef.current) {
      audioBeepRef.current.volume = getCountVolume();
    }
    if (audioSwitchRef.current) {
      audioSwitchRef.current.volume = getCountVolume();
    }
  }, [countSoundLevel]);

  // BGM選択が変更された時の処理
  useEffect(() => {
    if (bgmRef.current) {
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
  }, [selectedBgm]);

  // BGM音量が変更された時の処理
  useEffect(() => {
    if (bgmRef.current) {
      bgmRef.current.volume = bgmVolume;
    }
  }, [bgmVolume]);

  // BGM再生/停止の処理
  useEffect(() => {
    if (bgmRef.current) {
      if (bgmEnabled) {
        bgmRef.current.play().catch(e => {
          console.error('BGM play error:', e);
          // 自動再生が拒否された場合、ユーザーに通知
          if (e.name === 'NotAllowedError') {
            // console.log('BGM autoplay was blocked. User interaction required.');
          }
        });
      } else {
        bgmRef.current.pause();
      }
    }
  }, [bgmEnabled]);

  useEffect(() => {
    if (!isActive) {
      if (cycleIntervalRef.current) clearInterval(cycleIntervalRef.current);
      // 停止時のみinitialに設定
      setBreathingPhase('initial');
      return;
    }

    const DURATION = { inhale: 5, hold: 5, exhale: 6, pause: 1 };
    const PHASE_SEQUENCE: ('inhale' | 'hold' | 'exhale' | 'pause')[] = ['inhale', 'hold', 'exhale', 'pause'];
    
    let phaseIndex = 0;
    let countdown = DURATION[PHASE_SEQUENCE[phaseIndex]];
    
    const newPhase = PHASE_SEQUENCE[phaseIndex];
    // console.log('Setting breathing phase:', newPhase); // デバッグログ
    setBreathingPhase(newPhase);
    
    // フェーズ開始時に音を再生（pauseフェーズでは音を鳴らさない）
    if (getCountVolume() > 0 && newPhase !== 'pause') {
      playSound(audioBeepRef);
    }

    cycleIntervalRef.current = setInterval(() => {
        countdown--;

        if (countdown >= 1) {
            // カウントダウン中は通常のビープ音（pauseフェーズでは音を鳴らさない）
            if (getCountVolume() > 0 && PHASE_SEQUENCE[phaseIndex] !== 'pause') {
              playSound(audioBeepRef);
            }
        } else {
            // フェーズ終了時
            phaseIndex = (phaseIndex + 1) % PHASE_SEQUENCE.length;
            const newPhase = PHASE_SEQUENCE[phaseIndex];
            
            if (newPhase === 'inhale') {
                setCycle(c => c + 1);
            }

            // console.log('Changing breathing phase to:', newPhase); // デバッグログ
            setBreathingPhase(newPhase);
            countdown = DURATION[newPhase];
            
            // フェーズ切り替え時に切り替え音を再生（pauseフェーズでは音を鳴らさない）
            if (getCountVolume() > 0 && newPhase !== 'pause') {
              playSound(audioSwitchRef);
            }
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

  const handleStart = async () => {
    // console.log('handleStart called'); // デバッグログ
    setIsActive(true)
    startBreathingSession()
    await saveBreathingSession()
  }

  const handleStop = async () => {
    // console.log('handleStop called'); // デバッグログ
    setIsActive(false)
    stopBreathingSession()
    await saveBreathingSession()
  }

  const saveBreathingSession = async () => {
    if (totalTime === 0) return

    if (!user) {
      // console.log('User not logged in. Skipping save to Supabase.');
      // ここにローカルストレージに保存するロジックなどを追加できます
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

      // console.log('Breathing session saved successfully:', data);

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
      // console.log('Saved to localStorage:', newLog);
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

      // console.log('Syncing local data to Supabase:', unsyncedLogs);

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
          // console.log('Synced log:', log.id);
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
    // console.log('handleSavePanicLog called'); // デバッグログ
    // console.log('user:', user); // デバッグログ
    
    // 保存するデータを準備
    const logData = {
      had_attack: hadAttack,
      attack_strength: hadAttack ? attackStrength : null,
      took_medication: hadAttack ? tookMedication : null,
      recovery_time: hadAttack ? recoveryTime : null,
    };

    // console.log('logData to save:', logData); // デバッグログ

    // ユーザーがログインしていない場合、またはSupabaseの環境変数が設定されていない場合はローカルストレージに保存
    if (!user || !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      // console.log('No user or Supabase config, saving to localStorage'); // デバッグログ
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
      // console.log('Attempting to save to Supabase with data:', {
      //   user_id: user.id,
      //   ...logData
      // });
      
      const { error } = await supabase.from('panic_attack_logs').insert({
        user_id: user.id,
        ...logData
      });

      // console.log('Supabase response error:', error);
      // console.log('Supabase error details:', {
      //   message: error?.message,
      //   details: error?.details,
      //   hint: error?.hint,
      //   code: error?.code
      // });

      if (error) {
        console.error('Error saving panic attack log:', error);
        // Supabaseでの保存に失敗した場合、ローカルストレージに保存
        // console.log('Supabase save failed, falling back to localStorage');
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
        // console.log('Successfully saved panic attack log');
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
      // console.log('Exception occurred, falling back to localStorage');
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
    // console.log('handleReset called'); // デバッグログ
    setIsActive(false)
    stopBreathingSession()
    setCycle(0)
    setTotalTime(0)
    setBreathingPhase('initial')
    setRecoveryTime(15)
  }

  // isActiveの状態変化を追跡
  useEffect(() => {
    // console.log('isActive changed to:', isActive);
  }, [isActive]);

  // breathingPhaseの状態変化を追跡
  useEffect(() => {
    // console.log('breathingPhase changed to:', breathingPhase);
  }, [breathingPhase]);

  return (
    <>
      <motion.div className="fixed top-0 left-0 right-0 h-1 bg-primary z-50" style={{ scaleX }} />
      <div className="bg-gradient-to-br from-[#dce6f2] via-[#f9eef2] to-[#e8f3f8] text-text min-h-screen">
      <Header />
        <main>
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="min-h-screen flex flex-col items-center justify-center p-4 pb-10">
            
            {/* モバイル用の戻るボタン */}
            <div className="md:hidden absolute top-20 left-4 z-20">
              <BackButton />
            </div>

            <div className="relative w-full max-w-4xl mx-auto flex flex-col md:flex-row items-center justify-center gap-8 md:gap-16">
              {/* PC用の戻るボタン */}
              <div className="absolute top-1/2 -translate-y-1/2 -left-16 hidden md:block z-50">
                <BackButton />
              </div>
              {/* 左側: 呼吸サークル */}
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
          
          {/* アニメーションと再生ボタンのコンテナ */}
                <div style={{ position: 'relative', display: 'inline-block', marginBottom: '0' }}>
            <BreathingCircle breathingState={breathingPhase} />
            
            {/* 再生ボタン */}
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

          {/* リセット、クール数、タイマー */}
                <div className="flex justify-around items-center w-full max-w-xs mx-auto my-2 p-2 bg-white/50 rounded-full shadow-inner">
            {/* リセットボタン */}
            <button
              onClick={handleReset}
                    className="p-2 rounded-full text-gray-600 hover:bg-white/80 disabled:opacity-50 transition"
              aria-label="リセット"
              disabled={!isActive && totalTime === 0}
            >
                    <RotateCcw size={20} />
            </button>

            {/* クール数表示 */}
                  <div className="text-center">
                    <span className="text-xl text-gray-800 font-bold">
                {cycle}
              </span>
                    <p className="text-[10px] text-gray-600 mt-0.5">
                {t('breathing.cycles')}
              </p>
            </div>

            {/* タイマー */}
                  <div className="text-center">
                    <p className="text-xl font-bold tabular-nums text-gray-800">
                {String(Math.floor(totalTime / 60)).padStart(2, '0')}:
                {String(totalTime % 60).padStart(2, '0')}
              </p>
                    <p className="text-[10px] text-gray-600 mt-0.5">{t('breathing.total_time')}</p>
            </div>
          </div>

          {/* 音楽コントロール */}
          <div style={{ 
                  marginBottom: '0', 
            padding: '1rem', 
            backgroundColor: 'white', 
            borderRadius: '0.75rem', 
            boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',
                  border: '1px solid #E5E7EB',
                  width: '100%',
                  maxWidth: '320px',
          }}>
                  <h3 style={{ fontSize: '0.875rem', fontWeight: '600', marginBottom: '0.75rem', color: '#3a4664', textAlign: 'center' }}>
              {t('music.settings')}
            </h3>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              {/* カウント音のレベル */}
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

              {/* BGM選択 */}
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

              {/* BGM再生/停止 */}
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

              {/* BGM音量 */}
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
            </div>
          </div>

              {/* 右側：発作記録 */}
              <div className="w-full md:w-1/2 flex flex-col items-center justify-center">
          <div style={{ 
                  width: '100%',
                  maxWidth: '320px',
                  padding: '1.5rem', 
            backgroundColor: 'white', 
            borderRadius: '0.75rem', 
            boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',
            border: '1px solid #E5E7EB'
          }}>
            <h3 style={{ fontSize: '0.875rem', fontWeight: '600', marginBottom: '1rem', color: '#3a4664' }}>
              {t('panic.record_title')}
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {/* 発作の有無 */}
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
                  {/* 発作の強さ */}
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

                  {/* 服薬の有無 */}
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

                  {/* 回復時間 */}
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
              
              {/* 記録ボタン */}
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
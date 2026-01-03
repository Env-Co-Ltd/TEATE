'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { Play, Pause, RotateCcw } from 'lucide-react'
import { useLanguage } from '../../providers/LanguageProvider'
import { Header } from '../../components/layout/Header'
import BreathingCircle from '../../components/features/BreathingCircle'
import { motion, useScroll, useSpring } from "framer-motion"
import SoundSettingsPanel from '../../components/features/SoundSettingsPanel'
import { useBgmPlayer } from '../../hooks/useBgmPlayer'
import { useRouter } from 'next/navigation'
import { db } from '@/lib/db'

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
  const router = useRouter()

  useEffect(() => {
    console.log('Current language in CalmModePage:', language);
  }, [language]);

  const [isActive, setIsActive] = useState(false)
  const [cycle, setCycle] = useState(0)
  const [totalTime, setTotalTime] = useState(0)
  const [breathingPhase, setBreathingPhase] = useState<'initial' | 'inhale' | 'hold' | 'exhale' | 'pause'>('initial');

  const [countSoundLevel, setCountSoundLevel] = useState(1) // 0: ミュート, 1: オン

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
  const animationStartTime = useRef<number | null>(null);
  const prevElapsedSeconds = useRef<number>(0);
  const animationFrameRef = useRef<number | null>(null);

  const PHASE_SEQUENCE = ['inhale', 'hold', 'exhale', 'pause'] as const;
  const DURATION = { inhale: 4, hold: 4, exhale: 7, pause: 1 };
  const PHASE_TOTAL = PHASE_SEQUENCE.map(phase => DURATION[phase]);
  const CYCLE_LENGTH = PHASE_TOTAL.reduce((a, b) => a + b, 0);
  const phaseCount = PHASE_SEQUENCE.length;

  const activeBeepSources = useRef<AudioBufferSourceNode[]>([]);
  const [audioElements, setAudioElements] = useState<AudioElements>({});

  const getCountVolume = () => {
    return countSoundLevel === 0 ? 0 : 0.8;
  };

  const toggleCountSoundLevel = () => {
    setCountSoundLevel((prev) => (prev === 0 ? 1 : 0));
  };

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

  useEffect(() => {
    const newVolume = getCountVolume();
    if (beepGain) {
      beepGain.gain.value = newVolume;
    }
  }, [countSoundLevel]);

  const playBeepWebAudio = () => {
    if (!audioCtx || !beepBuffer || !beepGain) {
      return;
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    const src = audioCtx.createBufferSource();
    src.buffer = beepBuffer;
    src.connect(beepGain);
    src.start();
    activeBeepSources.current.push(src);
    src.onended = () => {
      activeBeepSources.current = activeBeepSources.current.filter(s => s !== src);
    };
  };

  const playSwitchWebAudio = () => {
    if (!audioCtx || !switchBuffer || !switchGain) return;
    const src = audioCtx.createBufferSource();
    src.buffer = switchBuffer;
    src.connect(switchGain);
    src.start();
  };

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
    initWebAudio();
    return () => {
      if (totalTimeIntervalRef.current) clearInterval(totalTimeIntervalRef.current);
      if (audioCtx && audioCtx.state !== 'closed') {
        try {
          audioCtx.close();
        } catch (error) {
          console.log('AudioContext already closed or closing');
        }
      }
    }
  }, []);

  useEffect(() => {
    return () => {
      stopBgm();
    };
  }, []);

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
  }, [countSoundLevel]);

  const runAccurateAnimation = () => {
    if (!isActive) return;
    if (animationStartTime.current === null) animationStartTime.current = Date.now() - totalTime * 1000;
    const now = Date.now();
    const elapsed = Math.floor((now - animationStartTime.current) / 1000);
    setTotalTime(elapsed);

    const cycleElapsed = elapsed % CYCLE_LENGTH;
    let acc = 0;
    let phaseIndex = 0;
    for (; phaseIndex < phaseCount; phaseIndex++) {
      if (cycleElapsed < acc + PHASE_TOTAL[phaseIndex]) break;
      acc += PHASE_TOTAL[phaseIndex];
    }
    const currentPhase = PHASE_SEQUENCE[phaseIndex];

    if (prevElapsedSeconds.current !== elapsed) {
      let prevPhaseIndex = 0;

      if (prevElapsedSeconds.current === -1) {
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
        if (
          phaseIndex !== prevPhaseIndex &&
          getCountVolume() > 0 &&
          isAudioInitialized &&
          (currentPhase === 'inhale' || currentPhase === 'hold' || currentPhase === 'exhale')
        ) {
          playSoundSafely(null, 'beep');
        }
      }
      if (currentPhase === 'inhale' && prevPhaseIndex === phaseCount - 1) {
        setCycle(c => c + 1);
      }
      setBreathingPhase(currentPhase);
    }
    prevElapsedSeconds.current = elapsed;
    animationFrameRef.current = requestAnimationFrame(runAccurateAnimation);
  };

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
    stopBgm()
    setCycle(0)
    setTotalTime(0)
    setBreathingPhase('initial')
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

    const today = new Date().toISOString().split('T')[0]
    const now = new Date().toISOString()

    try {
      await db.breathingSessions.add({
        duration: totalTime,
        date: today,
        cycles: cycle,
        activityType: 'meditation',
        created_at: now,
        is_local: true
      });

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('refreshLogData'));
      }

    } catch (error: unknown) {
      if (error instanceof Error) {
        console.error('Error saving breathing session:', error.message);
      } else {
        console.error('Error saving breathing session:', error);
      }
    }
  }

  const handleSavePanicLog = async () => {
    const logData = {
      had_attack: hadAttack,
      attack_strength: hadAttack ? attackStrength : undefined,
      took_medication: hadAttack ? tookMedication : undefined,
      recovery_time: hadAttack ? recoveryTime : undefined,
      date: new Date().toISOString().split('T')[0],
      time: new Date().toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' }),
      created_at: new Date().toISOString(),
      is_local: true
    };

    try {
      await db.panicAttackLogs.add(logData);

      alert(t('log.save_success'));
      setHadAttack(false);
      setAttackStrength(3);
      setTookMedication(false);
      setRecoveryTime(15);

    } catch (error: unknown) {
      console.error('Error saving panic attack log:', error);
      alert(t('error.save_failed'));
    }
  };

  const handleReset = () => {
    setTotalTime(0);
    setCycle(0);
    setBreathingPhase('initial');
    setIsActive(false);
    stopBgm();
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    animationStartTime.current = null;
    prevElapsedSeconds.current = -1;
  };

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

            {!isAudioInitialized && (
              <div className="fixed top-20 left-1/2 transform -translate-x-1/2 z-40 bg-blue-100 border border-blue-400 text-blue-700 px-4 py-2 rounded shadow-lg">
                <span className="text-sm">{t('audio.initializing')}</span>
              </div>
            )}

            <div className="w-full max-w-md mx-auto rounded-2xl overflow-hidden mb-8 md:mb-0 md:mr-8">
            </div>

            <div className="w-full md:w-[420px] max-w-[420px] mx-auto flex flex-col items-center">
              <div className="flex items-center mx-auto mt-[-8px] md:mt-8 mb-0 justify-start sm:justify-center" style={{ minHeight: '56px', paddingLeft: '0.5rem', maxWidth: '420px', paddingTop: 0 }}>
                <div className="flex items-center">
                  <div className="relative bg-primary text-text py-2 px-4 sm:py-3 sm:px-6 rounded-xl shadow-md min-h-[36px] max-w-[80vw] flex items-center">
                    <p className="text-base sm:text-xl md:text-2xl font-medium whitespace-nowrap overflow-hidden text-ellipsis">
                      {t('breathing.instruction_calm')}
                    </p>
                    <div
                      className="absolute left-full top-1/2 w-0 h-0 border-solid border-y-[10px] border-y-transparent border-l-[12px] border-l-primary sm:border-y-[15px] sm:border-l-[15px]"
                      style={{
                        transform: 'translateY(-50%)',
                      }}
                    />
                  </div>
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
            <div className="w-full md:w-[420px] flex flex-col items-center gap-6 md:mt-24 self-start">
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
                            accentColor: '#88a6da'
                          }}
                        />
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#6B7280' }}>
                          <span>{t('panic.weak')}</span>
                          <span>{t('panic.strong')}</span>
                        </div>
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
                            backgroundColor: tookMedication ? '#88a6da' : '#D1D5DB',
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
                        <label style={{ fontSize: '0.875rem', color: '#3a4664' }}>
                          {t('panic.recovery_time')}: {recoveryTime}{t('unit.minute')}
                        </label>
                        <input
                          type="range"
                          min="0"
                          max="60"
                          step="5"
                          value={recoveryTime}
                          onChange={(e) => setRecoveryTime(parseInt(e.target.value))}
                          style={{
                            width: '100%',
                            height: '0.5rem',
                            backgroundColor: '#E5E7EB',
                            borderRadius: '0.5rem',
                            outline: 'none',
                            cursor: 'pointer',
                            accentColor: '#88a6da'
                          }}
                        />
                      </div>
                    </>
                  )}

                  <button
                    onClick={handleSavePanicLog}
                    style={{
                      width: '100%',
                      backgroundColor: '#88a6da',
                      color: 'white',
                      paddingTop: '0.5rem',
                      paddingBottom: '0.5rem',
                      borderRadius: '0.5rem',
                      border: 'none',
                      cursor: 'pointer',
                      fontWeight: '500',
                      marginTop: '0.5rem'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#7896c8'}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#88a6da'}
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

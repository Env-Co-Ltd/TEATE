import { useState, useRef, useCallback, useEffect } from 'react'

interface BreathingConfig {
  inhale: number
  hold: number
  exhale: number
  pause: number
}

// Web Audio API用の変数
let audioCtx: AudioContext | null = null;
let beepBuffer: AudioBuffer | null = null;
let beepGain: GainNode | null = null;

export const useBreathingSession = (config: BreathingConfig) => {
  const [breathingPhase, setBreathingPhase] = useState<'initial' | 'inhale' | 'hold' | 'exhale' | 'pause'>('initial')
  const [isActive, setIsActive] = useState(false)
  const [cycle, setCycle] = useState(0)
  const [totalTime, setTotalTime] = useState(0)
  const [countSoundLevel, setCountSoundLevel] = useState(1) // 0: ミュート, 1: オン
  const intervalRef = useRef<NodeJS.Timeout | null>(null)
  const phaseTimeRef = useRef(0)
  const activeBeepSources = useRef<AudioBufferSourceNode[]>([]);

  // Web Audio APIの初期化
  const initWebAudio = async () => {
    if (audioCtx && beepBuffer) {
      return;
    }

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();

      const beepResponse = await fetch('/sound/beep-313342.mp3');
      const beepArrayBuffer = await beepResponse.arrayBuffer();
      beepBuffer = await audioCtx.decodeAudioData(beepArrayBuffer);

      beepGain = audioCtx.createGain();
      beepGain.connect(audioCtx.destination);
    } catch {
      console.error('Failed to initialize Web Audio');
    }
  };

  // カウント音の音量を取得
  const getCountVolume = () => (countSoundLevel === 0 ? 0 : 0.8);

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

  // カウント音再生
  const playSoundSafely = async () => {
    await initWebAudio();
    if (getCountVolume() > 0) {
      playBeepWebAudio();
    }
  };

  const startBreathingSession = useCallback(async () => {
    setIsActive(true)
    setBreathingPhase('inhale')
    phaseTimeRef.current = 0
    // 開始時にWeb Audio APIを初期化
    await initWebAudio();
    // 最初のフェーズ開始時に音を鳴らす
    if (countSoundLevel === 1) {
      // 少し遅延させて確実に音が鳴るように
      setTimeout(() => {
        playSoundSafely();
      }, 100);
    }
  }, [countSoundLevel])

  const stopBreathingSession = useCallback(() => {
    setIsActive(false)
    setBreathingPhase('initial')
    phaseTimeRef.current = 0
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }, [])

  const resetBreathingSession = useCallback(() => {
    setIsActive(false)
    setBreathingPhase('initial')
    setCycle(0)
    setTotalTime(0)
    phaseTimeRef.current = 0
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }, [])

  // カウント音レベルが変更された時の処理
  useEffect(() => {
    const newVolume = countSoundLevel === 0 ? 0 : 0.8;
    if (beepGain) {
      beepGain.gain.value = newVolume;
    }
    
    // ミュート時に全てのbeep音をstop
    if (newVolume === 0) {
      activeBeepSources.current.forEach(src => {
        try {
          src.stop();
          src.disconnect();
        } catch { }
      });
      activeBeepSources.current = [];
    }
  }, [countSoundLevel]);

  useEffect(() => {
    if (isActive) {
      intervalRef.current = setInterval(() => {
        setTotalTime(prev => prev + 1)
        phaseTimeRef.current += 1

        const currentPhaseDuration = 
          breathingPhase === 'inhale' ? config.inhale :
          breathingPhase === 'hold' ? config.hold :
          breathingPhase === 'exhale' ? config.exhale :
          config.pause

        if (phaseTimeRef.current >= currentPhaseDuration) {
          phaseTimeRef.current = 0
          
          setBreathingPhase(prev => {
            const nextPhase = 
              prev === 'inhale' ? 'hold' :
              prev === 'hold' ? 'exhale' :
              prev === 'exhale' ? 'pause' : 'inhale';
            
            // フェーズ切り替え時にカウント音を再生（pause以外）
            if (nextPhase !== 'pause' && countSoundLevel === 1) {
              playSoundSafely();
            }
            
            // pause -> inhale で1サイクル完了
            if (prev === 'pause') {
              setCycle(c => c + 1)
            }
            
            return nextPhase;
          })
        }
      }, 1000)
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [isActive, breathingPhase, config, countSoundLevel])

  // コンポーネントアンマウント時のクリーンアップ
  useEffect(() => {
    return () => {
      if (audioCtx && audioCtx.state !== 'closed') {
        try {
          audioCtx.close();
        } catch {
          console.log('AudioContext already closed or closing');
        }
      }
    };
  }, []);

  return {
    breathingPhase,
    isActive,
    startBreathingSession,
    stopBreathingSession,
    resetBreathingSession,
    cycle,
    totalTime,
    setCycle,
    setTotalTime,
    setBreathingPhase,
    countSoundLevel,
    setCountSoundLevel,
  }
} 
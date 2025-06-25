import { useState, useRef, useEffect, useCallback } from 'react'

// 呼吸フェーズの型
export type BreathingPhase = 'initial' | 'inhale' | 'hold' | 'exhale' | 'pause';

// Web Audio API用の変数（グローバルでなくフック内で管理）
let audioCtx: AudioContext | null = null;
let beepBuffer: AudioBuffer | null = null;
let switchBuffer: AudioBuffer | null = null;
let beepGain: GainNode | null = null;
let switchGain: GainNode | null = null;

const DURATION = { inhale: 5, hold: 5, exhale: 6, pause: 1 };
const PHASE_SEQUENCE: BreathingPhase[] = ['inhale', 'hold', 'exhale', 'pause'];

export function useBreathingSession(durationParam?: BreathingDurations) {
  const duration = durationParam || DEFAULT_DURATION;
  const [isActive, setIsActive] = useState(false);
  const [cycle, setCycle] = useState(0);
  const [totalTime, setTotalTime] = useState(0);
  const [breathingPhase, setBreathingPhase] = useState<BreathingPhase>('initial');
  const [countSoundLevel, setCountSoundLevel] = useState(1); // 0:ミュート, 1:オン
  const [isAudioInitialized, setIsAudioInitialized] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);

  // タイマー管理
  const totalTimeIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const cycleIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const activeBeepSources = useRef<AudioBufferSourceNode[]>([]);

  // runAccurateAnimation用ref
  const animationStartTime = useRef<number | null>(null);
  const prevElapsedSeconds = useRef<number>(0);
  const animationFrameRef = useRef<number | null>(null);
  const isActiveRef = useRef(isActive);
  const isAudioInitializedRef = useRef(isAudioInitialized);

  useEffect(() => { isActiveRef.current = isActive; }, [isActive]);
  useEffect(() => { isAudioInitializedRef.current = isAudioInitialized; }, [isAudioInitialized]);

  // 音量取得
  const getCountVolume = () => (countSoundLevel === 0 ? 0 : 0.8);

  // Web Audio APIの初期化
  const initWebAudio = useCallback(async () => {
    if (audioCtx && beepBuffer && switchBuffer) return;
    try {
      audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const beepResponse = await fetch('/beep-313342.mp3');
      const beepArrayBuffer = await beepResponse.arrayBuffer();
      beepBuffer = await audioCtx.decodeAudioData(beepArrayBuffer);
      const switchResponse = await fetch('/beep-329314.mp3');
      const switchArrayBuffer = await switchResponse.arrayBuffer();
      switchBuffer = await audioCtx.decodeAudioData(switchArrayBuffer);
      beepGain = audioCtx.createGain();
      switchGain = audioCtx.createGain();
      beepGain.connect(audioCtx.destination);
      switchGain.connect(audioCtx.destination);
    } catch (error) {
      setAudioError('音声ファイルの初期化に失敗しました');
      setIsAudioInitialized(false);
      throw error;
    }
  }, []);

  // カウント音の音量をWeb Audio APIにも反映
  useEffect(() => {
    const newVolume = getCountVolume();
    if (beepGain) beepGain.gain.value = newVolume;
  }, [countSoundLevel]);

  // Web Audio APIでbeep音再生
  const playBeepWebAudio = () => {
    if (!audioCtx || !beepBuffer || !beepGain) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    beepGain.gain.value = getCountVolume();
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

  // サウンド再生
  const playSoundSafely = async (soundType: 'beep' | 'switch') => {
    await initWebAudio();
    if (soundType === 'beep') playBeepWebAudio();
    if (soundType === 'switch') playSwitchWebAudio();
  };

  // 呼吸セッションの開始
  const startBreathingSession = useCallback(async () => {
    await initWebAudio();
    setIsAudioInitialized(true);
    setAudioError(null);
    setCycle(0);
    setTotalTime(0);
    setBreathingPhase('inhale');
    setIsActive(true);
  }, [initWebAudio]);

  // runAccurateAnimation: Calmモードと同じ方式
  const PHASE_SEQUENCE: BreathingPhase[] = ['inhale', 'hold', 'exhale', 'pause'];
  const DURATION = duration;
  const PHASE_TOTAL = PHASE_SEQUENCE.map(phase => DURATION[phase]);
  const CYCLE_LENGTH = PHASE_TOTAL.reduce((a, b) => a + b, 0);
  const phaseCount = PHASE_SEQUENCE.length;

  const runAccurateAnimation = () => {
    if (!isActiveRef.current || !isAudioInitializedRef.current) return;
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

    // フェーズ切り替え時の音（beep）
    if (prevElapsedSeconds.current !== elapsed) {
      let prevPhaseIndex = 0;
      if (prevElapsedSeconds.current === -1) {
        if (
          getCountVolume() > 0 &&
          isAudioInitializedRef.current &&
          (currentPhase === 'inhale' || currentPhase === 'hold' || currentPhase === 'exhale')
        ) {
          playSoundSafely('beep');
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
          isAudioInitializedRef.current &&
          (currentPhase === 'inhale' || currentPhase === 'hold' || currentPhase === 'exhale')
        ) {
          playSoundSafely('beep');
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
      prevElapsedSeconds.current = -1;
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

  // 呼吸セッションの停止
  const stopBreathingSession = useCallback(() => {
    setIsActive(false);
    setBreathingPhase('initial');
    setCycle(0);
    // サウンド停止
    activeBeepSources.current.forEach(src => src.stop());
    activeBeepSources.current = [];
  }, []);

  // 音量切り替え
  const toggleCountSoundLevel = () => setCountSoundLevel(prev => (prev === 0 ? 1 : 0));

  return {
    isActive,
    cycle,
    totalTime,
    breathingPhase,
    countSoundLevel,
    isAudioInitialized,
    audioError,
    startBreathingSession,
    stopBreathingSession,
    toggleCountSoundLevel,
    setCountSoundLevel,
    setBreathingPhase,
    setCycle,
    setTotalTime,
  };
} 
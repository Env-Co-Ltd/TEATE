import { useState, useRef, useEffect, useCallback } from 'react';

interface UseBgmPlayerReturn {
  bgmEnabled: boolean;
  setBgmEnabled: (enabled: boolean) => void;
  selectedBgm: string;
  setSelectedBgm: (bgm: string) => void;
  bgmVolume: number;
  setBgmVolume: (volume: number) => void;
  isAudioInitialized: boolean;
  audioError: string | null;
  setAudioError: (error: string | null) => void;
  initializeAudio: () => Promise<void>;
  toggleBgm: () => void;
  playBgm: () => void;
  pauseBgm: () => void;
  stopBgm: () => void;
  isPaused: boolean;
}

export const useBgmPlayer = (): UseBgmPlayerReturn => {
  const [selectedBgm, setSelectedBgm] = useState('1');
  const [bgmVolume, setBgmVolume] = useState(0.3);
  const [bgmEnabled, setBgmEnabledState] = useState(false);
  const [isAudioInitialized, setIsAudioInitialized] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  
  // setBgmEnabledをラップしてログを追加
  const setBgmEnabled = (enabled: boolean) => {
    console.log('setBgmEnabled called with:', enabled, 'from:', new Error().stack?.split('\n')[2]);
    setBgmEnabledState(enabled);
  };
  
  const bgmRef = useRef<HTMLAudioElement | null>(null);

  const initializeAudio = async (): Promise<void> => {
    try {
      if (!bgmRef.current) {
        bgmRef.current = new Audio(`/sound/${selectedBgm}.mp3`);
        bgmRef.current.volume = bgmVolume;
        bgmRef.current.loop = true;
        bgmRef.current.preload = 'auto';
        
        // オーディオが読み込まれたら初期化完了
        bgmRef.current.addEventListener('canplaythrough', () => {
          setIsAudioInitialized(true);
          setAudioError(null);
        });

        bgmRef.current.addEventListener('error', () => {
          setAudioError('Audio loading failed');
          setIsAudioInitialized(false);
        });
      }
      
      // 少し待ってから初期化完了とする
      setTimeout(() => {
        setIsAudioInitialized(true);
      }, 1000);
      
    } catch (error) {
      console.error('Audio initialization error:', error);
      setAudioError('Failed to initialize audio');
    }
  };

  // 初期化
  useEffect(() => {
    initializeAudio();
  }, []);

  // BGM選択が変更された時の処理
  useEffect(() => {
    if (bgmRef.current && isAudioInitialized) {
      const wasPlaying = bgmEnabled && !bgmRef.current.paused;
      const currentTime = bgmRef.current.currentTime;
      
      bgmRef.current.src = `/sound/${selectedBgm}.mp3`;
      bgmRef.current.volume = bgmVolume;
      bgmRef.current.loop = true;
      
      // 新しい音楽を読み込み後、前の位置から再生を継続
      bgmRef.current.addEventListener('loadeddata', () => {
        if (wasPlaying) {
          // 新しい音楽の長さ内であれば同じ位置から再生
          if (currentTime < bgmRef.current!.duration) {
            bgmRef.current!.currentTime = currentTime;
          }
          bgmRef.current!.play().catch(e => {
            console.error('BGM play error after selection:', e);
          });
        }
      }, { once: true });
    }
  }, [selectedBgm, isAudioInitialized, bgmVolume]);

  // BGMの再生/一時停止の状態管理は手動のplayBgm/pauseBgmのみで行う
  // useEffectでの自動再生は削除して、二重実行を防ぐ

  const playBgm = () => {
    if (bgmRef.current && isAudioInitialized && bgmRef.current.paused) {
      bgmRef.current.play().catch(e => {
        if (e.name !== 'AbortError') {
          console.error('BGM play error:', e);
        }
      });
      // setBgmEnabledは呼ばない - toggleBgmから呼ばれる
      setIsPaused(false);
    }
  };

  const pauseBgm = () => {
    if (bgmRef.current && isAudioInitialized && !bgmRef.current.paused) {
      bgmRef.current.pause();
      // setBgmEnabledは呼ばない - toggleBgmから呼ばれる
      setIsPaused(true);
    }
  };

  const stopBgm = useCallback(() => {
    console.log('stopBgm called');
    if (bgmRef.current) {
      bgmRef.current.pause();
      bgmRef.current.currentTime = 0;
      setBgmEnabled(false);
      setIsPaused(false);
    }
  }, []);

  // グローバルBGM停止機能
  useEffect(() => {
    const handleGlobalStopBgm = () => {
      console.log('Global BGM stop triggered');
      stopBgm();
    };

    window.addEventListener('globalStopBgm', handleGlobalStopBgm);
    
    return () => {
      window.removeEventListener('globalStopBgm', handleGlobalStopBgm);
    };
  }, [stopBgm]);

  const toggleBgm = () => {
    console.log('toggleBgm called, current bgmEnabled:', bgmEnabled);
    if (bgmEnabled) {
      console.log('Pausing BGM');
      pauseBgm();
      setBgmEnabled(false);
    } else {
      console.log('Playing BGM');
      playBgm();
      setBgmEnabled(true);
    }
  };

  return {
    selectedBgm,
    setSelectedBgm,
    bgmVolume,
    setBgmVolume,
    bgmEnabled,
    setBgmEnabled,
    isAudioInitialized,
    audioError,
    setAudioError,
    initializeAudio,
    toggleBgm,
    playBgm,
    pauseBgm,
    stopBgm,
    isPaused
  };
}; 
import { useState, useRef, useEffect } from 'react';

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
}

export const useBgmPlayer = (): UseBgmPlayerReturn => {
  const [bgmEnabled, setBgmEnabled] = useState(false);
  const [selectedBgm, setSelectedBgm] = useState('1');
  const [bgmVolume, setBgmVolume] = useState(0.5);
  const [isAudioInitialized, setIsAudioInitialized] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const bgmRef = useRef<HTMLAudioElement | null>(null);

  // BGM初期化
  const initializeAudio = async () => {
    try {
      bgmRef.current = new Audio(`/${selectedBgm}.mp3`);
      bgmRef.current.loop = true;
      bgmRef.current.volume = bgmVolume;
      bgmRef.current.preload = 'auto';
      setIsAudioInitialized(true);
      setAudioError(null);
    } catch (error) {
      setAudioError('音声ファイルの初期化に失敗しました');
      setIsAudioInitialized(false);
    }
  };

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
  }, [selectedBgm, isAudioInitialized, bgmEnabled, bgmVolume]);

  // BGM音量が変更された時の処理
  useEffect(() => {
    if (bgmRef.current) {
      bgmRef.current.volume = bgmVolume;
    }
  }, [bgmVolume]);

  // コンポーネントマウント時に音声を初期化
  useEffect(() => {
    initializeAudio();
  }, []);

  return {
    bgmEnabled,
    setBgmEnabled,
    selectedBgm,
    setSelectedBgm,
    bgmVolume,
    setBgmVolume,
    isAudioInitialized,
    audioError,
    setAudioError,
    initializeAudio,
  };
}; 
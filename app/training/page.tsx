'use client'

import { useState, useRef, useEffect } from 'react'
import { motion } from 'framer-motion'
import { ChevronRight, CheckCircle, RotateCcw, Mic, MicOff, Volume2, VolumeX, Check, X } from 'lucide-react'
import { useSupabase } from '../providers/SupabaseProvider'
import { useLanguage } from '../providers/LanguageProvider'
import { Header } from '../components/Header'
import { Play, Pause } from 'lucide-react'
import BreathingCircle from '../components/BreathingCircle'
import { useBreathingSession } from '../components/useBreathingSession'
import SoundSettingsPanel from '../components/SoundSettingsPanel'
import { useBgmPlayer } from '../components/useBgmPlayer'
import { useRouter } from 'next/navigation'

type TrainingStep = 'breathing' | 'reflection' | 'mood' | 'complete'

export default function TrainingPage() {
  const { t, language } = useLanguage()
  const { supabase, user } = useSupabase()
  const [currentStep, setCurrentStep] = useState<TrainingStep>('breathing')
  const [reflectionAnswers, setReflectionAnswers] = useState<Record<string, boolean>>({})
  const [finalMood, setFinalMood] = useState<number>(3)
  const [gratitudeText, setGratitudeText] = useState('')
  const router = useRouter()
  const [isListening, setIsListening] = useState(false)
  const [isSpeechSupported, setIsSpeechSupported] = useState(false)
  const recognitionRef = useRef<unknown>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentPlayingQuestion, setCurrentPlayingQuestion] = useState<string | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  // BGM機能をカスタムフックで管理
  const {
    bgmEnabled,
    setBgmEnabled,
    selectedBgm,
    setSelectedBgm,
    bgmVolume,
    setBgmVolume,
    isAudioInitialized,
    toggleBgm,
    initializeAudio,
    stopBgm,
  } = useBgmPlayer();

  // BGM初期化状態をデバッグ
  useEffect(() => {
    console.log('Training BGM state:', { bgmEnabled, isAudioInitialized, selectedBgm });
  }, [bgmEnabled, isAudioInitialized, selectedBgm]);

  // Training ページではCalmページと同様にユーザーの操作を待つ
  // 自動でBGMを開始しない

  // Calmページと同じシンプルなBGMトグル
  const handleBgmToggle = () => {
    console.log('handleBgmToggle called in Training page');
    toggleBgm();
  };

  const {
    breathingPhase,
    isActive,
    startBreathingSession,
    stopBreathingSession,
    resetBreathingSession,
    cycle: sessionCycle,
    totalTime,
    setCycle: setSessionCycle,
    setTotalTime,
    setBreathingPhase,
    countSoundLevel,
    setCountSoundLevel,
  } = useBreathingSession({ inhale: 5, hold: 5, exhale: 6, pause: 1 });

  const reflectionQuestions = [
    { id: 'enjoyed', text: t('training.question_enjoyed') },
    { id: 'relaxed', text: t('training.question_relaxed') },
    { id: 'challenged', text: t('training.question_challenged') },
    { id: 'fun', text: t('training.question_fun_new') },
    { id: 'talked', text: t('training.question_talked_new') }
  ]

  // ローカル日付を取得する関数
  const getLocalDateString = (d: Date): string => {
    const year = d.getFullYear()
    const month = (d.getMonth() + 1).toString().padStart(2, '0')
    const day = d.getDate().toString().padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  const handleReflectionAnswer = (questionId: string, answer: boolean) => {
    setReflectionAnswers(prev => ({
      ...prev,
      [questionId]: answer
    }))
  }

  const handleReflectionComplete = () => {
    if (Object.keys(reflectionAnswers).length === reflectionQuestions.length) {
      stopBgm();
      setCurrentStep('mood');
      // ページの一番上にスクロール
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  const handleTrainingComplete = async (skipMood = false) => {
    // トレーニング完了時に呼吸セッションを停止
    stopBreathingSession();
    
    // BGM音楽を確実に停止
    stopBgm();
    
    const userId = localStorage.getItem('user_id') || localStorage.getItem('guestUserId') || 'anonymous'
    const today = getLocalDateString(new Date())
    const now = new Date().toISOString()
    const currentTime = new Date().toLocaleTimeString('ja-JP', { 
      hour: '2-digit', 
      minute: '2-digit' 
    })

    // 1. 常にローカルストレージに保存する
    try {
      // --- 気分ログの保存（統一されたキー形式） ---
      if (!skipMood && finalMood && finalMood > 0) {
        const moodKey = `mood_${userId}_${today}`
        const moodTimeKey = `mood_time_${userId}_${today}`
        const moodSourceKey = `mood_source_${userId}_${today}`
        
        localStorage.setItem(moodKey, finalMood.toString())
        localStorage.setItem(moodTimeKey, now)
        localStorage.setItem(moodSourceKey, 'training')
      }

      // --- 日記(Gratitude)の保存（統一されたキー形式） ---
      if (gratitudeText) {
        const diaryWithTime = `[${currentTime}] ${gratitudeText}`;
        localStorage.setItem(`gratitude_${userId}_${today}`, diaryWithTime);
      }

      // --- 呼吸トレーニング合計時間の保存 ---
      const breathingSessionKey = `breathing_sessions_${today}`;
      const breathingSession = {
        duration: totalTime,
        cycles: sessionCycle,
        created_at: now,
        user_id: userId,
        date: today,
        activityType: (!skipMood && finalMood && finalMood > 0) ? 'training' : 'meditation'
      };
      // 既存のセッションがあれば合計
      const existingSessions = JSON.parse(localStorage.getItem(breathingSessionKey) || '[]');
      existingSessions.push(breathingSession);
      localStorage.setItem(breathingSessionKey, JSON.stringify(existingSessions));

      // --- トレーニング完了フラグを設定 ---
      localStorage.setItem(`training_completed_${today}`, 'true');

      // 保存後にログ画面を即時リフレッシュ
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('refreshLogData'));
      }
    } catch (e) {
      console.error("Failed to save to localStorage", e);
    }

    // 2. ユーザーがログインしている場合はSupabaseにも保存
    if (user && process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      try {
        // 感謝の日記を保存
        if (gratitudeText) {
          const { error: gratitudeError } = await supabase
            .from('gratitude_logs')
            .insert({
              user_id: user.id,
              text: gratitudeText,
              date: today,
              created_at: now
            });
          if (gratitudeError) {
            console.error('Error saving gratitude log:', gratitudeError);
          }
        }

        // 気分ログを保存
        if (!skipMood && finalMood && finalMood > 0) {
          const { error: moodError } = await supabase
            .from('mood_logs')
            .insert({
              user_id: user.id,
              score: finalMood,
              date: today,
              created_at: now,
              source: 'training'
            });
          if (moodError) {
            console.error('Error saving mood log:', moodError);
          }
        }

        // 呼吸トレーニング合計時間の保存
        const { error: breathingError } = await supabase
          .from('breathing_sessions')
          .insert({
            user_id: user.id,
            duration: totalTime,
            cycles: sessionCycle,
            date: today,
            created_at: now
          });
        if (breathingError) {
          console.error('Error saving breathing session:', breathingError);
        }

        // 保存後にログ画面を即時リフレッシュ
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('refreshLogData'));
        }
      } catch (error) {
        console.error('Supabase operation failed:', error)
      }
    }
    
    setCurrentStep('complete')
    setTotalTime(0);
    // ページの一番上にスクロール
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const getMoodColor = (value: number) => {
    if (value === 1) return '#2980b9' // blue
    if (value === 2) return '#3498db' // lighter blue
    if (value === 3) return '#1abc9c' // green/teal
    if (value === 4) return '#e67e22' // orange
    return '#e74c3c'  // red
  }

  const handleReset = () => {
    resetBreathingSession();
    stopBgm();
  };

  const renderBreathingStep = () => {
    return (
      <>
        {/* 案内文（中央・多言語・text-text） */}
        <div className="w-full flex flex-col justify-center mt-2 mb-2">
            {/* タイトル */}
            <h2 className="text-base font-bold text-text text-center mb-1 mt-1 tracking-tight">
        {t('training.breathing_title')}
      </h2>
            {/* ガイド文 */}
            <p className="text-xs text-gray-500 text-center mb-1">
              {t('training.breathing_guide')}
            </p>
            {/* 1サイクル文言 */}
            <p className="text-xs text-text text-center mb-1">
              {t('breathing.cycle_5561')}
            </p>
        </div>
        {/* 呼吸アニメーション＋サイクル表示＋サウンド設定をGridでまとめる */}
        <div className="w-full max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8 items-start">
          {/* 左：アニメーション＋サイクル表示 */}
          <div className="w-full flex flex-col items-center">
            <div style={{ position: 'relative', display: 'inline-block', marginBottom: 0 }}>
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
                    onClick={startBreathingSession}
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
                    onMouseEnter={e => {
                      e.currentTarget.style.backgroundColor = 'rgb(120, 150, 200)';
                      e.currentTarget.style.transform = 'scale(1.05)';
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.backgroundColor = 'rgb(136, 166, 218)';
                      e.currentTarget.style.transform = 'scale(1)';
                    }}
                    aria-label="開始"
                  >
                    <Play size={28} />
                  </button>
                ) : (
                  <button
                    onClick={stopBreathingSession}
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
                    onMouseEnter={e => {
                      e.currentTarget.style.backgroundColor = 'rgba(70, 85, 110, 0.9)';
                      e.currentTarget.style.transform = 'scale(1.05)';
                    }}
                    onMouseLeave={e => {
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
            {/* サイクル・合計時間パネル */}
            <div className="flex justify-center items-center w-full max-w-xs mx-auto my-2 p-2 bg-gray-100 rounded-full shadow-sm">
              <button
                onClick={handleReset}
                className="p-2 rounded-full text-gray-600 hover:bg-gray-100 disabled:opacity-50 transition"
                aria-label="リセット"
                disabled={!isActive && totalTime === 0}
              >
                <RotateCcw size={20} />
              </button>
              <div className="text-center mx-6">
                <span className="text-xl text-gray-800 font-bold">
                  {sessionCycle}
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
          {/* 右：サウンド設定 */}
          <div className="w-full sm:w-auto flex flex-col items-center gap-3 sm:gap-6 md:mt-24">
            <div
              className="w-full max-w-xs sm:max-w-[340px] rounded-2xl p-3 sm:p-6 flex flex-col gap-3 sm:gap-5 items-center mx-auto overflow-y-auto"
              style={{ maxHeight: '70vh' }}
            >
              <SoundSettingsPanel
                countSoundLevel={countSoundLevel}
                toggleCountSoundLevel={() => setCountSoundLevel(countSoundLevel === 1 ? 0 : 1)}
                bgmEnabled={bgmEnabled}
                setBgmEnabled={setBgmEnabled}
                selectedBgm={selectedBgm}
                setSelectedBgm={setSelectedBgm}
                bgmVolume={bgmVolume}
                setBgmVolume={setBgmVolume}
                onResetAudio={initializeAudio}
                toggleBgm={handleBgmToggle}
                isAudioInitialized={isAudioInitialized}
              />
            </div>
          </div>
          {/* 次へボタンをグリッド内・下部に配置 */}
          <div className="col-span-1 md:col-span-2 flex flex-col items-center mt-8 gap-4">
            <button
              onClick={() => {
                stopBgm();
                setCurrentStep('reflection');
                // ページの一番上にスクロール
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="w-1/2 bg-primary text-white px-8 py-3 rounded-full font-medium hover:bg-primary/80 transition-colors text-lg shadow-md mx-auto block"
      >
              {t('training.next')}
            </button>
            {/* 呼吸のみ完了案内と完了ボタン */}
            <div className="mt-2 text-center">
              <p className="text-xs text-gray-500 mb-2">{t('training.breathing_only_complete_guide')}</p>
              <button
                onClick={() => handleTrainingComplete(true)}
                className="w-1/2 text-white px-8 py-3 rounded-full font-medium transition-all text-lg shadow-md mx-auto block"
                style={{
                  backgroundColor: 'rgb(136, 166, 218)',
                  boxShadow: '0 0 15px rgba(90, 105, 130, 0.5)'
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.backgroundColor = 'rgb(120, 150, 200)';
                  e.currentTarget.style.transform = 'scale(1.02)';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.backgroundColor = 'rgb(136, 166, 218)';
                  e.currentTarget.style.transform = 'scale(1)';
                }}
              >
                {t('training.complete')}
              </button>
            </div>
          </div>
        </div>
      </>
    );
  };

  // TTSで音声を再生する関数
  const playTTS = async (text: string, questionId: string) => {
    if (isPlaying) {
      // 既に再生中の場合は停止
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      // ブラウザのSpeech Synthesis APIも停止
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      setIsPlaying(false);
      setCurrentPlayingQuestion(null);
      return;
    }

    try {
      setIsPlaying(true);
      setCurrentPlayingQuestion(questionId);

      console.log('TTS request for text:', text);

      const response = await fetch('/api/openai', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          message: text, 
          type: 'tts', 
          language: language 
        }),
      });

      console.log('TTS response status:', response.status);

      if (response.status === 503) {
        // フォールバック：ブラウザのSpeech Synthesis APIを使用
        console.log('Using browser Speech Synthesis API as fallback');
        
        if (typeof window !== 'undefined' && window.speechSynthesis) {
          const utterance = new SpeechSynthesisUtterance(text);
          
          // 言語設定
          const speechLang = language === 'ja' ? 'ja-JP' : 
                           language === 'en' ? 'en-US' :
                           language === 'zh' ? 'zh-CN' :
                           language === 'ko' ? 'ko-KR' :
                           language === 'es' ? 'es-ES' :
                           language === 'fr' ? 'fr-FR' :
                           language === 'de' ? 'de-DE' :
                           language === 'hi' ? 'hi-IN' :
                           language === 'ar' ? 'ar-SA' : 'ja-JP';
          
          utterance.lang = speechLang;
          utterance.rate = 0.9;
          utterance.pitch = 1.1;
          utterance.volume = 0.8;
          
          utterance.onend = () => {
            setIsPlaying(false);
            setCurrentPlayingQuestion(null);
          };
          
          utterance.onerror = (error) => {
            console.error('Speech synthesis error:', error);
            setIsPlaying(false);
            setCurrentPlayingQuestion(null);
          };
          
          window.speechSynthesis.speak(utterance);
        } else {
          throw new Error('Speech synthesis not supported');
        }
        return;
      }

      if (!response.ok) {
        throw new Error(`TTS API request failed: ${response.status}`);
      }

      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      
      if (audioRef.current) {
        audioRef.current.pause();
      }
      
      audioRef.current = new Audio(audioUrl);
      audioRef.current.onended = () => {
        setIsPlaying(false);
        setCurrentPlayingQuestion(null);
        URL.revokeObjectURL(audioUrl);
      };
      audioRef.current.onerror = () => {
        setIsPlaying(false);
        setCurrentPlayingQuestion(null);
        URL.revokeObjectURL(audioUrl);
      };
      
      await audioRef.current.play();
    } catch (error) {
      console.error('Failed to play TTS:', error);
      
      // エラー時のフォールバック：ブラウザのSpeech Synthesis API
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        console.log('Using browser Speech Synthesis API due to error');
        try {
          const utterance = new SpeechSynthesisUtterance(text);
          
          const speechLang = language === 'ja' ? 'ja-JP' : 
                           language === 'en' ? 'en-US' :
                           language === 'zh' ? 'zh-CN' :
                           language === 'ko' ? 'ko-KR' :
                           language === 'es' ? 'es-ES' :
                           language === 'fr' ? 'fr-FR' :
                           language === 'de' ? 'de-DE' :
                           language === 'hi' ? 'hi-IN' :
                           language === 'ar' ? 'ar-SA' : 'ja-JP';
          
          utterance.lang = speechLang;
          utterance.rate = 0.9;
          utterance.pitch = 1.1;
          utterance.volume = 0.8;
          
          utterance.onend = () => {
            setIsPlaying(false);
            setCurrentPlayingQuestion(null);
          };
          
          utterance.onerror = () => {
            setIsPlaying(false);
            setCurrentPlayingQuestion(null);
          };
          
          window.speechSynthesis.speak(utterance);
        } catch (fallbackError) {
          console.error('Speech synthesis fallback failed:', fallbackError);
          setIsPlaying(false);
          setCurrentPlayingQuestion(null);
        }
      } else {
        setIsPlaying(false);
        setCurrentPlayingQuestion(null);
      }
    }
  };

  const renderReflectionStep = () => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6 max-w-4xl mx-auto"
    >
      <h2 className="text-xl font-medium text-text text-center mb-6">
        {t('training.reflection_title')}
      </h2>
      
      {reflectionQuestions.map((question) => (
        <div key={question.id} className="glass-effect rounded-2xl p-4">
          <div className="flex items-start gap-2 mb-4">
            <p className="text-text flex-1">{question.text}</p>
            <button 
              onClick={() => playTTS(question.text, question.id)}
              className="flex-shrink-0 p-2 rounded-full bg-blue-100 hover:bg-blue-200 transition-colors text-blue-600"
              title={isPlaying && currentPlayingQuestion === question.id ? '音声を停止' : '音声で再生'}
            >
              {isPlaying && currentPlayingQuestion === question.id ? (
                <VolumeX size={16} />
              ) : (
                <Volume2 size={16} />
              )}
            </button>
          </div>
          <div className="flex space-x-3">
            <button
              onClick={() => handleReflectionAnswer(question.id, true)}
              className={`flex-1 py-2 px-4 rounded-lg font-medium transition-all flex items-center justify-center gap-2 ${
                reflectionAnswers[question.id] === true
                  ? 'text-white'
                  : 'text-text hover:bg-gray-200'
              }`}
              style={{
                backgroundColor: reflectionAnswers[question.id] === true 
                  ? 'rgb(136, 166, 218)' 
                  : 'rgb(243, 244, 246)'
              }}
            >
              <Check size={20} />
              <span>{t('training.yes')}</span>
            </button>
            <button
              onClick={() => handleReflectionAnswer(question.id, false)}
              className={`flex-1 py-2 px-4 rounded-lg font-medium transition-all flex items-center justify-center gap-2 ${
                reflectionAnswers[question.id] === false
                  ? 'bg-gray-500 text-white'
                  : 'bg-gray-100 text-text hover:bg-gray-200'
              }`}
            >
              <X size={20} />
              <span>{t('training.no')}</span>
            </button>
          </div>
        </div>
      ))}
      
      <motion.button
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={handleReflectionComplete}
        className="w-full bg-primary text-white py-3 rounded-full font-medium hover:bg-primary/80 transition-colors flex items-center justify-center space-x-2"
      >
        <span>{t('training.next')}</span>
        <ChevronRight size={20} />
      </motion.button>
    </motion.div>
  )

  // 音声認識の初期化
  useEffect(() => {
    console.log('音声認識初期化開始:', { language, windowSpeech: typeof window !== 'undefined' && ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) })
    
    if (typeof window !== 'undefined' && ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (recognitionRef.current as any).continuous = false;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (recognitionRef.current as any).interimResults = false;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (recognitionRef.current as any).lang = language === 'ja' ? 'ja-JP' : 'en-US';
      setIsSpeechSupported(true);
      console.log('音声認識初期化完了:', { lang: (recognitionRef.current as any).lang });
    
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (recognitionRef.current as any).onresult = (event: any) => {
        console.log('音声認識結果:', event.results[0][0].transcript);
        const transcript = event.results[0][0].transcript;
        setGratitudeText(transcript);
        setIsListening(false);
      };
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (recognitionRef.current as any).onerror = (error: any) => {
        console.error('音声認識エラー:', error);
        setIsListening(false);
      };
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (recognitionRef.current as any).onend = () => {
        console.log('音声認識終了');
        setIsListening(false);
      };
    } else {
      console.warn('音声認識は利用できません');
    }
  }, [language]);

  // コンポーネントアンマウント時にBGMを停止
  useEffect(() => {
    return () => {
      console.log('Training page: component unmounting, stopping BGM');
      stopBgm();
    };
  }, []);

  const toggleSpeechRecognition = () => {
    if (!isSpeechSupported) {
      alert(t('speech.not_supported') || 'お使いのブラウザは音声認識をサポートしていません。');
      return;
    }
    if (isListening) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (recognitionRef.current as any)?.stop();
      setIsListening(false);
    } else {
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (recognitionRef.current as any)?.start();
        setIsListening(true);
      } catch (error) {
        console.error('音声認識の開始に失敗:', error);
        setIsListening(false);
      }
    }
  };

  const renderMoodStep = () => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6 max-w-[1200px] mx-auto"
    >
      <h2 className="text-xl font-medium text-text text-center mb-6">
        {t('training.mood_title')}
      </h2>
      {/* 気分スライダー */}
      <div className="glass-effect rounded-2xl p-6 max-w-[1200px] w-full mx-auto">
        <div className="flex justify-center mb-4">
          <div className="relative px-4 py-4 rounded-3xl w-full flex items-center gap-4"
            style={{
              background: `radial-gradient(circle, ${getMoodColor(finalMood)}1A 0%, ${getMoodColor(finalMood)}0D 50%, transparent 100%)`,
              border: `1px solid ${getMoodColor(finalMood)}40`,
              justifyContent: 'center',
              paddingLeft: '8%',
              paddingRight: '8%'
            }}
          >
            <motion.div
              key={finalMood}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 400, damping: 15 }}
              className="text-4xl flex-shrink-0"
            >
            {finalMood === 1 ? '😢' : finalMood === 2 ? '😕' : finalMood === 3 ? '😐' : finalMood === 4 ? '🙂' : '😊'}
            </motion.div>
            <div className="flex-1 min-w-0 flex flex-col items-center gap-2">
              <span className="text-xs font-semibold whitespace-nowrap" style={{ color: getMoodColor(finalMood) }}>
                {finalMood === 1 ? t('training.mood_very_bad') : finalMood === 2 ? t('training.mood_bad') : finalMood === 3 ? t('training.mood_normal') : finalMood === 4 ? t('training.mood_good') : t('training.mood_very_good')}
          </span>
              <div className="flex justify-center w-full">
        <input
          type="range"
          min="1"
          max="5"
          value={finalMood}
          onChange={(e) => setFinalMood(parseInt(e.target.value))}
                  className="mood-slider w-full mx-auto"
          style={{ '--mood-color': getMoodColor(finalMood) } as React.CSSProperties}
        />
        </div>
      </div>
          </div>
        </div>
      </div>
      {/* 日記欄（📝＋音声入力） */}
      <div className="glass-effect rounded-2xl p-6">
        <label className="block text-text mb-3 flex items-center gap-2">
          <span className="text-xl">📝</span>
          <span>{t('training.gratitude_label')}</span>
          {isSpeechSupported && (
            <button
              type="button"
              onClick={toggleSpeechRecognition}
              className={`ml-2 p-1 rounded-full border border-gray-300 transition-colors ${isListening ? 'bg-red-100 text-red-500' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
              title={isListening ? '音声入力を停止' : '音声入力'}
            >
              {isListening ? <MicOff size={18} /> : <Mic size={18} />}
            </button>
          )}
        </label>
        <textarea
          value={gratitudeText}
          onChange={(e) => setGratitudeText(e.target.value)}
          placeholder={t('training.gratitude_placeholder')}
          className="w-full p-3 border border-gray-200 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-primary/50"
          rows={3}
        />
      </div>
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => handleTrainingComplete(false)}
        className="w-full bg-primary text-white py-3 rounded-full font-medium hover:bg-primary/80 transition-colors"
      >
        次へ
      </motion.button>
    </motion.div>
  )

  const renderCompleteStep = () => (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="text-center space-y-6"
    >
      <span style={{ color: 'rgb(136, 166, 218)' }}>
        <CheckCircle size={64} />
      </span>
      
      <h2 className="text-xl font-medium text-primary">
        {t('training.final_complete_title')}
      </h2>
      
      <p className="text-text/70">
        {t('training.record_saved')}
      </p>

      <div className="bg-gray-100 rounded-2xl p-4">
        <p className="text-sm text-text/70 mb-2">記録時間</p>
        <p className="text-lg font-semibold text-primary">
          {new Date().toLocaleTimeString('ja-JP', { 
            hour: '2-digit', 
            minute: '2-digit' 
          })}
        </p>
      </div>

      <button
        onClick={() => {
          stopBgm();
          router.push('/');
        }}
        className="bg-primary text-white px-8 py-3 rounded-full font-medium hover:bg-primary/80 transition-colors"
      >
        {t('training.back_to_home')}
      </button>
    </motion.div>
  )

  // メインレンダリングロジック
  const renderStep = () => {
    switch (currentStep) {
      case 'breathing':
        return renderBreathingStep();
      case 'reflection':
        return renderReflectionStep();
      case 'mood':
        return renderMoodStep();
      case 'complete':
        return renderCompleteStep();
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex flex-col flex-grow min-h-0 p-2 sm:p-4">
        {renderStep()}
        </main>
    </div>
  );
}
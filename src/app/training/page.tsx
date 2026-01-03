'use client'

import { useState, useRef, useEffect } from 'react'
import { motion } from 'framer-motion'
import { ChevronRight, CheckCircle, RotateCcw, Mic, MicOff, Volume2, VolumeX, Check, X } from 'lucide-react'
import { useLanguage } from '../../providers/LanguageProvider'
import { Header } from '../../components/layout/Header'
import { Play, Pause } from 'lucide-react'
import BreathingCircle from '../../components/features/BreathingCircle'
import { useBreathingSession } from '../../hooks/useBreathingSession'
import SoundSettingsPanel from '../../components/features/SoundSettingsPanel'
import { useBgmPlayer } from '../../hooks/useBgmPlayer'
import { useRouter } from 'next/navigation'
import { getReflectionAnalysisPrompt, type Language as PromptLanguage } from '@/lib/prompts/chatPrompts'
import { db } from '@/lib/db'

type TrainingStep = 'breathing' | 'reflection' | 'mood' | 'complete'

export default function TrainingPage() {
  const { t, language } = useLanguage()
  const [currentStep, setCurrentStep] = useState<TrainingStep>('breathing')
  const [reflectionAnswers, setReflectionAnswers] = useState<Record<string, 'yes' | 'no' | 'neutral'>>({})
  const [finalMood, setFinalMood] = useState<number>(3)
  const [gratitudeText, setGratitudeText] = useState('')
  const [reflectionAnalysis, setReflectionAnalysis] = useState<{
    dailyScore: number
    feedback: string
    itemFeedback?: Array<{
      question: string
      answer: string
      meaning: string
      feedback: string
    }>
  } | null>(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const router = useRouter()
  const [isListening, setIsListening] = useState(false)
  const [isSpeechSupported, setIsSpeechSupported] = useState(false)
  const recognitionRef = useRef<unknown>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentPlayingQuestion, setCurrentPlayingQuestion] = useState<string | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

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

  const handleBgmToggle = () => {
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
    { id: 'warm_heart', text: t('training.question_warm_heart') },
    { id: 'rested', text: t('training.question_rested') },
    { id: 'challenged', text: t('training.question_challenged_new') },
    { id: 'fun_exciting', text: t('training.question_fun_exciting') },
    { id: 'talked_calmly', text: t('training.question_talked_calmly') },
    { id: 'heart_hurt', text: t('training.question_heart_hurt') },
    { id: 'kind_to_self', text: t('training.question_kind_to_self') }
  ]

  const getLocalDateString = (d: Date): string => {
    const year = d.getFullYear()
    const month = (d.getMonth() + 1).toString().padStart(2, '0')
    const day = d.getDate().toString().padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  const handleReflectionAnswer = (questionId: string, answer: 'yes' | 'no' | 'neutral') => {
    setReflectionAnswers(prev => ({
      ...prev,
      [questionId]: answer
    }))
  }

  const handleReflectionComplete = async () => {
    if (Object.keys(reflectionAnswers).length === reflectionQuestions.length) {
      stopBgm();
      setCurrentStep('mood');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  const applyHeartHurtPenalty = (score: number, answers?: Record<string, 'yes' | 'no' | 'neutral'>): number => {
    if (!answers || !answers['heart_hurt']) {
      return score;
    }

    const heartHurtAnswer = answers['heart_hurt'];
    if (heartHurtAnswer === 'no') {
      return Math.max(0, score - 8);
    } else if (heartHurtAnswer === 'neutral') {
      return Math.max(0, score - 4);
    }
    return score;
  };

  const parseAnalysisResponse = (response: string, answers?: Record<string, 'yes' | 'no' | 'neutral'>): {
    dailyScore: number
    feedback: string
    itemFeedback?: Array<{
      question: string
      answer: string
      meaning: string
      feedback: string
    }>
  } => {
    if (!response || typeof response !== 'string') {
      return {
        dailyScore: 50,
        feedback: 'フィードバックを生成できませんでした。'
      };
    }

    try {
      let cleanedResponse = response.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
      const jsonMatch = cleanedResponse.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        try {
          const parsed = JSON.parse(jsonMatch[0]);

          const rawFeedback = typeof parsed.feedback === 'string' ? parsed.feedback :
            typeof parsed.feedbackText === 'string' ? parsed.feedbackText :
              '';

          let cleanedFeedback = rawFeedback
            .replace(/1日のようす[：:]\s*\d+\s*/i, '')
            .replace(/score[：:]\s*\d+\s*/i, '')
            .replace(/^フィードバック[：:]\s*/i, '')
            .trim();

          let baseScore = typeof parsed.dailyScore === 'number' ? parsed.dailyScore :
            typeof parsed.daily === 'number' ? parsed.daily :
              typeof parsed.score === 'number' ? parsed.score : 50;

          const finalScore = applyHeartHurtPenalty(baseScore, answers);

          return {
            dailyScore: finalScore,
            feedback: cleanedFeedback || t('training.analysis_error') || 'フィードバックを生成できませんでした。',
            itemFeedback: Array.isArray(parsed.itemFeedback) ? parsed.itemFeedback : undefined
          };
        } catch (parseError) {
          console.error('JSON parse error:', parseError);
        }
      }
    } catch (e) {
      console.error('Response parsing error:', e);
    }

    const scorePatterns = [
      /1日のようす[：:]\s*(\d+)/i,
      /score[：:]\s*(\d+)/i,
    ];

    let dailyMatch = null;
    for (const pattern of scorePatterns) {
      dailyMatch = response.match(pattern);
      if (dailyMatch) break;
    }

    let baseScore = dailyMatch ? parseInt(dailyMatch[1] || '50') : 50;
    const dailyScore = applyHeartHurtPenalty(baseScore, answers);

    let cleanedFeedback = response.replace(/\{[\s\S]*\}/, '').trim();
    cleanedFeedback = cleanedFeedback.replace(/1日のようす[：:]\s*\d+\s*/i, '')
    cleanedFeedback = cleanedFeedback.replace(/score[：:]\s*\d+\s*/i, '')
    cleanedFeedback = cleanedFeedback.replace(/^フィードバック[：:]\s*/i, '')

    return {
      dailyScore: Math.max(0, Math.min(100, dailyScore)),
      feedback: cleanedFeedback || t('training.analysis_error') || 'フィードバックを生成できませんでした。'
    };
  }

  const handleFinalAnalysisAndComplete = async () => {
    // 1. Save all data first
    await handleTrainingComplete(false); // Save mood & gratitude

    // 2. Perform Analysis
    setIsAnalyzing(true);
    setCurrentStep('complete');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    try {
      // Fetch daily context (Panic Logs & Moods)
      const todayStr = getLocalDateString(new Date());

      const [todaysPanicLogs, todaysMoodLogs] = await Promise.all([
        db.panicAttackLogs.where('date').equals(todayStr).toArray(),
        db.moodLogs.where('date').equals(todayStr).toArray()
      ]);

      const panicSummary = todaysPanicLogs
        .filter(log => log.had_attack)
        .map(log => `- Panic Attack (Strength: ${log.attack_strength || '?'}, Meds: ${log.took_medication ? 'Yes' : 'No'})`)
        .join('\n');

      const moodSummary = todaysMoodLogs
        .map(log => `- Mood: ${log.score}/5`)
        .join('\n');

      const dailyContext = [
        panicSummary ? `Daily Panic Attacks:\n${panicSummary}` : null,
        moodSummary ? `Daily Mood Logs:\n${moodSummary}` : null
      ].filter(Boolean).join('\n\n');

      const answersText = reflectionQuestions.map((q, index) => {
        const answer = reflectionAnswers[q.id];
        const answerText = answer === 'yes' ? t('training.yes') : answer === 'no' ? t('training.no') : t('training.neutral');
        return `${index + 1}. ${q.text}: ${answerText}`;
      }).join('\n');

      const analysisFormat = t('training.analysis_format') || '';
      const analysisPromptText = getReflectionAnalysisPrompt(language as PromptLanguage);

      if (!analysisPromptText) {
        throw new Error('Failed to get reflection analysis prompt');
      }

      let analysisPrompt = `${analysisPromptText}\n\n${answersText}`;

      // Add Diary Content if available
      if (gratitudeText) {
        analysisPrompt += `\n\n[User's Diary/Gratitude Log]\n${gratitudeText}\n(Please incorporate this into your feedback/advice)`;
      }

      if (dailyContext) {
        analysisPrompt += `\n\n[Additional Daily Context]\nThe user experienced the following today. Please consider this ONLY if relevant to their reflection feedback:\n${dailyContext}`;
      }

      if (analysisFormat) {
        analysisPrompt += `\n\n${analysisFormat}`;
      }

      const response = await fetch('/api/openai', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: analysisPrompt,
          type: 'chat',
          language: language,
          rabbitName: 'ぴょん'
        }),
      });

      let analysisResult = null;

      if (response.ok) {
        const data = await response.json();
        if (data.response) {
          analysisResult = parseAnalysisResponse(data.response, reflectionAnswers);
        } else {
          analysisResult = { dailyScore: 50, feedback: t('training.analysis_error') || '分析エラー' };
        }
      } else {
        analysisResult = { dailyScore: 50, feedback: t('training.analysis_error') || '分析エラー' };
      }
      setReflectionAnalysis(analysisResult);

    } catch (error) {
      console.error('AI Analysis Error:', error);
      setReflectionAnalysis({ dailyScore: 50, feedback: t('training.analysis_error') || '分析エラー' });
    } finally {
      setIsAnalyzing(false);
    }
  }

  const handleTrainingComplete = async (skipMood = false) => {
    stopBreathingSession();
    stopBgm();

    const today = getLocalDateString(new Date())
    const now = new Date().toISOString()

    try {
      if (!skipMood && finalMood && finalMood > 0) {
        await db.moodLogs.add({
          score: finalMood,
          date: today,
          time: now,
          created_at: now,
          source: 'training',
          is_local: true
        });
      }

      if (gratitudeText) {
        await db.gratitudeLogs.add({
          content: gratitudeText,
          date: today,
          created_at: now,
          is_local: true
        })
      }

      await db.breathingSessions.add({
        duration: totalTime,
        cycles: sessionCycle,
        date: today,
        activityType: 'training',
        created_at: now,
        is_local: true
      });

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('refreshLogData'));
      }
    } catch (e) {
      console.error("Failed to save to Dexie", e);
    }
    setTotalTime(0);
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
        <div className="w-full flex flex-col justify-center mt-2 mb-2">
          <h2 className="text-base font-bold text-text text-center mb-1 mt-1 tracking-tight">
            {t('training.breathing_title')}
          </h2>
          <p className="text-xs text-gray-500 text-center mb-1">
            {t('training.breathing_guide')}
          </p>
          <p className="text-xs text-text text-center mb-1">
            {t('breathing.cycle_5561')}
          </p>
        </div>
        <div className="w-full max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8 items-start">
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
                    aria-label="停止"
                  >
                    <Pause size={28} />
                  </button>
                )}
              </div>
            </div>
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
          <div className="col-span-1 md:col-span-2 flex flex-col items-center mt-8 gap-4">
            <button
              onClick={() => {
                stopBgm();
                setCurrentStep('reflection');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="w-1/2 bg-primary text-white px-8 py-3 rounded-full font-medium hover:bg-primary/80 transition-colors text-lg shadow-md mx-auto block"
            >
              {t('training.next')}
            </button>
            <div className="mt-2 text-center">
              <p className="text-xs text-gray-500 mb-2">{t('training.breathing_only_complete_guide')}</p>
              <button
                onClick={() => handleTrainingComplete(true)}
                className="w-1/2 text-white px-8 py-3 rounded-full font-medium transition-all text-lg shadow-md mx-auto block"
                style={{
                  backgroundColor: 'rgb(136, 166, 218)',
                  boxShadow: '0 0 15px rgba(90, 105, 130, 0.5)'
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

  const playTTS = async (text: string, questionId?: string) => {
    if (isPlaying) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      setIsPlaying(false);
      setCurrentPlayingQuestion(null);
      return;
    }

    try {
      setIsPlaying(true);
      setCurrentPlayingQuestion(questionId || 'feedback');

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

      if (response.status === 503) {
        if (typeof window !== 'undefined' && window.speechSynthesis) {
          const utterance = new SpeechSynthesisUtterance(text);
          const speechLang = language === 'ja' ? 'ja-JP' :
            language === 'en' ? 'en-US' :
              language === 'zh' ? 'zh-CN' :
                language === 'ko' ? 'ko-KR' : 'ja-JP';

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
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        try {
          const utterance = new SpeechSynthesisUtterance(text);
          utterance.onend = () => {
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
          <div className="flex space-x-2">
            <button
              onClick={() => handleReflectionAnswer(question.id, 'yes')}
              className={`flex-1 py-2 px-3 rounded-lg font-medium transition-all flex items-center justify-center gap-1 text-sm ${reflectionAnswers[question.id] === 'yes'
                ? 'text-white'
                : 'text-text hover:bg-gray-200'
                }`}
              style={{
                backgroundColor: reflectionAnswers[question.id] === 'yes'
                  ? 'rgb(136, 166, 218)'
                  : 'rgb(243, 244, 246)'
              }}
            >
              <Check size={16} />
              <span>{t('training.yes')}</span>
            </button>
            <button
              onClick={() => handleReflectionAnswer(question.id, 'neutral')}
              className={`flex-1 py-2 px-3 rounded-lg font-medium transition-all flex items-center justify-center gap-1 text-sm ${reflectionAnswers[question.id] === 'neutral'
                ? 'text-white'
                : 'text-text hover:bg-gray-200'
                }`}
              style={{
                backgroundColor: reflectionAnswers[question.id] === 'neutral'
                  ? 'rgb(156, 163, 175)'
                  : 'rgb(243, 244, 246)'
              }}
            >
              <span>{t('training.neutral')}</span>
            </button>
            <button
              onClick={() => handleReflectionAnswer(question.id, 'no')}
              className={`flex-1 py-2 px-3 rounded-lg font-medium transition-all flex items-center justify-center gap-1 text-sm ${reflectionAnswers[question.id] === 'no'
                ? 'bg-gray-500 text-white'
                : 'bg-gray-100 text-text hover:bg-gray-200'
                }`}
            >
              <X size={16} />
              <span>{t('training.no')}</span>
            </button>
          </div>
        </div>
      ))}

      {isAnalyzing && (
        <div className="text-center py-4">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          <p className="mt-2 text-text/70">{t('training.analyzing')}</p>
        </div>
      )}

      {(() => {
        const allAnswered = reflectionQuestions.every(q => reflectionAnswers[q.id] !== undefined)
        return (
          <>
            {!allAnswered && (
              <div className="text-center py-2">
                <p className="text-sm text-orange-600">{t('training.select_all')}</p>
              </div>
            )}
            <motion.button
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={allAnswered ? { scale: 1.05 } : {}}
              whileTap={allAnswered ? { scale: 0.95 } : {}}
              onClick={handleReflectionComplete}
              disabled={isAnalyzing || !allAnswered}
              className={`w-full py-3 rounded-full font-medium transition-colors flex items-center justify-center space-x-2 ${allAnswered && !isAnalyzing
                ? 'bg-primary text-white hover:bg-primary/80'
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
            >
              <span>{t('training.next')}</span>
              <ChevronRight size={20} />
            </motion.button>
          </>
        )
      })()}

    </motion.div>
  )

  useEffect(() => {
    if (typeof window !== 'undefined' && ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      (recognitionRef.current as any).continuous = false;
      (recognitionRef.current as any).interimResults = false;
      (recognitionRef.current as any).lang = language === 'ja' ? 'ja-JP' : 'en-US';
      setIsSpeechSupported(true);

      (recognitionRef.current as any).onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setGratitudeText(transcript);
        setIsListening(false);
      };
      (recognitionRef.current as any).onerror = (error: any) => {
        console.error('音声認識エラー:', error);
        setIsListening(false);
      };
      (recognitionRef.current as any).onend = () => {
        setIsListening(false);
      };
    }
  }, [language]);

  useEffect(() => {
    return () => {
      stopBgm();
    };
  }, []);

  const toggleSpeechRecognition = () => {
    if (!isSpeechSupported) {
      alert(t('speech.not_supported'));
      return;
    }
    if (isListening) {
      (recognitionRef.current as any)?.stop();
      setIsListening(false);
    } else {
      try {
        (recognitionRef.current as any)?.start();
        setIsListening(true);
      } catch (error) {
        setIsListening(false);
      }
    }
  };

  const renderMoodStep = () => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6 w-4/5 mx-auto"
    >
      <h2 className="text-xl font-medium text-text text-center mb-6">
        {t('training.mood_title')}
      </h2>

      <div className="glass-effect rounded-2xl p-6 w-4/5 mx-auto">
        <div className="flex justify-center mb-4">
          <div className="relative px-6 sm:px-8 lg:px-12 py-4 lg:py-6 rounded-3xl w-full flex items-center gap-4 lg:gap-6"
            style={{
              background: `radial-gradient(circle, ${getMoodColor(finalMood)}1A 0%, ${getMoodColor(finalMood)}0D 50%, transparent 100%)`,
              border: `1px solid ${getMoodColor(finalMood)}40`,
              justifyContent: 'center'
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
                  className="mood-slider w-full max-w-xs sm:max-w-sm md:max-w-md lg:max-w-lg xl:max-w-xl mx-auto"
                  style={{ '--mood-color': getMoodColor(finalMood) } as React.CSSProperties}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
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
        onClick={handleFinalAnalysisAndComplete}
        className="w-full bg-primary text-white py-3 rounded-full font-medium hover:bg-primary/80 transition-colors"
      >
        {t('training.analyze_and_complete') || '分析して完了'}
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

      {isAnalyzing ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-effect rounded-2xl p-6 space-y-4 max-w-2xl mx-auto"
        >
          <h3 className="text-lg font-bold text-text text-center mb-4">
            {t('training.analysis_title')}
          </h3>
          <div className="flex flex-col items-center justify-center py-8">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mb-4"></div>
            <p className="text-text/70">{t('training.analyzing') || '分析中...'}</p>
          </div>
        </motion.div>
      ) : reflectionAnalysis ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-effect rounded-2xl p-6 space-y-4 max-w-2xl mx-auto"
        >
          <h3 className="text-lg font-bold text-text text-center mb-4">
            {t('training.analysis_title')}
          </h3>

          <div className="bg-white/50 rounded-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <p className="text-lg font-medium text-text/70 text-center flex-1">{t('training.daily_score')}</p>
              <button
                onClick={() => {
                  const scoreText = language === 'ja'
                    ? `${t('training.daily_score')}は${reflectionAnalysis.dailyScore}点です`
                    : `${t('training.daily_score')}: ${reflectionAnalysis.dailyScore}`;
                  playTTS(scoreText, 'score');
                }}
                className="p-2 rounded-full hover:bg-white/70 transition-colors"
              >
                {isPlaying && currentPlayingQuestion === 'score' ? (
                  <VolumeX size={20} className="text-primary" />
                ) : (
                  <Volume2 size={20} className="text-primary" />
                )}
              </button>
            </div>
            <div className="flex flex-col items-center gap-4">
              <div className="w-full max-w-xs">
                <div className="flex-1 bg-gray-200 rounded-full h-6 relative">
                  <div
                    className="bg-gradient-to-r from-blue-400 to-blue-600 h-6 rounded-full transition-all flex items-center justify-end pr-2"
                    style={{ width: `${reflectionAnalysis.dailyScore}%` }}
                  >
                    <span className="text-white text-sm font-bold">
                      {reflectionAnalysis.dailyScore}
                    </span>
                  </div>
                </div>
              </div>
              <div className="text-center">
                <span className="text-4xl font-bold text-primary">
                  {reflectionAnalysis.dailyScore}
                </span>
                <span className="text-lg text-text/70 ml-2">/ 100</span>
              </div>
            </div>
          </div>

          <div className="bg-white/50 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-text/70">{t('training.feedback')}</p>
              <button
                onClick={() => {
                  const feedbackText = reflectionAnalysis.feedback?.replace(/\{[\s\S]*\}/g, '').trim() || reflectionAnalysis.feedback || '';
                  playTTS(feedbackText, 'feedback');
                }}
                className="p-2 rounded-full hover:bg-white/70 transition-colors"
              >
                {isPlaying && currentPlayingQuestion === 'feedback' ? (
                  <VolumeX size={18} className="text-primary" />
                ) : (
                  <Volume2 size={18} className="text-primary" />
                )}
              </button>
            </div>
            <ul className="text-text leading-relaxed text-left mb-4 space-y-2 list-disc list-inside">
              {(() => {
                let feedback = reflectionAnalysis.feedback?.replace(/\{[\s\S]*\}/g, '').trim() || reflectionAnalysis.feedback || '';
                feedback = feedback.replace(/^フィードバック[：:]\s*/i, '');

                const lines = feedback.split('\n').filter(line => line.trim());
                const listItems = lines
                  .map(line => {
                    const match = line.match(/^[-•]\s*(.+)$/);
                    return match ? match[1].trim() : line.trim();
                  })
                  .filter(item => item.length > 0);

                if (listItems.length === 0) {
                  const sentences = feedback.split(/[。\.\n]/).filter(s => s.trim());
                  return sentences.map((sentence, index) => (
                    <li key={index}>{sentence.trim()}</li>
                  ));
                }

                return listItems.map((item, index) => (
                  <li key={index}>{item}</li>
                ));
              })()}
            </ul>
            {reflectionAnalysis.itemFeedback && reflectionAnalysis.itemFeedback.length > 0 && (
              <div className="mt-4 space-y-3">
                <p className="text-sm font-medium text-text/70 mb-3">各項目の振り返り</p>
                <ul className="space-y-3">
                  {reflectionAnalysis.itemFeedback.map((item, index) => (
                    <li key={index} className="bg-white/70 rounded-lg p-4 border-l-4 border-primary/30">
                      <div className="space-y-2">
                        <div className="flex items-start gap-2">
                          <span className="text-primary font-bold text-sm">{index + 1}.</span>
                          <div className="flex-1">
                            <p className="text-sm font-medium text-text/80 mb-1">{item.question}</p>
                            <p className="text-xs text-text/60 mb-2">
                              <span className="font-medium">回答:</span> {item.answer} |
                              <span className="font-medium ml-2">意味:</span> {item.meaning}
                            </p>
                            <p className="text-sm text-text leading-relaxed">{item.feedback}</p>
                          </div>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </motion.div>
      ) : null}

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

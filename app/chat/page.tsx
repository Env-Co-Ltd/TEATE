'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useLanguage } from '../providers/LanguageProvider'
import { useSupabase } from '../providers/SupabaseProvider'
import { Header } from '../components/Header'
import { Send, Mic, MicOff, Volume2, VolumeX, User, History, X } from 'lucide-react'

interface Message {
  text?: string;
  textKey?: string;
  sender: 'user' | 'assistant';
  timestamp: string;
  isTyping?: boolean;
  isDangerous?: boolean;
}

interface ChatSession {
  session_id: string;
  first_message: string;
  last_message: string;
  message_count: number;
  messages: any[];
  is_local?: boolean;
}

interface ChatMessage {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
}



// Web Speech API の型定義
declare global {
  interface Window {
    webkitSpeechRecognition: any;
    SpeechRecognition: any;
  }
}

// 1. 型定義を追加
// グローバル宣言の下に以下を追加
// 型がなければ window.SpeechRecognition を any で扱う

type MySpeechRecognition = any;
type MySpeechRecognitionEvent = Event & { results: { [key: number]: { [key: number]: { transcript: string } } } }
type MySpeechRecognitionErrorEvent = Event & { error: string };

// 2. recognitionRef の型を MySpeechRecognition | null に
// 3. onresult, onerror の型を MySpeechRecognitionEvent, MySpeechRecognitionErrorEvent に
// 4. useEffect依存配列の関数宣言順を修正

export default function ChatPage() {
  const { user, supabase } = useSupabase()
  const { t, language } = useLanguage()
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [rabbitName, setRabbitName] = useState('ぴょん');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentPlayingMessage, setCurrentPlayingMessage] = useState<number | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [isSpeechSupported, setIsSpeechSupported] = useState(false);
  const [sessionId, setSessionId] = useState('');
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const recognitionRef = useRef<MySpeechRecognition | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesTopRef = useRef<HTMLDivElement>(null);
  const ttsAudioRef = useRef<HTMLAudioElement | null>(null);
  const [isTTSPlaying, setIsTTSPlaying] = useState(false);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const scrollToTop = () => {
    if (messagesTopRef.current) {
      const top = messagesTopRef.current.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: top - 60, behavior: "auto" }); // ヘッダー分下にずらす
    }
  };

  useEffect(() => {
    console.log('チャットページ初期化:', { user, language, rabbitName })
    loadChatHistory()
  }, [user, language])

  useEffect(() => {
    console.log('スクロール位置調整')
    scrollToBottom()
  }, [messages])

  // セッションIDを生成
  useEffect(() => {
    const newSessionId = `chat_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    setSessionId(newSessionId);
  }, []);

  // チャット履歴を読み込む関数
  const loadChatHistory = useCallback(async () => {
    if (!user || !sessionId) {
      // ユーザーがログインしていない場合は初期メッセージのみ表示
      setMessages([{
        text: t('chat.initialMessage') || 'こんにちは！何でもお話しください。',
        sender: 'assistant',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
      setIsLoadingHistory(false);
      return;
    }

    try {
      setIsLoadingHistory(true);
      const { data, error } = await supabase
        .from('chat_logs')
        .select('*')
        .eq('user_id', user.id)
        .eq('session_id', sessionId)
        .order('created_at', { ascending: true });

      if (error) {
        console.error('Error loading chat history:', error);
      } else {
        const historyMessages: Message[] = data.map((log: any) => ({
          text: log.message,
          sender: log.sender as 'user' | 'assistant',
          timestamp: new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }));

        // 履歴がない場合は初期メッセージを表示
        if (historyMessages.length === 0) {
          setMessages([{
            text: t('chat.initialMessage') || 'こんにちは！何でもお話しください。',
            sender: 'assistant',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          }]);
        } else {
          setMessages(historyMessages);
        }
      }
    } catch (error) {
      console.error('Error loading chat history:', error);
      setMessages([{
        text: t('chat.initialMessage') || 'こんにちは！何でもお話しください。',
        sender: 'assistant',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
    } finally {
      setIsLoadingHistory(false);
    }
  }, [user, sessionId, supabase, t]);

  // チャットセッション一覧を読み込む関数
  const loadChatSessions = useCallback(async (): Promise<void> => {
    if (!user) {
      // ローカルストレージからセッションを読み込み
      try {
        const localChatData = localStorage.getItem('chat_logs')
        if (localChatData) {
          const localChatLogs = JSON.parse(localChatData)
          const localSessionMap = new Map<string, ChatSession>()
          localChatLogs.forEach((log: any) => {
            if (!localSessionMap.has(log.session_id)) {
              localSessionMap.set(log.session_id, {
                session_id: log.session_id,
                first_message: log.created_at,
                last_message: log.created_at,
                message_count: 0,
                messages: [],
                is_local: true
              })
            }
            const session = localSessionMap.get(log.session_id)!
            session.message_count++
            session.messages.push(log)
            if (new Date(log.created_at) < new Date(session.first_message)) {
              session.first_message = log.created_at
            }
            if (new Date(log.created_at) > new Date(session.last_message)) {
              session.last_message = log.created_at
            }
          })
          setChatSessions(Array.from(localSessionMap.values()))
        }
      } catch (error) {
        console.error('Error parsing local chat logs:', error)
      }
      return;
    }

    try {
      const { data: chatData } = await supabase
        .from('chat_logs')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (chatData) {
        const sessionMap = new Map<string, ChatSession>()
        chatData.forEach((log: any) => {
          if (!sessionMap.has(log.session_id)) {
            sessionMap.set(log.session_id, {
              session_id: log.session_id,
              first_message: log.created_at,
              last_message: log.created_at,
              message_count: 0,
              messages: []
            })
          }
          const session = sessionMap.get(log.session_id)!
          session.message_count++
          session.messages.push(log)
          if (new Date(log.created_at) < new Date(session.first_message)) {
            session.first_message = log.created_at
          }
          if (new Date(log.created_at) > new Date(session.last_message)) {
            session.last_message = log.created_at
          }
        })
        setChatSessions(Array.from(sessionMap.values()))
      }
    } catch (error) {
      console.error('Error loading chat sessions:', error)
    }
  }, [user, supabase]);

  // 過去のチャット履歴を読み込み
  useEffect(() => {
    loadChatHistory()
    loadChatSessions()
  }, [loadChatHistory, loadChatSessions])

  // ウサギの名前をlocalStorageから取得
  useEffect(() => {
    const storedRabbitName = localStorage.getItem('rabbitName');
    if (storedRabbitName) {
      setRabbitName(storedRabbitName);
    }
  }, []);

  // ローカルストレージにユーザー名がない場合のみSupabaseから同期
  useEffect(() => {
    if (user && !localStorage.getItem('userName')) {
      let userName = ''
      if (user.user_metadata?.full_name) {
        userName = user.user_metadata.full_name
      } else if (user.email) {
        userName = user.email.split('@')[0]
      }
      
      if (userName) {
        console.log('Initial sync of user name from Supabase:', userName)
        localStorage.setItem('userName', userName)
      }
    }
  }, [user]);

  useEffect(() => {
    console.log('チャットページ初期化:', { user, language, rabbitName })
  }, [user, language, rabbitName])

  useEffect(() => {
    console.log('スクロール位置調整')
    scrollToBottom()
  }, [messages])

  // メッセージをデータベースに保存する関数
  const saveMessageToDatabase = async (message: string, sender: 'user' | 'assistant') => {
    if (!user || !sessionId) {
      // ユーザーがログインしていない場合はローカルストレージに保存
      const chatLogs = JSON.parse(localStorage.getItem('chat_logs') || '[]');
      const newLog = {
        id: `local_${Date.now()}`,
        user_id: 'local',
        session_id: sessionId,
        message,
        sender,
        timestamp: new Date().toISOString(),
        language,
        created_at: new Date().toISOString(),
        is_local: true
      };
      chatLogs.push(newLog);
      localStorage.setItem('chat_logs', JSON.stringify(chatLogs));
      return;
    }

    try {
      const { error } = await supabase
        .from('chat_logs')
        .insert({
          user_id: user.id,
          session_id: sessionId,
          message,
          sender,
          language
        });

      if (error) {
        console.error('Error saving message to database:', error);
      }
    } catch (error) {
      console.error('Error saving message to database:', error);
    }
  };

  // 履歴から会話を続ける
  const continueFromHistory = (session: ChatSession): void => {
    const sortedMessages = session.messages.sort((a: any, b: any) => 
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    )
    
    const historyMessages: Message[] = sortedMessages.map(log => ({
      text: log.message,
      sender: log.sender as 'user' | 'assistant',
      timestamp: new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }));

    setMessages(historyMessages);
    setSessionId(session.session_id);
    setShowHistoryModal(false);
  };

  // 音声認識の初期化
  useEffect(() => {
    if (typeof window !== 'undefined' && 'webkitSpeechRecognition' in window) {
      const SpeechRecognition = window.webkitSpeechRecognition || window.SpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = language === 'ja' ? 'ja-JP' : 'en-US';
      setIsSpeechSupported(true);

      recognitionRef.current.onresult = (event: MySpeechRecognitionEvent) => {
        const transcript = event.results[0][0].transcript;
        setInputValue(transcript);
        setIsListening(false);
      };

      recognitionRef.current.onerror = (event: MySpeechRecognitionErrorEvent) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }
  }, [language]);

  // 音声認識を開始/停止
  const toggleSpeechRecognition = () => {
    if (!isSpeechSupported) {
      alert(t('speech.not_supported') || 'お使いのブラウザは音声認識をサポートしていません。');
      return;
    }
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current?.start();
        setIsListening(true);
      } catch (error) {
        console.error('音声認識の開始に失敗:', error);
        setIsListening(false);
      }
    }
  };

  // TTSで音声を再生する関数
  const playTTS = async (text: string) => {
    // すでに再生中なら停止
    if (isTTSPlaying) {
      if (ttsAudioRef.current) {
        ttsAudioRef.current.pause();
        ttsAudioRef.current.currentTime = 0;
        ttsAudioRef.current = null;
      }
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setIsTTSPlaying(false);
      return;
    }
    // 再生前に必ず停止
    if (ttsAudioRef.current) {
      ttsAudioRef.current.pause();
      ttsAudioRef.current.currentTime = 0;
      ttsAudioRef.current = null;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsTTSPlaying(true);
    try {
      const response = await fetch('/api/openai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          type: 'tts',
          language,
          rabbitName
        }),
      })
      if (response.ok) {
        const audioBlob = await response.blob()
        const audioUrl = URL.createObjectURL(audioBlob)
        const audio = new Audio(audioUrl)
        ttsAudioRef.current = audio;
        audio.onended = () => {
          setIsTTSPlaying(false);
          ttsAudioRef.current = null;
        };
        audio.onerror = () => {
          setIsTTSPlaying(false);
          ttsAudioRef.current = null;
        };
        await audio.play()
      } else {
        // Fallback to browser speech synthesis
        if ('speechSynthesis' in window) {
          const utterance = new SpeechSynthesisUtterance(text)
          const voices = speechSynthesis.getVoices()
          const voice = voices.find(v => v.lang.startsWith(language)) || voices[0]
          if (voice) {
            utterance.voice = voice
          }
          utterance.rate = 0.9
          utterance.pitch = 1.1
          utterance.onend = () => setIsTTSPlaying(false);
          utterance.onerror = () => setIsTTSPlaying(false);
          speechSynthesis.speak(utterance)
        }
      }
    } catch (error) {
      setIsTTSPlaying(false);
      console.error('TTS error:', error)
      // Fallback to browser speech synthesis
      if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(text)
        utterance.onend = () => setIsTTSPlaying(false);
        utterance.onerror = () => setIsTTSPlaying(false);
        speechSynthesis.speak(utterance)
      }
    }
  }

  // 画面遷移時・アンマウント時にTTSを必ず停止
  useEffect(() => {
    return () => {
      if (ttsAudioRef.current) {
        ttsAudioRef.current.pause();
        ttsAudioRef.current.currentTime = 0;
        ttsAudioRef.current = null;
      }
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setIsTTSPlaying(false);
    };
  }, []);

  const handleSendMessage = async () => {
    if (inputValue.trim() === '' || isLoading) return;

    const userMessage: Message = {
      text: inputValue,
      sender: 'user',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    
    // ユーザーメッセージをデータベースに保存
    await saveMessageToDatabase(inputValue, 'user');
    
    const messageToSend = inputValue;
    setInputValue('');
    setIsLoading(true);

    // Add a typing indicator
    setMessages(prev => [...prev, { text: '...', sender: 'assistant', timestamp: '', isTyping: true }]);

    try {
      console.log('Sending chat request:', { message: messageToSend, type: 'chat', language, rabbitName });
      
      const response = await fetch('/api/openai', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          message: messageToSend, 
          type: 'chat', 
          language: language,
          rabbitName: rabbitName 
        }),
      });

      console.log('API response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('API Error:', errorText);
        throw new Error(`API request failed: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      console.log('API response data:', data);
      
      const assistantMessage: Message = {
        text: data.response,
        sender: 'assistant',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isDangerous: data.isDangerous // 危険な内容フラグを追加
      };

      // Replace typing indicator with the actual message
      setMessages(prev => [...prev.filter(msg => !msg.isTyping), assistantMessage]);

      // アシスタントメッセージをデータベースに保存
      await saveMessageToDatabase(data.response, 'assistant');

    } catch (error) {
      console.error('Failed to get response from OpenAI:', error);
      const errorMessage: Message = {
        text: t('chat.errorMessage') || 'エラーが発生しました。しばらく待ってからもう一度お試しください。',
        sender: 'assistant',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      // Replace typing indicator with error message
      setMessages(prev => [...prev.filter(msg => !msg.isTyping), errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSendMessage();
    }
  };

  // チャット履歴や初期化時に一番上へスクロール
  useEffect(() => {
    scrollToTop();
  }, [messages.length]);

  if (isLoadingHistory) {
    return (
      <div className="flex flex-col h-screen bg-gray-50">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-text/60">{t('chat.loading_history')}</p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <>
      <Header />
      <div className="flex flex-col min-h-screen bg-background">
        <main className="flex-1 flex flex-col">
          <div className="flex-1 flex flex-col p-4 overflow-y-auto" style={{ paddingTop: '60px', paddingBottom: '100px' }}>
            <div className="max-w-3xl w-full mx-auto space-y-6">
              
              {/* メッセージ表示エリア */}
              <div ref={messagesTopRef} />
              <div className="h-[40px] sm:h-[60px]" /> {/* ヘッダー分の余白（レスポンシブ） */}
              {messages.map((msg, index) => (
                <div key={index} className={`flex items-end gap-2 ${msg.sender === 'user' ? 'justify-end' : ''}`}>
                  {msg.sender === 'assistant' && (
                    <div className="w-10 h-10 rounded-full bg-text flex items-center justify-center flex-shrink-0">
                      <img src="/app_images/rabbit-chat.png" alt="assistant" className="w-9 h-9 object-cover" />
                    </div>
                  )}
                  
                  <div 
                    className={`px-4 py-2 rounded-2xl max-w-[70%] text-white ${msg.sender === 'user' ? 'rounded-br-none' : 'rounded-bl-none'} ${msg.isDangerous ? 'border-2 border-red-400 shadow-lg' : ''}`}
                    style={{ 
                      backgroundColor: msg.sender === 'user' ? 'rgb(58, 70, 100)' : msg.isDangerous ? '#fef2f2' : 'white',
                      color: msg.sender === 'user' ? 'white' : msg.isDangerous ? '#dc2626' : 'rgb(58, 70, 100)',
                      border: msg.sender === 'assistant' && !msg.isDangerous ? '1px solid #e5e7eb' : 'none'
                    }}
                  >
                    {msg.isTyping ? (
                      <div className="flex items-center justify-center space-x-1">
                        <span className="w-2 h-2 bg-gray-400 rounded-full animate-pulse [animation-delay:-0.3s]"></span>
                        <span className="w-2 h-2 bg-gray-400 rounded-full animate-pulse [animation-delay:-0.15s]"></span>
                        <span className="w-2 h-2 bg-gray-400 rounded-full animate-pulse"></span>
                      </div>
                    ) : (
                      <div className="flex items-start gap-2">
                        <div className="text-sm leading-relaxed flex-1">
                          {msg.isDangerous ? (
                            // 危険な内容の場合は改行を適切に表示
                            <div className="space-y-2">
                              {(msg.textKey ? t(msg.textKey) : msg.text || '').split('\n').map((line, lineIndex) => (
                                <div key={lineIndex}>
                                  {line.startsWith('📞 **') ? (
                                    <div className="font-semibold text-red-700 mt-2">{line}</div>
                                  ) : line.startsWith('⚠️') ? (
                                    <div className="font-semibold text-red-800 mt-3 p-2 bg-red-100 rounded">{line}</div>
                                  ) : line.startsWith('🚨') ? (
                                    <div className="font-bold text-red-800 text-lg">{line}</div>
                                  ) : (
                                    <div>{line}</div>
                                  )}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p>{msg.textKey ? t(msg.textKey) : msg.text}</p>
                          )}
                        </div>
                        {msg.sender === 'assistant' && (
                          <button 
                            onClick={() => playTTS(msg.textKey ? t(msg.textKey) : msg.text || '')}
                            className="flex-shrink-0 p-2 rounded-full bg-blue-100 hover:bg-blue-200 transition-colors text-blue-600"
                            title={isTTSPlaying ? '音声を停止' : '音声で再生'}
                          >
                            {isTTSPlaying ? (
                              <VolumeX size={16} />
                            ) : (
                              <Volume2 size={16} />
                            )}
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {msg.sender === 'user' && (
                    <div className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center text-white flex-shrink-0 self-start">
                      <User size={20} />
                    </div>
                  )}
                  <span className="text-xs text-gray-400 self-end">{msg.timestamp}</span>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
          </div>
        </main>
        {/* フッター */}
        <footer className="relative mt-auto p-4 bg-background border-t border-border-color">
          <div className="max-w-3xl mx-auto flex items-center space-x-2 sm:space-x-4">
            <button
              onClick={() => setShowHistoryModal(true)}
              className="p-2 text-text/70 hover:text-primary transition-colors"
            >
              <History size={20} />
            </button>
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={t('chat.placeholder')}
              className="flex-1 w-full px-4 py-2 text-xs sm:text-sm text-gray-800 bg-gray-100 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-400 placeholder:text-xs sm:placeholder:text-sm"
              disabled={isLoading}
            />
            {isSpeechSupported && (
              <button 
                onClick={toggleSpeechRecognition}
                className={`p-2 rounded-full transition-colors ${
                  isListening 
                    ? 'bg-red-500 text-white' 
                    : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
                }`}
                title={isListening ? '音声認識を停止' : '音声で入力'}
                disabled={isLoading}
              >
                {isListening ? <MicOff size={20} /> : <Mic size={20} />}
              </button>
            )}
            <button
              onClick={handleSendMessage}
              className="p-2 rounded-full text-white transition-colors disabled:opacity-50"
              style={{ backgroundColor: 'rgb(58, 70, 100)' }}
              disabled={!inputValue.trim() || isLoading}
            >
              <Send size={20} />
            </button>
          </div>
        </footer>
      </div>

      {/* 履歴モーダル */}
      {showHistoryModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full max-h-96 overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-text">{t('chat.history.title')}</h3>
              <button
                onClick={() => setShowHistoryModal(false)}
                className="text-text/60 hover:text-text transition-colors"
              >
                <X size={24} />
              </button>
            </div>
            
            <div className="space-y-3">
              {chatSessions.length > 0 ? (
                chatSessions.map((session, index) => (
                  <div 
                    key={index} 
                    className="p-3 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors"
                    onClick={() => continueFromHistory(session)}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-text">
                          {new Date(session.first_message).toLocaleDateString([], { 
                            month: '2-digit', 
                            day: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                        {session.is_local && (
                          <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full">
                            {t('chat.local_storage')}
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-gray-500">
                        {session.message_count} {t('chat.messages')}
                      </span>
                    </div>
                    <div className="text-xs text-gray-500">
                      {t('chat.last_message')}: {new Date(session.last_message).toLocaleTimeString([], { 
                        hour: '2-digit', 
                        minute: '2-digit' 
                      })}
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8">
                  <p className="text-text/60">{t('chat.no_history')}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
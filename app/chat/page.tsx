'use client'

import { useState, useEffect, useRef } from 'react'
import { Header } from '../components/Header'
import { useSupabase } from '../providers/SupabaseProvider'
import { useLanguage } from '../providers/LanguageProvider'
import { Send, User, Volume2, VolumeX, Mic, MicOff } from 'lucide-react'

interface Message {
  text?: string;
  textKey?: string;
  sender: 'user' | 'assistant';
  timestamp: string;
  isTyping?: boolean;
}

// Web Speech API の型定義
declare global {
  interface Window {
    webkitSpeechRecognition: any;
    SpeechRecognition: any;
  }
}

export default function ChatPage() {
  const { user } = useSupabase()
  const { t, language } = useLanguage()
  const [messages, setMessages] = useState<Message[]>([
    {
      text: t('chat.initialMessage'),
      sender: 'assistant',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [rabbitName, setRabbitName] = useState('ぴょん');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentPlayingMessage, setCurrentPlayingMessage] = useState<number | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [isSpeechSupported, setIsSpeechSupported] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const recognitionRef = useRef<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // 音声認識の初期化
  useEffect(() => {
    if (typeof window !== 'undefined' && 'webkitSpeechRecognition' in window) {
      const SpeechRecognition = window.webkitSpeechRecognition || window.SpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = language === 'ja' ? 'ja-JP' : 'en-US';
      setIsSpeechSupported(true);

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInputValue(transcript);
        setIsListening(false);
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }
  }, [language]);

  // ウサギの名前をlocalStorageから取得
  useEffect(() => {
    const storedRabbitName = localStorage.getItem('rabbitName');
    if (storedRabbitName) {
      setRabbitName(storedRabbitName);
    }
  }, []);

  // 音声認識を開始/停止
  const toggleSpeechRecognition = () => {
    if (!isSpeechSupported) {
      alert('お使いのブラウザは音声認識をサポートしていません。');
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      recognitionRef.current?.start();
      setIsListening(true);
    }
  };

  // TTSで音声を再生する関数
  const playTTS = async (text: string, messageIndex: number) => {
    if (isPlaying) {
      // 既に再生中の場合は停止
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      setIsPlaying(false);
      setCurrentPlayingMessage(null);
      return;
    }

    try {
      setIsPlaying(true);
      setCurrentPlayingMessage(messageIndex);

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

      if (!response.ok) {
        throw new Error('TTS API request failed');
      }

      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      
      if (audioRef.current) {
        audioRef.current.pause();
      }
      
      audioRef.current = new Audio(audioUrl);
      audioRef.current.onended = () => {
        setIsPlaying(false);
        setCurrentPlayingMessage(null);
        URL.revokeObjectURL(audioUrl);
      };
      audioRef.current.onerror = () => {
        setIsPlaying(false);
        setCurrentPlayingMessage(null);
        URL.revokeObjectURL(audioUrl);
      };
      
      await audioRef.current.play();
    } catch (error) {
      console.error('Failed to play TTS:', error);
      setIsPlaying(false);
      setCurrentPlayingMessage(null);
    }
  };

  const handleSendMessage = async () => {
    if (inputValue.trim() === '' || isLoading) return;

    const userMessage: Message = {
      text: inputValue,
      sender: 'user',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInputValue('');
    setIsLoading(true);

    // Add a typing indicator
    setMessages(prev => [...prev, { text: '...', sender: 'assistant', timestamp: '', isTyping: true }]);

    try {
      const response = await fetch('/api/openai', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          message: inputValue, 
          type: 'chat', 
          language: language,
          rabbitName: rabbitName 
        }),
      });

      if (!response.ok) {
        throw new Error('API request failed');
      }

      const data = await response.json();
      const assistantMessage: Message = {
        text: data.response,
        sender: 'assistant',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      // Replace typing indicator with the actual message
      setMessages(prev => [...prev.filter(msg => !msg.isTyping), assistantMessage]);

    } catch (error) {
      console.error('Failed to get response from OpenAI:', error);
      const errorMessage: Message = {
        textKey: 'chat.errorMessage',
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

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      <Header />
      <main className="flex-1 p-4 space-y-4 overflow-y-auto">
        {messages.map((msg, index) => (
          <div key={index} className={`flex items-end gap-2 ${msg.sender === 'user' ? 'justify-end' : ''}`}>
            {msg.sender === 'assistant' && (
              <div className="w-10 h-10 rounded-full bg-text flex items-center justify-center flex-shrink-0">
                <img src="/rabbit-chat.png" alt="assistant" className="w-9 h-9 object-cover" />
            </div>
            )}
            
            <div 
              className={`px-4 py-2 rounded-2xl max-w-[70%] text-white ${msg.sender === 'user' ? 'rounded-br-none' : 'rounded-bl-none'}`}
              style={{ 
                backgroundColor: msg.sender === 'user' ? 'rgb(58, 70, 100)' : 'white',
                color: msg.sender === 'user' ? 'white' : 'rgb(58, 70, 100)',
                border: msg.sender === 'assistant' ? '1px solid #e5e7eb' : 'none'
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
                  <p className="text-sm leading-relaxed flex-1">{msg.textKey ? t(msg.textKey) : msg.text}</p>
                  {msg.sender === 'assistant' && (
                    <button
                      onClick={() => playTTS(msg.textKey ? t(msg.textKey) : msg.text || '', index)}
                      className="flex-shrink-0 p-2 rounded-full bg-blue-100 hover:bg-blue-200 transition-colors text-blue-600"
                      title={isPlaying && currentPlayingMessage === index ? '音声を停止' : '音声で再生'}
                    >
                      {isPlaying && currentPlayingMessage === index ? (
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
      </main>
      <footer className="bg-white border-t border-gray-200 px-4 py-3">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={handleKeyPress}
            placeholder={t('chat.placeholder')}
            className="flex-1 w-full px-4 py-2 text-sm text-gray-800 bg-gray-100 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-400"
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
  )
}
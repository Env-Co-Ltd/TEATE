'use client'

import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Send, Mic, MicOff, Volume2, VolumeX } from 'lucide-react'
import { Header } from '../components/Header'



interface Message {
  id: string
  text: string
  sender: 'user' | 'rabbit'
  timestamp: Date
}

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: 'こんにちは！今日はどんな気分ですか？何でも話してくださいね。',
      sender: 'rabbit',
      timestamp: new Date()
    }
  ])
  const [inputText, setInputText] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const recognitionRef = useRef<any>(null)

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  useEffect(() => {
    // Initialize speech recognition
    if ('webkitSpeechRecognition' in window) {
      recognitionRef.current = new (window as any).webkitSpeechRecognition()
      recognitionRef.current.continuous = false
      recognitionRef.current.interimResults = false
      recognitionRef.current.lang = 'ja-JP'
      
      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript
        setInputText(transcript)
        setIsListening(false)
      }
      
      recognitionRef.current.onerror = () => {
        setIsListening(false)
      }
      
      recognitionRef.current.onend = () => {
        setIsListening(false)
      }
    }
  }, [])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const generateRabbitResponse = async (userMessage: string): Promise<string> => {
    // Mock OpenAI GPT response for demo
    // In production, use OpenAI API
    const responses = [
      'そうなんですね。あなたの気持ちがよく分かります。',
      'それは大変でしたね。でも、あなたは頑張っていると思います。',
      'そんな風に感じることもありますよね。無理しなくていいんですよ。',
      'あなたの話を聞いていると、とても優しい人だなと思います。',
      '今日はお疲れさまでした。ゆっくり休んでくださいね。',
      'そのお気持ち、とてもよく分かります。一人じゃないですよ。',
      'あなたのペースで大丈夫です。焦らなくていいんです。'
    ]
    
    return new Promise((resolve) => {
      setTimeout(() => {
        const randomResponse = responses[Math.floor(Math.random() * responses.length)]
        resolve(randomResponse)
      }, 1000 + Math.random() * 2000)
    })
  }

  const speakText = async (text: string) => {
    if ('speechSynthesis' in window && !isMuted) {
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = 'ja-JP'
      utterance.rate = 0.9
      utterance.pitch = 1.1
      speechSynthesis.speak(utterance)
    }
  }

  const handleSendMessage = async () => {
    if (!inputText.trim() || isLoading) return

    const userMessage: Message = {
      id: Date.now().toString(),
      text: inputText,
      sender: 'user',
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setInputText('')
    setIsLoading(true)

    try {
      const response = await generateRabbitResponse(inputText)
      
      const rabbitMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: response,
        sender: 'rabbit',
        timestamp: new Date()
      }

      setMessages(prev => [...prev, rabbitMessage])
      
      // Speak the response
      await speakText(response)
    } catch (error) {
      console.error('Error generating response:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleVoiceInput = () => {
    if (!recognitionRef.current) return

    if (isListening) {
      recognitionRef.current.stop()
      setIsListening(false)
    } else {
      recognitionRef.current.start()
      setIsListening(true)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'linear-gradient(135deg, rgba(166, 218, 244, 0.15) 0%, rgba(241, 191, 255, 0.15) 100%)' }}>
      {/* ヘッダー */}
      <Header />
      
      {/* メインコンテンツ */}
      <div className="flex-1 flex justify-center items-start" style={{ paddingLeft: '5%', paddingRight: '5%' }}>
        <div className="w-full max-w-2xl h-screen flex flex-col pb-20" style={{ margin: '0 auto' }}>
        {/* Header */}
        <div className="text-center mb-4 flex-shrink-0">
          <div className="flex items-center justify-center space-x-4 mb-2">
            <img
              src="/rabbit-stay.png"
              alt="Rabbit"
              className="w-12 h-12"
            />
            <div>
              <h1 className="text-xl font-medium text-text">ぴょんとお話</h1>
              <p className="text-sm text-text/70">何でも話してくださいね</p>
            </div>
            <button
              onClick={() => setIsMuted(!isMuted)}
              className="p-2 rounded-full hover:bg-gray-100 transition-colors"
            >
              {isMuted ? <VolumeX className="w-5 h-5 text-text/60" /> : <Volume2 className="w-5 h-5 text-text" />}
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto space-y-4 mb-4">
          <AnimatePresence>
            {messages.map((message) => (
              <motion.div
                key={message.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-xs lg:max-w-md px-4 py-3 rounded-2xl ${
                    message.sender === 'user'
                      ? 'bg-primary text-white'
                      : 'glass-effect text-text'
                  }`}
                >
                  <p className="text-sm">{message.text}</p>
                  <p className={`text-xs mt-1 ${
                    message.sender === 'user' ? 'text-white/70' : 'text-text/50'
                  }`}>
                    {message.timestamp.toLocaleTimeString('ja-JP', { 
                      hour: '2-digit', 
                      minute: '2-digit' 
                    })}
                  </p>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          
          {isLoading && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex justify-start"
            >
              <div className="glass-effect max-w-xs px-4 py-3 rounded-2xl">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-text/40 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-text/40 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                  <div className="w-2 h-2 bg-text/40 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                </div>
              </div>
            </motion.div>
          )}
          
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="flex-shrink-0">
          <div className="glass-effect rounded-2xl p-3 flex items-end space-x-3">
            <textarea
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="メッセージを入力..."
              className="flex-1 resize-none bg-transparent border-none outline-none text-text placeholder-text/50 max-h-20"
              rows={1}
              disabled={isLoading}
            />
            
            <div className="flex space-x-2">
              <button
                onClick={handleVoiceInput}
                className={`p-2 rounded-full transition-colors ${
                  isListening 
                    ? 'bg-red-500 text-white' 
                    : 'hover:bg-gray-100 text-text/60'
                }`}
              >
                {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>
              
              <button
                onClick={handleSendMessage}
                disabled={!inputText.trim() || isLoading}
                className="p-2 rounded-full bg-primary text-white hover:bg-primary/80 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
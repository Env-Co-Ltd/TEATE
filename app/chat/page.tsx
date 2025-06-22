'use client'

import { useState, useEffect, useRef } from 'react'
import { Header } from '../components/Header'
import { useSupabase } from '../providers/SupabaseProvider'
import { useLanguage } from '../providers/LanguageProvider'
import { Send, User } from 'lucide-react'

interface Message {
  text?: string;
  textKey?: string;
  sender: 'user' | 'assistant';
  timestamp: string;
  isTyping?: boolean;
}

export default function ChatPage() {
  const { user } = useSupabase()
  const { t, language } = useLanguage()
  const [messages, setMessages] = useState<Message[]>([
    {
      textKey: 'chat.initialMessage',
      sender: 'assistant',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);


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
        body: JSON.stringify({ message: inputValue, type: 'chat', language: language }),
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
                <p className="text-sm leading-relaxed">{msg.textKey ? t(msg.textKey) : msg.text}</p>
              )}
            </div>

            {msg.sender === 'user' && (
              <div className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center text-white flex-shrink-0 self-start">
                <User className="w-5 h-5" />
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
              <button
                onClick={handleSendMessage}
            className="p-2 rounded-full text-white transition-colors disabled:opacity-50"
            style={{ backgroundColor: 'rgb(58, 70, 100)' }}
            disabled={!inputValue.trim() || isLoading}
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
      </footer>
    </div>
  )
}
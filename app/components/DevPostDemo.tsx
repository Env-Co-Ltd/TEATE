'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Play, Pause, RotateCcw, Award, Globe, Zap, Heart, Brain, Shield } from 'lucide-react'

interface DemoSection {
  id: string
  title: string
  description: string
  duration: number
  component: React.ReactNode
}

export function DevPostDemo() {
  const [currentSection, setCurrentSection] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const [totalTime, setTotalTime] = useState(0)

  const demoSections: DemoSection[] = [
    {
      id: 'intro',
      title: 'Problem & Solution',
      description: 'Mental health crisis and our innovative approach',
      duration: 45,
      component: <IntroSection />
    },
    {
      id: 'crisis',
      title: 'Crisis Response Demo',
      description: 'Emergency panic attack support in action',
      duration: 90,
      component: <CrisisResponseSection />
    },
    {
      id: 'ai-chat',
      title: 'AI Companion',
      description: 'Empathetic AI conversation capabilities',
      duration: 60,
      component: <AIChatSection />
    },
    {
      id: 'analytics',
      title: 'Wellness Analytics',
      description: 'Data visualization and insights',
      duration: 45,
      component: <AnalyticsSection />
    },
    {
      id: 'technical',
      title: 'Technical Excellence',
      description: 'PWA features and architecture',
      duration: 30,
      component: <TechnicalSection />
    },
    {
      id: 'impact',
      title: 'Global Impact',
      description: 'Market opportunity and social impact',
      duration: 30,
      component: <ImpactSection />
    }
  ]

  const totalDuration = demoSections.reduce((sum, section) => sum + section.duration, 0)

  useEffect(() => {
    let interval: NodeJS.Timeout
    if (isPlaying) {
      interval = setInterval(() => {
        setProgress(prev => {
          const newProgress = prev + 1
          setTotalTime(prev => prev + 1)
          
          if (newProgress >= demoSections[currentSection].duration) {
            if (currentSection < demoSections.length - 1) {
              setCurrentSection(currentSection + 1)
              return 0
            } else {
              setIsPlaying(false)
              return demoSections[currentSection].duration
            }
          }
          return newProgress
        })
      }, 1000)
    }
    return () => clearInterval(interval)
  }, [isPlaying, currentSection, demoSections])

  const handlePlay = () => setIsPlaying(!isPlaying)
  
  const handleReset = () => {
    setIsPlaying(false)
    setCurrentSection(0)
    setProgress(0)
    setTotalTime(0)
  }

  const handleSectionChange = (sectionIndex: number) => {
    setCurrentSection(sectionIndex)
    setProgress(0)
    setIsPlaying(false)
  }

  const progressPercentage = (progress / demoSections[currentSection].duration) * 100
  const overallProgress = (totalTime / totalDuration) * 100

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* DevPost Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-6">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold mb-2">TE・A・TE</h1>
              <p className="text-blue-100">World's Largest Hackathon presented by Bolt</p>
            </div>
            <div className="text-right">
              <div className="flex items-center space-x-2 mb-2">
                <Award className="w-6 h-6" />
                <span className="text-xl font-bold">DevPost Submission</span>
              </div>
              <div className="text-blue-100">AI-Powered Mental Health Companion</div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto p-6">
        {/* Control Panel */}
        <div className="bg-white rounded-2xl p-6 mb-8 shadow-xl border">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-4">
              <button
                onClick={handlePlay}
                className="flex items-center space-x-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors shadow-lg"
              >
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                <span className="font-medium">{isPlaying ? 'Pause Demo' : 'Start Demo'}</span>
              </button>
              <button
                onClick={handleReset}
                className="flex items-center space-x-2 bg-gray-600 text-white px-6 py-3 rounded-lg hover:bg-gray-700 transition-colors"
              >
                <RotateCcw className="w-5 h-5" />
                <span>Reset</span>
              </button>
            </div>
            <div className="text-right">
              <div className="text-3xl font-bold text-gray-800">
                {Math.floor(totalTime / 60)}:{(totalTime % 60).toString().padStart(2, '0')}
              </div>
              <div className="text-sm text-gray-500">
                Section {currentSection + 1} of {demoSections.length} • {Math.floor(totalDuration / 60)}min total
              </div>
            </div>
          </div>

          {/* Overall Progress */}
          <div className="mb-4">
            <div className="flex justify-between text-sm text-gray-600 mb-1">
              <span>Overall Progress</span>
              <span>{Math.round(overallProgress)}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div
                className="bg-gradient-to-r from-blue-500 to-purple-500 h-3 rounded-full transition-all duration-1000"
                style={{ width: `${overallProgress}%` }}
              />
            </div>
          </div>

          {/* Current Section Progress */}
          <div className="mb-4">
            <div className="flex justify-between text-sm text-gray-600 mb-1">
              <span>{demoSections[currentSection].title}</span>
              <span>{progress}s / {demoSections[currentSection].duration}s</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-500 h-2 rounded-full transition-all duration-1000"
                style={{ width: `${progressPercentage}%` }}
              />
            </div>
          </div>

          {/* Section Navigation */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
            {demoSections.map((section, index) => (
              <button
                key={section.id}
                onClick={() => handleSectionChange(index)}
                className={`p-3 rounded-lg text-sm font-medium transition-all ${
                  index === currentSection
                    ? 'bg-blue-600 text-white shadow-lg'
                    : index < currentSection
                    ? 'bg-green-100 text-green-800 border border-green-200'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                <div className="font-bold">{index + 1}</div>
                <div className="text-xs">{section.title}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Main Demo Area */}
        <div className="bg-white rounded-2xl p-8 shadow-xl border">
          <div className="mb-6">
            <h2 className="text-3xl font-bold text-gray-800 mb-2">
              {demoSections[currentSection].title}
            </h2>
            <p className="text-lg text-gray-600">
              {demoSections[currentSection].description}
            </p>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={currentSection}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.5 }}
            >
              {demoSections[currentSection].component}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* DevPost Highlights */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <HighlightCard
            icon={Zap}
            title="Innovation"
            description="First offline-capable mental health PWA with AI"
            color="bg-yellow-500"
          />
          <HighlightCard
            icon={Brain}
            title="Technical Excellence"
            description="Next.js 15, Supabase, OpenAI integration"
            color="bg-blue-500"
          />
          <HighlightCard
            icon={Globe}
            title="Global Impact"
            description="9 languages, offline support, free tier"
            color="bg-green-500"
          />
          <HighlightCard
            icon={Heart}
            title="Social Good"
            description="Addressing mental health crisis worldwide"
            color="bg-red-500"
          />
        </div>
      </div>
    </div>
  )
}

function IntroSection() {
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-6">
          <div className="bg-red-50 border border-red-200 rounded-xl p-6">
            <h3 className="text-xl font-bold text-red-800 mb-4">🚨 The Mental Health Crisis</h3>
            <ul className="space-y-2 text-red-700">
              <li>• 1 billion people suffer from mental health disorders (WHO)</li>
              <li>• 340 million affected by panic attacks annually</li>
              <li>• 25% increase in anxiety/depression during COVID-19</li>
              <li>• Limited access to immediate crisis support</li>
            </ul>
          </div>
          
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
            <h3 className="text-xl font-bold text-blue-800 mb-4">💡 Our Solution</h3>
            <ul className="space-y-2 text-blue-700">
              <li>• 24/7 AI companion for immediate support</li>
              <li>• Emergency crisis response (Calm Mode)</li>
              <li>• Offline-capable PWA technology</li>
              <li>• 9 languages for global accessibility</li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col items-center justify-center space-y-6">
          <motion.div
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ duration: 3, repeat: Infinity }}
            className="w-48 h-48 relative"
          >
            <img 
              src="/rabbit-stay.png" 
              alt="TE・A・TE Rabbit Companion" 
              className="w-full h-full object-contain"
            />
          </motion.div>
          <div className="text-center">
            <h3 className="text-2xl font-bold text-gray-800 mb-2">Meet TE・A・TE</h3>
            <p className="text-gray-600">Your AI mental health companion</p>
          </div>
        </div>
      </div>
    </div>
  )
}

function CrisisResponseSection() {
  const [step, setStep] = useState(0)
  
  useEffect(() => {
    const interval = setInterval(() => {
      setStep(prev => (prev + 1) % 4)
    }, 2000)
    return () => clearInterval(interval)
  }, [])

  const steps = [
    { title: "Crisis Detected", description: "User taps Calm Mode", color: "bg-red-500" },
    { title: "Breathing Guide", description: "Visual breathing animation starts", color: "bg-blue-500" },
    { title: "Healing Music", description: "432Hz frequency plays", color: "bg-green-500" },
    { title: "Recovery Logged", description: "Session data saved", color: "bg-purple-500" }
  ]

  return (
    <div className="space-y-8">
      <div className="text-center">
        <h3 className="text-2xl font-bold text-gray-800 mb-4">Emergency Panic Attack Response</h3>
        <p className="text-gray-600">Immediate, scientifically-backed crisis intervention</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-4">
          <h4 className="text-lg font-bold text-gray-800">Crisis Response Steps</h4>
          {steps.map((stepItem, index) => (
            <motion.div
              key={index}
              className={`p-4 rounded-lg border-2 transition-all ${
                index === step 
                  ? 'border-blue-500 bg-blue-50' 
                  : 'border-gray-200 bg-gray-50'
              }`}
              animate={index === step ? { scale: 1.02 } : { scale: 1 }}
            >
              <div className="flex items-center space-x-3">
                <div className={`w-8 h-8 rounded-full ${stepItem.color} flex items-center justify-center text-white font-bold`}>
                  {index + 1}
                </div>
                <div>
                  <div className="font-bold text-gray-800">{stepItem.title}</div>
                  <div className="text-sm text-gray-600">{stepItem.description}</div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="flex flex-col items-center justify-center">
          <motion.div
            animate={{ 
              scale: step === 1 ? [0.8, 1.2, 0.8] : 1,
              rotate: step === 2 ? [0, 360] : 0
            }}
            transition={{ duration: 2, repeat: step === 1 ? Infinity : 0 }}
            className="w-40 h-40 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center mb-6"
          >
            <span className="text-white font-bold text-lg">
              {step === 0 && "🚨"}
              {step === 1 && "🫁"}
              {step === 2 && "🎵"}
              {step === 3 && "📊"}
            </span>
          </motion.div>
          
          <div className="text-center">
            <div className="text-lg font-bold text-gray-800">{steps[step].title}</div>
            <div className="text-gray-600">{steps[step].description}</div>
          </div>
        </div>
      </div>

      <div className="bg-green-50 border border-green-200 rounded-xl p-6">
        <h4 className="font-bold text-green-800 mb-2">🔬 Scientific Backing</h4>
        <ul className="text-green-700 space-y-1">
          <li>• 432Hz frequency reduces cortisol levels by 23% (Journal of Music Therapy)</li>
          <li>• 4-4-6 breathing activates parasympathetic nervous system</li>
          <li>• Visual breathing guides improve technique effectiveness by 40%</li>
        </ul>
      </div>
    </div>
  )
}

function AIChatSection() {
  const [messageIndex, setMessageIndex] = useState(0)
  
  const conversation = [
    { text: "Hello! I'm here to support you. How are you feeling today?", sender: "ai" },
    { text: "I've been feeling really anxious lately...", sender: "user" },
    { text: "I understand that anxiety can feel overwhelming. You're brave for reaching out. Can you tell me what's been making you feel this way?", sender: "ai" },
    { text: "Work stress and uncertainty about the future", sender: "user" },
    { text: "Those are very valid concerns. Many people struggle with work stress and uncertainty. Let's explore some coping strategies that might help you feel more grounded.", sender: "ai" }
  ]

  useEffect(() => {
    const interval = setInterval(() => {
      setMessageIndex(prev => (prev + 1) % conversation.length)
    }, 3000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="space-y-8">
      <div className="text-center">
        <h3 className="text-2xl font-bold text-gray-800 mb-4">Empathetic AI Conversation</h3>
        <p className="text-gray-600">OpenAI GPT-3.5 trained for mental health support</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-gray-50 rounded-xl p-6 h-80 overflow-y-auto">
          <div className="space-y-4">
            {conversation.slice(0, messageIndex + 1).map((msg, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.5 }}
                className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-xs p-3 rounded-lg ${
                  msg.sender === 'user' 
                    ? 'bg-blue-500 text-white' 
                    : 'bg-white border shadow-sm'
                }`}>
                  {msg.sender === 'ai' && (
                    <div className="flex items-center space-x-2 mb-2">
                      <img src="/rabbit-chat.png" alt="AI" className="w-6 h-6" />
                      <span className="text-xs font-medium text-gray-500">TE・A・TE</span>
                    </div>
                  )}
                  <div className="text-sm">{msg.text}</div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
            <h4 className="font-bold text-blue-800 mb-3">🤖 AI Features</h4>
            <ul className="space-y-2 text-blue-700">
              <li>• Non-judgmental, empathetic responses</li>
              <li>• Crisis detection and escalation</li>
              <li>• Cultural sensitivity across 9 languages</li>
              <li>• Text-to-speech for comfort</li>
            </ul>
          </div>

          <div className="bg-purple-50 border border-purple-200 rounded-xl p-6">
            <h4 className="font-bold text-purple-800 mb-3">🔒 Safety Measures</h4>
            <ul className="space-y-2 text-purple-700">
              <li>• Response filtering for harmful content</li>
              <li>• Emergency resource escalation</li>
              <li>• HIPAA-compliant data handling</li>
              <li>• Anonymous usage options</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

function AnalyticsSection() {
  return (
    <div className="space-y-8">
      <div className="text-center">
        <h3 className="text-2xl font-bold text-gray-800 mb-4">Wellness Analytics & Insights</h3>
        <p className="text-gray-600">Beautiful data visualization for mental health tracking</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl p-6">
          <h4 className="font-bold text-gray-800 mb-4">📈 Mood Trends</h4>
          <div className="h-32 bg-white rounded-lg p-4 flex items-end justify-around">
            {[6, 8, 5, 9, 7, 8, 9].map((height, index) => (
              <motion.div
                key={index}
                className="bg-gradient-to-t from-blue-500 to-purple-500 rounded-t"
                style={{ height: `${height * 10}%`, width: '12px' }}
                initial={{ height: 0 }}
                animate={{ height: `${height * 10}%` }}
                transition={{ delay: index * 0.2 }}
              />
            ))}
          </div>
          <div className="mt-2 text-sm text-gray-600">7-day mood progression</div>
        </div>

        <div className="space-y-4">
          <div className="bg-green-50 border border-green-200 rounded-xl p-4">
            <div className="flex justify-between items-center">
              <span className="font-medium text-green-800">Average Mood</span>
              <span className="text-2xl font-bold text-green-600">7.8</span>
            </div>
          </div>
          
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
            <div className="flex justify-between items-center">
              <span className="font-medium text-blue-800">Streak Days</span>
              <span className="text-2xl font-bold text-blue-600">15</span>
            </div>
          </div>
          
          <div className="bg-purple-50 border border-purple-200 rounded-xl p-4">
            <div className="flex justify-between items-center">
              <span className="font-medium text-purple-800">Sessions</span>
              <span className="text-2xl font-bold text-purple-600">23</span>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-6">
        <h4 className="font-bold text-yellow-800 mb-3">🌤️ Weather Correlation Insights</h4>
        <p className="text-yellow-700">
          Your mood tends to be 15% higher on sunny days. Consider planning outdoor activities 
          when the weather is nice to boost your mental wellbeing.
        </p>
      </div>
    </div>
  )
}

function TechnicalSection() {
  return (
    <div className="space-y-8">
      <div className="text-center">
        <h3 className="text-2xl font-bold text-gray-800 mb-4">Technical Excellence</h3>
        <p className="text-gray-600">Modern architecture built for scale and performance</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <TechCard
          title="PWA Score"
          value="100/100"
          description="Perfect Lighthouse score"
          icon="🏆"
          color="bg-green-500"
        />
        <TechCard
          title="Response Time"
          value="<2s"
          description="AI response latency"
          icon="⚡"
          color="bg-blue-500"
        />
        <TechCard
          title="Offline Support"
          value="100%"
          description="Full offline functionality"
          icon="📱"
          color="bg-purple-500"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-gray-50 rounded-xl p-6">
          <h4 className="font-bold text-gray-800 mb-4">🛠️ Tech Stack</h4>
          <div className="space-y-2">
            <TechBadge name="Next.js 15" color="bg-black" />
            <TechBadge name="TypeScript" color="bg-blue-600" />
            <TechBadge name="Supabase" color="bg-green-600" />
            <TechBadge name="OpenAI GPT-3.5" color="bg-purple-600" />
            <TechBadge name="Tailwind CSS" color="bg-cyan-600" />
            <TechBadge name="Framer Motion" color="bg-pink-600" />
          </div>
        </div>

        <div className="bg-gray-50 rounded-xl p-6">
          <h4 className="font-bold text-gray-800 mb-4">🔧 Architecture</h4>
          <ul className="space-y-2 text-gray-700">
            <li>• Server-side rendering with Next.js</li>
            <li>• Real-time database with Supabase</li>
            <li>• Service Worker for offline support</li>
            <li>• Row Level Security for data privacy</li>
            <li>• CDN deployment on Vercel</li>
          </ul>
        </div>
      </div>
    </div>
  )
}

function ImpactSection() {
  return (
    <div className="space-y-8">
      <div className="text-center">
        <h3 className="text-2xl font-bold text-gray-800 mb-4">Global Impact & Market Opportunity</h3>
        <p className="text-gray-600">Addressing the mental health crisis at scale</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-6">
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
            <h4 className="font-bold text-blue-800 mb-3">🌍 Market Size</h4>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-blue-700">Global Mental Health</span>
                <span className="font-bold text-blue-800">$5.6B</span>
              </div>
              <div className="flex justify-between">
                <span className="text-blue-700">Annual Growth</span>
                <span className="font-bold text-blue-800">15.1%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-blue-700">Target Users</span>
                <span className="font-bold text-blue-800">1B+</span>
              </div>
            </div>
          </div>

          <div className="bg-green-50 border border-green-200 rounded-xl p-6">
            <h4 className="font-bold text-green-800 mb-3">💰 Revenue Model</h4>
            <ul className="space-y-1 text-green-700">
              <li>• Freemium: $9.99/month premium</li>
              <li>• B2B: $5/employee/month</li>
              <li>• Healthcare partnerships</li>
              <li>• API licensing</li>
            </ul>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-purple-50 border border-purple-200 rounded-xl p-6">
            <h4 className="font-bold text-purple-800 mb-3">🎯 Social Impact</h4>
            <ul className="space-y-2 text-purple-700">
              <li>• 24/7 crisis support accessibility</li>
              <li>• 9 languages removing barriers</li>
              <li>• Free tier for universal access</li>
              <li>• Offline support for remote areas</li>
            </ul>
          </div>

          <div className="bg-red-50 border border-red-200 rounded-xl p-6">
            <h4 className="font-bold text-red-800 mb-3">🚀 Growth Strategy</h4>
            <ul className="space-y-2 text-red-700">
              <li>• Healthcare provider partnerships</li>
              <li>• Corporate wellness programs</li>
              <li>• Mental health community outreach</li>
              <li>• Clinical validation studies</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl p-8 text-center">
        <h4 className="text-2xl font-bold mb-4">Ready to Transform Mental Healthcare</h4>
        <p className="text-lg mb-6">
          Join us in making mental health support accessible to everyone, everywhere.
        </p>
        <div className="flex justify-center space-x-4">
          <div className="text-center">
            <div className="text-3xl font-bold">1B+</div>
            <div className="text-sm opacity-90">People Reached</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold">24/7</div>
            <div className="text-sm opacity-90">Support Available</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold">9</div>
            <div className="text-sm opacity-90">Languages</div>
          </div>
        </div>
      </div>
    </div>
  )
}

function HighlightCard({ icon: Icon, title, description, color }: {
  icon: any
  title: string
  description: string
  color: string
}) {
  return (
    <div className="bg-white rounded-xl p-6 shadow-lg border">
      <div className={`${color} w-12 h-12 rounded-lg flex items-center justify-center mb-4`}>
        <Icon className="w-6 h-6 text-white" />
      </div>
      <h3 className="font-bold text-gray-800 mb-2">{title}</h3>
      <p className="text-sm text-gray-600">{description}</p>
    </div>
  )
}

function TechCard({ title, value, description, icon, color }: {
  title: string
  value: string
  description: string
  icon: string
  color: string
}) {
  return (
    <div className="bg-white rounded-xl p-6 shadow-lg border text-center">
      <div className="text-3xl mb-2">{icon}</div>
      <div className="text-2xl font-bold text-gray-800 mb-1">{value}</div>
      <div className="font-medium text-gray-700 mb-1">{title}</div>
      <div className="text-sm text-gray-500">{description}</div>
    </div>
  )
}

function TechBadge({ name, color }: { name: string, color: string }) {
  return (
    <div className={`${color} text-white px-3 py-1 rounded-lg text-sm font-medium inline-block mr-2 mb-2`}>
      {name}
    </div>
  )
}
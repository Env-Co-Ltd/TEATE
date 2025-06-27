'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronLeft, ChevronRight, Zap, Brain, Globe, Heart, Shield, Smartphone } from 'lucide-react'

export function DevPostShowcase() {
  const [currentSlide, setCurrentSlide] = useState(0)

  const features = [
    {
      id: 'crisis',
      title: 'Emergency Crisis Response',
      description: 'Immediate panic attack support with scientifically-backed breathing exercises and 432Hz healing music',
      icon: Zap,
      color: 'from-red-500 to-orange-500',
      image: '/app_images/calm_mode.png',
      highlights: ['One-tap activation', '432Hz healing music', 'Visual breathing guide', 'Crisis logging']
    },
    {
      id: 'ai',
      title: 'Empathetic AI Companion',
      description: 'OpenAI GPT-3.5 powered conversations with cultural sensitivity across 9 languages',
      icon: Brain,
      color: 'from-blue-500 to-purple-500',
      image: '/app_images/chat.png',
      highlights: ['Non-judgmental responses', 'Text-to-speech', 'Crisis detection', 'Cultural adaptation']
    },
    {
      id: 'analytics',
      title: 'Wellness Analytics',
      description: 'Beautiful data visualization showing mood trends, weather correlations, and progress tracking',
      icon: Globe,
      color: 'from-green-500 to-teal-500',
      image: '/app_images/record.png',
      highlights: ['Mood trend charts', 'Weather correlation', 'Streak tracking', 'Progress insights']
    },
    {
      id: 'pwa',
      title: 'PWA Excellence',
      description: 'Complete offline functionality with native app experience across all devices',
      icon: Smartphone,
      color: 'from-purple-500 to-pink-500',
      image: '/app_images/mindfullness.png',
      highlights: ['100/100 PWA score', 'Offline support', 'Home screen install', 'Cross-platform']
    }
  ]

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % features.length)
  }

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + features.length) % features.length)
  }

  const currentFeature = features[currentSlide]

  return (
    <div className="bg-gray-50 py-16">
      <div className="max-w-6xl mx-auto px-6">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-gray-800 mb-4">Key Features</h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Comprehensive mental health support combining emergency response, AI companionship, 
            and wellness tracking in a single PWA
          </p>
        </div>

        <div className="relative">
          {/* Main Feature Display */}
          <div className="bg-white rounded-3xl shadow-2xl overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-2">
              {/* Content Side */}
              <div className="p-8 lg:p-12 flex flex-col justify-center">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentSlide}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.5 }}
                  >
                    <div className={`inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-r ${currentFeature.color} mb-6`}>
                      <currentFeature.icon className="w-8 h-8 text-white" />
                    </div>

                    <h3 className="text-3xl font-bold text-gray-800 mb-4">
                      {currentFeature.title}
                    </h3>

                    <p className="text-lg text-gray-600 mb-6 leading-relaxed">
                      {currentFeature.description}
                    </p>

                    <div className="space-y-3">
                      {currentFeature.highlights.map((highlight, index) => (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, x: 20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.1 }}
                          className="flex items-center space-x-3"
                        >
                          <div className={`w-2 h-2 rounded-full bg-gradient-to-r ${currentFeature.color}`} />
                          <span className="text-gray-700">{highlight}</span>
                        </motion.div>
                      ))}
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Image Side */}
              <div className="relative bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center p-8">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentSlide}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={{ duration: 0.5 }}
                    className="relative"
                  >
                    <div className="w-64 h-64 bg-white rounded-3xl shadow-xl flex items-center justify-center overflow-hidden">
                      <img
                        src={currentFeature.image}
                        alt={currentFeature.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    
                    {/* Floating elements */}
                    <motion.div
                      animate={{ y: [0, -10, 0] }}
                      transition={{ duration: 3, repeat: Infinity }}
                      className={`absolute -top-4 -right-4 w-8 h-8 rounded-full bg-gradient-to-r ${currentFeature.color} opacity-80`}
                    />
                    <motion.div
                      animate={{ y: [0, 10, 0] }}
                      transition={{ duration: 2, repeat: Infinity, delay: 1 }}
                      className={`absolute -bottom-4 -left-4 w-6 h-6 rounded-full bg-gradient-to-r ${currentFeature.color} opacity-60`}
                    />
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* Navigation Buttons */}
          <button
            onClick={prevSlide}
            className="absolute left-4 top-1/2 transform -translate-y-1/2 w-12 h-12 bg-white rounded-full shadow-lg flex items-center justify-center hover:bg-gray-50 transition-colors z-10"
          >
            <ChevronLeft className="w-6 h-6 text-gray-600" />
          </button>

          <button
            onClick={nextSlide}
            className="absolute right-4 top-1/2 transform -translate-y-1/2 w-12 h-12 bg-white rounded-full shadow-lg flex items-center justify-center hover:bg-gray-50 transition-colors z-10"
          >
            <ChevronRight className="w-6 h-6 text-gray-600" />
          </button>
        </div>

        {/* Feature Indicators */}
        <div className="flex justify-center space-x-3 mt-8">
          {features.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentSlide(index)}
              className={`w-3 h-3 rounded-full transition-all ${
                index === currentSlide 
                  ? 'bg-blue-600 w-8' 
                  : 'bg-gray-300 hover:bg-gray-400'
              }`}
            />
          ))}
        </div>

        {/* Technical Highlights */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6 mt-16">
          <TechHighlight
            icon="🏆"
            title="PWA Score"
            value="100/100"
            description="Perfect Lighthouse"
          />
          <TechHighlight
            icon="⚡"
            title="Response"
            value="<2s"
            description="AI Latency"
          />
          <TechHighlight
            icon="🌍"
            title="Languages"
            value="9"
            description="Global Support"
          />
          <TechHighlight
            icon="📱"
            title="Offline"
            value="100%"
            description="Full Support"
          />
          <TechHighlight
            icon="🔒"
            title="Security"
            value="HIPAA"
            description="Compliant"
          />
          <TechHighlight
            icon="🚀"
            title="Deploy"
            value="Instant"
            description="Vercel Ready"
          />
        </div>
      </div>
    </div>
  )
}

function TechHighlight({ icon, title, value, description }: {
  icon: string
  title: string
  value: string
  description: string
}) {
  return (
    <motion.div
      whileHover={{ scale: 1.05 }}
      className="bg-white rounded-xl p-4 text-center shadow-lg border"
    >
      <div className="text-2xl mb-2">{icon}</div>
      <div className="text-lg font-bold text-gray-800">{value}</div>
      <div className="text-sm font-medium text-gray-600">{title}</div>
      <div className="text-xs text-gray-500">{description}</div>
    </motion.div>
  )
}
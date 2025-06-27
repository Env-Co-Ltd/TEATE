'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { Header } from '../components/Header'
import { ArrowRight, Heart, Brain, Wind, CheckCircle, ExternalLink } from 'lucide-react'
import { useLanguage } from '../providers/LanguageProvider'

export default function IntroductionPage() {
  const router = useRouter()
  const { t, language } = useLanguage()
  const [activeFeature, setActiveFeature] = useState(0)

  // Auto-rotate features
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveFeature((prev) => (prev + 1) % 4)
    }, 5000)
    return () => clearInterval(interval)
  }, [])

  const features = [
    {
      id: 'calm',
      title: 'Calm Mode',
      description: 'Immediate panic attack support with guided breathing exercises and 432Hz healing music',
      icon: Wind,
      color: 'from-blue-500 to-cyan-400',
      image: '/calm_mode.png'
    },
    {
      id: 'chat',
      title: 'AI Companion',
      description: 'Empathetic AI conversations with our rabbit character in 9 languages',
      icon: Brain,
      color: 'from-purple-500 to-pink-400',
      image: '/chat.png'
    },
    {
      id: 'mindfulness',
      title: 'Mindfulness Training',
      description: 'Daily mindfulness exercises to build mental resilience and emotional awareness',
      icon: Heart,
      color: 'from-green-500 to-emerald-400',
      image: '/mindfullness.png'
    },
    {
      id: 'tracking',
      title: 'Wellness Tracking',
      description: 'Beautiful visualizations of your mood trends, weather correlations, and progress',
      icon: CheckCircle,
      color: 'from-orange-500 to-amber-400',
      image: '/record.png'
    }
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/20 via-background to-secondary/20">
      <Header />
      
      <main className="container mx-auto px-4 py-12">
        {/* Hero Section */}
        <section className="text-center mb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="max-w-3xl mx-auto"
          >
            <h1 className="text-4xl md:text-5xl font-bold text-text mb-6">
              TE・A・TE
              <span className="block text-xl md:text-2xl font-normal mt-2 text-text/70">
                Your AI Mental Health Companion
              </span>
            </h1>
            
            <p className="text-lg text-text/80 mb-8 leading-relaxed">
              TE・A・TE is a comprehensive mental health companion that provides immediate crisis support, 
              daily wellness tracking, and empathetic AI conversations - all in a beautiful, 
              offline-capable PWA available in 9 languages.
            </p>
            
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => router.push('/')}
                className="px-8 py-3 bg-primary text-white rounded-full font-medium shadow-lg flex items-center gap-2"
              >
                <span>Try Now</span>
                <ArrowRight size={18} />
              </motion.button>
              
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => router.push('/devpost')}
                className="px-8 py-3 bg-white text-text rounded-full font-medium shadow-lg flex items-center gap-2"
              >
                <span>View Demo</span>
                <ExternalLink size={18} />
              </motion.button>
            </div>
          </motion.div>
        </section>
        
        {/* Features Section */}
        <section className="mb-20">
          <h2 className="text-3xl font-bold text-text text-center mb-12">Key Features</h2>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            {/* Feature Tabs */}
            <div className="space-y-4">
              {features.map((feature, index) => (
                <motion.div
                  key={feature.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className={`p-4 rounded-xl cursor-pointer transition-all ${
                    activeFeature === index 
                      ? 'bg-white shadow-lg' 
                      : 'bg-white/50 hover:bg-white/80'
                  }`}
                  onClick={() => setActiveFeature(index)}
                >
                  <div className="flex items-start gap-4">
                    <div className={`p-3 rounded-lg bg-gradient-to-br ${feature.color}`}>
                      <feature.icon className="w-6 h-6 text-white" />
                    </div>
                    
                    <div>
                      <h3 className="text-lg font-semibold text-text">{feature.title}</h3>
                      <p className="text-sm text-text/70">{feature.description}</p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
            
            {/* Feature Image */}
            <motion.div
              key={activeFeature}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.5 }}
              className="bg-white p-4 rounded-2xl shadow-xl"
            >
              <img 
                src={features[activeFeature].image} 
                alt={features[activeFeature].title}
                className="w-full h-auto rounded-lg"
              />
            </motion.div>
          </div>
        </section>
        
        {/* Benefits Section */}
        <section className="mb-20">
          <h2 className="text-3xl font-bold text-text text-center mb-12">Why Choose TE・A・TE?</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                title: 'Immediate Crisis Support',
                description: 'Get help when you need it most with our Calm Mode for panic attacks and anxiety',
                icon: '🚨'
              },
              {
                title: 'Empathetic AI Companion',
                description: 'Chat with our friendly rabbit character who provides non-judgmental support',
                icon: '🐰'
              },
              {
                title: 'Offline Capability',
                description: 'Access critical features even without internet connection',
                icon: '📱'
              },
              {
                title: '9 Languages Supported',
                description: 'Use the app in your native language for a more comfortable experience',
                icon: '🌍'
              },
              {
                title: 'Privacy Focused',
                description: 'Your data is encrypted and stored securely with complete control',
                icon: '🔒'
              },
              {
                title: 'Beautiful Data Visualization',
                description: 'Track your progress with intuitive charts and insights',
                icon: '📊'
              }
            ].map((benefit, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-white p-6 rounded-xl shadow-md"
              >
                <div className="text-3xl mb-4">{benefit.icon}</div>
                <h3 className="text-xl font-semibold text-text mb-2">{benefit.title}</h3>
                <p className="text-text/70">{benefit.description}</p>
              </motion.div>
            ))}
          </div>
        </section>
        
        {/* Testimonials Section */}
        <section className="mb-20">
          <h2 className="text-3xl font-bold text-text text-center mb-12">What Users Say</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {[
              {
                quote: "TE・A・TE helped me through several panic attacks when I had no one to turn to. The breathing exercises are incredibly effective.",
                author: "Yuki T.",
                location: "Tokyo, Japan"
              },
              {
                quote: "I use the app daily to track my mood and practice mindfulness. The AI conversations feel surprisingly natural and supportive.",
                author: "Michael S.",
                location: "London, UK"
              },
              {
                quote: "As someone who travels frequently, the offline capability has been a lifesaver. I can access support anywhere, anytime.",
                author: "Sofia R.",
                location: "Barcelona, Spain"
              },
              {
                quote: "Being able to use the app in my native language makes a huge difference. The cultural sensitivity in the AI responses is impressive.",
                author: "Ji-hoon K.",
                location: "Seoul, South Korea"
              }
            ].map((testimonial, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.2 }}
                className="bg-white p-6 rounded-xl shadow-md"
              >
                <p className="text-text/80 italic mb-4">"{testimonial.quote}"</p>
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold">
                    {testimonial.author.charAt(0)}
                  </div>
                  <div>
                    <p className="font-medium text-text">{testimonial.author}</p>
                    <p className="text-sm text-text/60">{testimonial.location}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </section>
        
        {/* CTA Section */}
        <section className="text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-r from-primary to-secondary p-8 md:p-12 rounded-2xl shadow-xl"
          >
            <h2 className="text-3xl font-bold text-white mb-4">Ready to Start Your Wellness Journey?</h2>
            <p className="text-white/90 mb-8 max-w-2xl mx-auto">
              Join thousands of users who have improved their mental wellbeing with TE・A・TE. 
              No registration required to get started.
            </p>
            
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => router.push('/')}
              className="px-8 py-4 bg-white text-primary rounded-full font-medium shadow-lg flex items-center gap-2 mx-auto"
            >
              <span>Try TE・A・TE Now</span>
              <ArrowRight size={18} />
            </motion.button>
          </motion.div>
        </section>
      </main>
    </div>
  )
}
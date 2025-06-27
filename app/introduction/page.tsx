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

  const features = [
    {
      id: 'calm',
      title: 'Calm Mode',
      description: 'Immediate panic attack support with guided breathing exercises and 432Hz healing music',
      icon: Wind,
      color: 'from-blue-500 to-cyan-400',
      image: '/inrtro_images/meditation.png'
    },
    {
      id: 'chat',
      title: 'AI Companion',
      description: 'Empathetic AI conversations with our rabbit character in 9 languages',
      icon: Brain,
      color: 'from-purple-500 to-pink-400',
      image: '/inrtro_images/chat (2).png'
    },
    {
      id: 'mindfulness',
      title: 'Mindfulness Training',
      description: 'Daily mindfulness exercises to build mental resilience and emotional awareness',
      icon: Heart,
      color: 'from-green-500 to-emerald-400',
      image: '/inrtro_images/main.png'
    },
    {
      id: 'tracking',
      title: 'Wellness Tracking',
      description: 'Beautiful visualizations of your mood trends, weather correlations, and progress',
      icon: CheckCircle,
      color: 'from-orange-500 to-amber-400',
      image: '/inrtro_images/log.png'
    }
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/20 via-background to-secondary/20">
      <Header />
      
      <main className="container mx-auto px-6 md:px-8 lg:px-12 xl:px-16 py-12">
        {/* Hero Section */}
        <section className="text-center mb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="max-w-3xl mx-auto"
          >
            {/* Logo */}
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 1, delay: 0.2 }}
              className="flex justify-center mb-8"
            >
              <img 
                src="/TEATE.png" 
                alt="TE・A・TE Logo" 
                className="w-32 h-32 md:w-40 md:h-40 drop-shadow-lg"
              />
            </motion.div>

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
            
                        <div className="flex justify-center">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => router.push('/')}
                className="px-12 py-4 bg-primary text-white rounded-full font-medium shadow-lg flex items-center gap-3 text-lg"
              >
                <span>Try TE・A・TE Now</span>
                <ArrowRight size={20} />
              </motion.button>
            </div>
          </motion.div>
        </section>
        
        {/* Features Section */}
        <section className="mb-20">
          <h2 className="text-3xl font-bold text-text text-center mb-12">Key Features</h2>
          
          <div className="max-w-4xl mx-auto">
            {/* Feature Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {features.map((feature, index) => (
                <motion.div
                  key={feature.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="bg-white p-6 rounded-xl shadow-lg"
                >
                  <div className="flex flex-col items-center text-center">
                    <div className="w-24 h-24 mb-4 rounded-lg overflow-hidden bg-gray-100">
                      <img 
                        src={feature.image} 
                        alt={feature.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    
                    <div>
                      <h3 className="text-lg font-semibold text-text mb-2">{feature.title}</h3>
                      <p className="text-sm text-text/70">{feature.description}</p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
            
        {/* PWA Section */}
        <section className="mb-20">
          <div className="max-w-4xl mx-auto text-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-gradient-to-r from-blue-50 to-purple-50 p-8 md:p-12 rounded-2xl shadow-lg"
            >
              <div className="text-6xl mb-6">📱</div>
              <h2 className="text-3xl font-bold text-text mb-4">Progressive Web App (PWA)</h2>
              <p className="text-lg text-text/80 mb-8 max-w-2xl mx-auto">
                TE・A・TE is built as a cutting-edge Progressive Web App, providing a native app experience 
                directly in your browser with no app store downloads required.
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
                <div className="bg-white p-6 rounded-xl shadow-md">
                  <div className="text-3xl mb-3">⚡</div>
                  <h3 className="font-semibold text-text mb-2">Lightning Fast</h3>
                  <p className="text-sm text-text/70">Optimized loading and smooth performance on any device</p>
                </div>
                
                <div className="bg-white p-6 rounded-xl shadow-md">
                  <div className="text-3xl mb-3">🏠</div>
                  <h3 className="font-semibold text-text mb-2">Install to Home Screen</h3>
                  <p className="text-sm text-text/70">Add to your home screen for instant access like a native app</p>
                </div>
                
                <div className="bg-white p-6 rounded-xl shadow-md">
                  <div className="text-3xl mb-3">🔄</div>
                  <h3 className="font-semibold text-text mb-2">Auto Updates</h3>
                  <p className="text-sm text-text/70">Always get the latest features without manual downloads</p>
                </div>
              </div>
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
                title: 'PWA Technology',
                description: 'Native app experience in your browser - no app store downloads needed',
                icon: '⚡'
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
                title: 'Cross-Platform Compatible',
                description: 'Works seamlessly on iOS, Android, Windows, Mac, and Linux',
                icon: '💻'
              },
              {
                title: 'Beautiful Data Visualization',
                description: 'Track your progress with intuitive charts and insights',
                icon: '📊'
              },
              {
                title: 'Instant Access',
                description: 'No installation required - just visit the website and start using immediately',
                icon: '🚀'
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
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {[
              {
                quote: "I use this during mild panic episodes and it's very effective. I can easily do meditation whenever I need it.",
                author: "Developer",
                location: "Japan"
              },
              {
                quote: "While I don't have panic attacks, I can do meditation easily and it's very user-friendly. The reflection feature is particularly simple and makes the app enjoyable to use.",
                author: "Ray.N",
                location: "Japan"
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
              Experience the power of PWA technology - instant access, offline support, and native app performance. 
              No registration or app store downloads required.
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

        {/* Bolt.new Badge */}
        <section className="text-center mt-12">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="flex items-center justify-center gap-3"
          >
            <span className="text-text/60 text-sm">Built by</span>
            <a href="https://bolt.new" target="_blank" rel="noopener noreferrer">
              <img 
                src="https://social-img.staticblitz.com/bolt-projects/badge.svg" 
                alt="Built with Bolt.new" 
                className="w-32 h-auto"
              />
            </a>
          </motion.div>
        </section>
      </main>
    </div>
  )
}
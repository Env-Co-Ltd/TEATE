'use client'

import { motion } from 'framer-motion'
import { Award, ExternalLink, Github, Play } from 'lucide-react'

export function DevPostHeader() {
  return (
    <div className="bg-gradient-to-r from-blue-600 via-purple-600 to-blue-800 text-white">
      <div className="max-w-6xl mx-auto px-6 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center"
        >
          {/* DevPost Badge */}
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.3, type: "spring", stiffness: 200 }}
            className="inline-flex items-center space-x-2 bg-white/20 backdrop-blur-sm rounded-full px-6 py-3 mb-6"
          >
            <Award className="w-6 h-6 text-yellow-300" />
            <span className="font-bold text-lg">DevPost Hackathon Submission</span>
          </motion.div>

          {/* Main Title */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="text-5xl md:text-6xl font-bold mb-4"
          >
            TE・A・TE
          </motion.h1>

          {/* Subtitle */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
            className="text-xl md:text-2xl text-blue-100 mb-6 max-w-3xl mx-auto"
          >
            AI-Powered Mental Health Companion PWA
          </motion.p>

          {/* Tagline */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9 }}
            className="text-lg text-blue-200 mb-8 max-w-2xl mx-auto"
          >
            Gently caring for your mental wellness - 24/7 AI companion providing crisis support and daily wellness tracking
          </motion.p>

          {/* Action Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.1 }}
            className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-6"
          >
            <a
              href="/"
              className="flex items-center space-x-2 bg-white text-blue-600 px-8 py-4 rounded-full font-bold text-lg hover:bg-blue-50 transition-colors shadow-lg"
            >
              <Play className="w-5 h-5" />
              <span>Try Live Demo</span>
            </a>

            <a
              href="https://github.com/your-username/teate-wellness-app"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center space-x-2 bg-transparent border-2 border-white text-white px-8 py-4 rounded-full font-bold text-lg hover:bg-white hover:text-blue-600 transition-colors"
            >
              <Github className="w-5 h-5" />
              <span>View Code</span>
            </a>

            <a
              href="/devpost"
              className="flex items-center space-x-2 bg-purple-600 text-white px-8 py-4 rounded-full font-bold text-lg hover:bg-purple-700 transition-colors shadow-lg"
            >
              <ExternalLink className="w-5 h-5" />
              <span>DevPost Demo</span>
            </a>
          </motion.div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.3 }}
            className="grid grid-cols-2 md:grid-cols-4 gap-8 mt-12 pt-8 border-t border-white/20"
          >
            <div className="text-center">
              <div className="text-3xl font-bold text-yellow-300">100/100</div>
              <div className="text-sm text-blue-200">PWA Score</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-yellow-300">&lt;2s</div>
              <div className="text-sm text-blue-200">AI Response</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-yellow-300">9</div>
              <div className="text-sm text-blue-200">Languages</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-yellow-300">24/7</div>
              <div className="text-sm text-blue-200">Support</div>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  )
}
'use client'

import { motion } from 'framer-motion'
import { Github, ExternalLink, Award, Heart } from 'lucide-react'

export function DevPostFooter() {
  return (
    <footer className="bg-gray-900 text-white py-16">
      <div className="max-w-6xl mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Project Info */}
          <div className="space-y-4">
            <h3 className="text-xl font-bold">TE・A・TE</h3>
            <p className="text-gray-300 text-sm leading-relaxed">
              AI-powered mental health companion providing 24/7 crisis support 
              and wellness tracking through an accessible PWA.
            </p>
            <div className="flex items-center space-x-2 text-sm text-gray-400">
              <Heart className="w-4 h-4 text-red-400" />
              <span>Built with care for mental wellness</span>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-4">
            <h4 className="font-bold text-gray-200">Quick Links</h4>
            <div className="space-y-2">
              <a href="/" className="block text-gray-300 hover:text-white transition-colors text-sm">
                Live Demo
              </a>
              <a href="/devpost" className="block text-gray-300 hover:text-white transition-colors text-sm">
                DevPost Demo
              </a>
              <a href="/setup" className="block text-gray-300 hover:text-white transition-colors text-sm">
                Setup Guide
              </a>
              <a href="/demo" className="block text-gray-300 hover:text-white transition-colors text-sm">
                Hackathon Demo
              </a>
            </div>
          </div>

          {/* Tech Stack */}
          <div className="space-y-4">
            <h4 className="font-bold text-gray-200">Tech Stack</h4>
            <div className="space-y-2 text-sm text-gray-300">
              <div>Next.js 15 + TypeScript</div>
              <div>Supabase + PostgreSQL</div>
              <div>OpenAI GPT-3.5 + TTS</div>
              <div>PWA + Service Worker</div>
              <div>Tailwind + Framer Motion</div>
            </div>
          </div>

          {/* DevPost Info */}
          <div className="space-y-4">
            <h4 className="font-bold text-gray-200">Hackathon</h4>
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <Award className="w-5 h-5 text-yellow-400" />
                <span className="text-sm text-gray-300">DevPost Submission</span>
              </div>
              <div className="text-sm text-gray-300">
                World's Largest Hackathon presented by Bolt
              </div>
              <div className="flex space-x-3">
                <a
                  href="https://github.com/your-username/teate-wellness-app"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center space-x-1 text-gray-300 hover:text-white transition-colors"
                >
                  <Github className="w-4 h-4" />
                  <span className="text-sm">Code</span>
                </a>
                <a
                  href="https://devpost.com/submit-to/24786-world-s-largest-hackathon-presented-by-bolt/manage/submissions/716995-te-a-te/project_details/edit"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center space-x-1 text-gray-300 hover:text-white transition-colors"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span className="text-sm">DevPost</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Section */}
        <div className="border-t border-gray-800 mt-12 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
            <div className="text-sm text-gray-400">
              © 2024 TE・A・TE. Built for DevPost Hackathon. MIT License.
            </div>
            
            <div className="flex items-center space-x-6">
              <div className="text-sm text-gray-400">
                Made with ❤️ for mental wellness
              </div>
              
              <motion.div
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="flex items-center space-x-2 bg-blue-600 px-4 py-2 rounded-full"
              >
                <Award className="w-4 h-4 text-yellow-300" />
                <span className="text-sm font-medium">DevPost 2024</span>
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
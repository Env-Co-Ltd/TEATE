'use client'

import { motion } from 'framer-motion'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useLanguage } from '../../providers/LanguageProvider'

export function FirstTimeSetup() {
  const { t } = useLanguage()
  const router = useRouter()

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#e6f3ff] via-[#f0f8ff] to-[#f5f0ff] text-text flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md mx-auto p-6 space-y-6 text-center"
      >
        {/* Logo */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <Image
            src="/TEATE.png"
            alt="TE・A・TE"
            width={120}
            height={60}
            className="mx-auto mb-6"
            priority
          />
        </motion.div>

        {/* Main Message */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="glass-effect rounded-2xl p-6 shadow-xl border border-white/50 bg-white/20 backdrop-blur-md"
        >
          <div className="space-y-4">
            <div className="text-6xl">📊</div>
            <h2 className="text-xl font-bold text-text">
              {t('first_time.no_data')}
            </h2>
            <p className="text-text/80 text-sm leading-relaxed whitespace-pre-line">
              {t('first_time.welcome_message')}
            </p>
          </div>
        </motion.div>

        {/* Action Button */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="space-y-3"
        >
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => router.push('/onboarding')}
            className="w-full bg-gradient-to-r from-primary to-secondary text-white py-3 px-6 rounded-xl font-semibold shadow-lg flex items-center justify-center gap-2"
          >
            <span>🐰</span>
            <span>{t('first_time.start_button')}</span>
          </motion.button>

          <p className="text-xs text-text/60">
            {t('first_time.start_description')}
          </p>
        </motion.div>

        {/* Decorative Elements */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="flex justify-center space-x-4 pt-4"
        >
          {['🌸', '🌿', '✨'].map((emoji, i) => (
            <motion.div
              key={i}
              animate={{
                y: [0, -10, 0],
                opacity: [0.5, 1, 0.5]
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                delay: i * 0.3
              }}
              className="text-2xl"
            >
              {emoji}
            </motion.div>
          ))}
        </motion.div>
      </motion.div>
    </div>
  )
}

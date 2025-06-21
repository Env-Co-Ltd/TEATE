'use client'

import { motion } from 'framer-motion'

interface BreathingCircleProps {
  breathingState?: 'initial' | 'inhale' | 'hold' | 'exhale'
}

const breathingTexts = {
  initial: '最初に息を吐こう',
  inhale: '息を吸って',
  hold: '止めて',
  exhale: '息を吐いて',
};

const circleVariants = {
  initial: { scale: 0.8, transition: { duration: 2, ease: 'easeInOut' } },
  inhale: { scale: 1.2, transition: { duration: 5, ease: 'easeInOut' } },
  hold: { scale: 1.2, transition: { duration: 0.1 } },
  exhale: { scale: 0.6, transition: { duration: 7, ease: 'easeInOut' } },
};

export default function BreathingCircle({ breathingState = 'initial' }: BreathingCircleProps) {
  return (
    <div 
      style={{
        position: 'relative',
        width: '320px',
        height: '320px',
        backgroundImage: 'url(/bg.png)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        borderRadius: '20px',
        overflow: 'hidden',
      }}
          >
      {/* Primary Color Overlay */}
      <div 
        className="absolute inset-0 z-10"
        style={{
          background: 'rgba(166, 218, 244, 0.5)',
          borderRadius: '20px'
        }}
      />
      
      {/* Breathing Guide Text */}
      <div 
        className="absolute z-40 text-white"
        style={{
          left: '30px',
          top: '30px',
          fontSize: '24px',
          fontWeight: 'bold',
          textShadow: '0 2px 10px rgba(0,0,0,0.5)'
        }}
      >
        {breathingTexts[breathingState]}
      </div>

      {/* Background Particles */}
      {[...Array(15)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full bg-white z-20"
          style={{
            width: Math.random() * 3 + 1 + 'px',
            height: Math.random() * 3 + 1 + 'px',
            left: Math.random() * 100 + '%',
            top: Math.random() * 100 + '%',
          }}
          animate={{
            opacity: [0.3, 0.8, 0.3],
            scale: [1, 1.5, 1],
          }}
          transition={{
            duration: Math.random() * 3 + 2,
            repeat: Infinity,
            delay: Math.random() * 2,
            ease: 'easeInOut'
          }}
        />
      ))}

      {/* Main Breathing Circle */}
      <motion.div
        variants={circleVariants}
        animate={breathingState}
        initial="initial"
        className="absolute z-30"
        style={{ 
          width: '160px',
          height: '160px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, #ffffff 0%, #fff0f0 20%, #ffe1de 40%, #ffc5c5 60%, #ffaaa5 80%, #ffe1de 100%)',
          boxShadow: '0 0 60px #ffc5c5, 0 0 100px #ffe1de, inset 0 0 40px #ffffff',
          filter: 'blur(0.3px)',
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: 0,
          right: 0,
          margin: 'auto',
        }}
      >
        {/* Inner glow */}
        <motion.div
          className="absolute inset-3 rounded-full"
          style={{
            background: 'radial-gradient(circle, #ffffff 0%, #ffe1de 100%)',
            filter: 'blur(1.5px)'
          }}
          animate={{
            opacity: [0.6, 1, 0.6]
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: 'easeInOut',
            repeatType: 'mirror'
          }}
        />
      </motion.div>
    </div>
  )
} 
'use client'

import { motion } from 'framer-motion'
import { useLanguage } from '../providers/LanguageProvider'

/**
 * 呼吸アニメーション専用のUIコンポーネント。
 * サウンドや状態管理は外部で行い、
 * Calmモード・トレーニング両方で共通利用できるように設計。
 */
interface BreathingCircleProps {
  breathingState?: 'initial' | 'inhale' | 'hold' | 'exhale' | 'pause'
  showText?: boolean
}

// トレーニング用カウント
const TRAINING_BREATHING_CIRCLE_COUNT = 556;

const BreathingCircle: React.FC<BreathingCircleProps> = ({ breathingState = 'initial', showText = true }) => {
  const { t } = useLanguage();

  // デバッグログ
  // console.log('BreathingCircle received state:', breathingState);

  const breathingTexts = {
    initial: t('breathing.initial'),
    inhale: t('breathing.inhale'),
    hold: t('breathing.hold'),
    exhale: t('breathing.exhale'),
    pause: t('breathing.pause'),
  };

  const circleVariants = {
    initial: { 
      scale: 0.6, 
      transition: { duration: 0.1, ease: 'easeInOut' } 
    },
    inhale: { 
      scale: 1.2, 
      transition: { duration: 5, ease: 'easeInOut' } 
    },
    hold: { 
      scale: 1.2, 
      transition: { duration: 0, ease: 'linear' } 
    },
    exhale: { 
      scale: 0.6, 
      transition: { duration: 6, ease: 'easeInOut' } 
    },
    pause: { 
      scale: 0.6, 
      transition: { duration: 0, ease: 'linear' } 
    },
  };

  return (
    <div 
      style={{
        position: 'relative',
        width: '320px',
        height: '400px',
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
          background: 'rgba(255, 225, 222, 0.2)',
          borderRadius: '20px'
        }}
      />
      
      {/* Breathing Guide Text */}
      {showText && (
        <div 
          className="absolute z-20 text-text"
          style={{
            width: '100%',
            textAlign: 'center',
            left: '50%',
            top: '20px',
            fontSize: '24px',
            fontWeight: 'bold',
            transform: 'translateX(-50%) translateY(2rem)'
          }}
        >
          {breathingTexts[breathingState]}
        </div>
      )}
      {/* Background Particles */}
      {[...Array(15)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full bg-white z-10"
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
        initial={false}
        className="absolute z-15"
        style={{ 
          width: '160px',
          height: '160px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, #ffc5c5 0%, #ffe1de 30%, #fff0f0 60%, #ffffff 100%)',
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

export default BreathingCircle 
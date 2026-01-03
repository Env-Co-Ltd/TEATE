'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { useLanguage } from '../../providers/LanguageProvider'

export function QuickActions() {
  const { t } = useLanguage()
  const router = useRouter()
  const [rabbitName, setRabbitName] = useState<string>('')
  const [currentTime, setCurrentTime] = useState(new Date())

  useEffect(() => {
    const storedName = localStorage.getItem('rabbitName')
    if (storedName) {
      setRabbitName(storedName)
    }
  }, [])

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 60000) // 1分ごとに更新

    return () => clearInterval(timer)
  }, [])

  const getRabbitImage = () => {
    const hour = currentTime.getHours()
    if (hour < 6 || hour > 22) {
      return '/app_images/rabbit-sleeping.png'
    }
    return '/app_images/rabbit-stay.png'
  }

  const isNightTime = () => {
    const hour = currentTime.getHours()
    return hour < 6 || hour > 22
  }

  const imageLinks = [
    {
      image: '/app_images/calm_mode.png',
      path: '/calm_mode'
    },
    {
      image: '/app_images/chat.png',
      path: '/chat'
    },
    {
      image: '/app_images/mindfullness.png',
      path: '/training'
    },
    {
      image: '/app_images/record.png',
      path: '/log'
    }
  ]

  return (
    <div className="space-y-8">
      <div 
        className="w-full flex flex-col items-center justify-center text-center space-y-4 p-6"
        style={{
          backgroundImage: 'url(/app_images/bg.png)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          borderRadius: '10px',
          marginTop: '-20px'
        }}
      >
        <div className="relative inline-block">
          <motion.div
            animate={isNightTime() ? { 
              y: [0, -3, 0],
              rotate: [0, -1, 0]
            } : {
              y: [0, -6, 0],
              scale: [1, 1.03, 1]
            }}
            transition={isNightTime() ? { 
              duration: 4,
              repeat: Infinity,
              ease: "easeInOut"
            } : {
              duration: 3,
              repeat: Infinity,
              ease: "easeInOut"
            }}
          >
            <img 
              src={getRabbitImage()} 
              alt="Rabbit" 
              style={{ width: '120px', height: '120px', display: 'block', margin: '0 auto' }}
              className="flex-shrink-0"
            />
          </motion.div>
        </div>
      </div>

      <div className="w-full flex flex-col items-center justify-center space-y-px sm:space-y-2" style={{ marginTop: '10px' }}>
        {imageLinks.map((link, index) => (
          <div key={index} className="relative inline-block w-full" style={{ position: 'relative' }}>
            <a
              href={link.path}
              onClick={(e) => {
                e.preventDefault()
                router.push(link.path)
              }}
              className="block relative px-2 sm:px-4"
              style={{ textAlign: 'center', position: 'relative' }}
            >
              <img
                src={link.image}
                alt={`Navigation ${index + 1}`}
                className="cursor-pointer rounded-xl"
                style={{ 
                  height: '60px', 
                  width: 'auto',
                  objectFit: 'contain',
                  display: 'block',
                  marginBottom: '4px',
                  marginLeft: 'auto',
                  marginRight: 'auto'
                }}
              />
              {(index === 0 || index === 1 || index === 2 || index === 3) && (
                <div 
                  style={{
                    position: 'absolute',
                    top: '0',
                    left: '50px',
                    right: '10px',
                    bottom: '0px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    pointerEvents: 'none',
                    zIndex: 999,
                    textAlign: 'center',
                    maxWidth: 'calc(100% - 60px)',
                    wordWrap: 'break-word',
                    overflowWrap: 'break-word'
                  }}
                >
                  {index === 0 && (
                    <>
                      <h2 className="text-text text-sm font-bold" style={{ 
                        margin: '0',
                        lineHeight: '1.2',
                        wordWrap: 'break-word',
                        overflowWrap: 'break-word',
                        maxWidth: '100%'
                      }}>
                        {t('calmMode.title') || 'Calm モード'}
                      </h2>
                      <p className="text-text" style={{ 
                        margin: '0',
                        marginTop: '3px',
                        lineHeight: '1.2',
                        fontSize: '10px',
                        wordWrap: 'break-word',
                        overflowWrap: 'break-word',
                        maxWidth: '100%'
                      }}>
                        {t('calmMode.description') || '発作時などに使ってください'}
                      </p>
                    </>
                  )}
                  {index === 1 && (
                    <>
                      <h2 className="text-text text-sm font-bold" style={{ 
                        margin: '0',
                        lineHeight: '1.2',
                        wordWrap: 'break-word',
                        overflowWrap: 'break-word',
                        maxWidth: '100%'
                      }}>
                        {rabbitName}{t('chat.title')}
                      </h2>
                      <p className="text-text" style={{ 
                        margin: '0',
                        marginTop: '3px',
                        lineHeight: '1.2',
                        fontSize: '10px',
                        wordWrap: 'break-word',
                        overflowWrap: 'break-word',
                        maxWidth: '100%'
                      }}>
                        {t('chat.description')}
                      </p>
                    </>
                  )}
                  {index === 2 && (
                    <>
                      <h2 className="text-text text-sm font-bold" style={{ 
                        margin: '0',
                        lineHeight: '1.2',
                        wordWrap: 'break-word',
                        overflowWrap: 'break-word',
                        maxWidth: '100%'
                      }}>
                        {t('training.title')}
                      </h2>
                      <p className="text-text" style={{ 
                        margin: '0',
                        marginTop: '3px',
                        lineHeight: '1.2',
                        fontSize: '10px',
                        wordWrap: 'break-word',
                        overflowWrap: 'break-word',
                        maxWidth: '100%'
                      }}>
                        {t('training.description')}
                      </p>
                    </>
                  )}
                  {index === 3 && (
                    <>
                      <h2 className="text-text text-sm font-bold" style={{ 
                        margin: '0',
                        lineHeight: '1.2',
                        wordWrap: 'break-word',
                        overflowWrap: 'break-word',
                        maxWidth: '100%'
                      }}>
                        {t('log.title')}
                      </h2>
                      <p className="text-text" style={{ 
                        margin: '0',
                        marginTop: '3px',
                        lineHeight: '1.2',
                        fontSize: '10px',
                        wordWrap: 'break-word',
                        overflowWrap: 'break-word',
                        maxWidth: '100%'
                      }}>
                        {t('log.description')}
                      </p>
                    </>
                  )}
                </div>
              )}
            </a>
          </div>
        ))}
      </div>
    </div>
  )
}
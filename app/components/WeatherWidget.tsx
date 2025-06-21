'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Cloud, Sun, CloudRain, CloudSnow, Wind, Droplets, Thermometer, AlertCircle, RefreshCw } from 'lucide-react'

interface WeatherData {
  temperature: number
  humidity: number
  description: string
  icon: string
  isMockData?: boolean
  error?: string
}

export function WeatherWidget() {
  const [weather, setWeather] = useState<WeatherData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    fetchWeather()
  }, [])

  const fetchWeather = async () => {
    try {
      setLoading(true)
      setError(false)
      console.log('Fetching weather data...')
      
      const response = await fetch('/api/weather')
      console.log('Weather API response status:', response.status)
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }
      
      const data = await response.json()
      console.log('Weather data received:', data)
      
      setWeather(data)
    } catch (error) {
      console.error('Weather fetch error:', error)
      setError(true)
      
      setWeather({
        temperature: 22,
        humidity: 65,
        description: '晴れ',
        icon: '01d',
        isMockData: true,
        error: error instanceof Error ? error.message : 'Unknown error'
      })
    } finally {
      setLoading(false)
    }
  }

  const getWeatherIcon = (iconCode: string) => {
    if (iconCode.includes('01')) return <Sun className="w-5 h-5 text-[#3a4664]" />
    if (iconCode.includes('02') || iconCode.includes('03') || iconCode.includes('04')) return <Cloud className="w-5 h-5 text-[#3a4664]" />
    if (iconCode.includes('09') || iconCode.includes('10')) return <CloudRain className="w-5 h-5 text-[#3a4664]" />
    if (iconCode.includes('13')) return <CloudSnow className="w-5 h-5 text-[#3a4664]" />
    if (iconCode.includes('50')) return <Wind className="w-5 h-5 text-[#3a4664]" />
    
    return <Sun className="w-5 h-5 text-[#3a4664]" />
  }

  if (loading) {
    return (
      <div 
        style={{ 
          display: 'inline-flex',
          alignItems: 'center',
          gap: '16px',
          minWidth: 'fit-content'
        }}
      >
        <div className="w-5 h-5 bg-[#3a4664]/20 rounded-full animate-pulse" />
        <div className="h-3 bg-[#3a4664]/20 rounded animate-pulse" style={{ width: '60px' }} />
        <div className="h-3 bg-[#3a4664]/20 rounded animate-pulse" style={{ width: '40px' }} />
        <div className="h-3 bg-[#3a4664]/20 rounded animate-pulse" style={{ width: '50px' }} />
      </div>
    )
  }

  if (!weather) {
    return (
      <div 
        style={{ 
          display: 'inline-flex',
          alignItems: 'center',
          gap: '12px',
          minWidth: 'fit-content'
        }}
      >
        <AlertCircle className="w-4 h-4 text-red-500" />
        <span className="text-sm text-[#3a4664]">エラー</span>
          <button 
            onClick={fetchWeather}
          className="text-sm text-[#3a4664] hover:text-[#3a4664]/80 underline flex items-center gap-1"
          >
          <RefreshCw className="w-3 h-3" />
            再試行
          </button>
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      style={{ 
        display: 'inline-flex',
        alignItems: 'center',
        gap: '16px',
        minWidth: 'fit-content'
      }}
    >
        {/* 天気アイコン */}
      <div style={{ flexShrink: 0 }}>
          {getWeatherIcon(weather.icon)}
      </div>
        
      {/* 気温 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
        <Thermometer className="w-4 h-4 text-[#3a4664]" />
        <span className="text-lg font-medium text-[#3a4664]" style={{ whiteSpace: 'nowrap' }}>
              {weather.temperature}°C
            </span>
          </div>
      
      {/* 天気説明 */}
      <div>
        <span className="text-sm text-[#3a4664]" style={{ whiteSpace: 'nowrap' }}>
            {weather.description}
          </span>
        </div>
        
        {/* 湿度 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
        <Droplets className="w-4 h-4 text-[#3a4664]" />
        <span className="text-sm text-[#3a4664]" style={{ whiteSpace: 'nowrap' }}>
              {weather.humidity}%
            </span>
        </div>

        {/* Error indicator */}
        {weather.isMockData && (
        <div className="w-2 h-2 bg-orange-400 rounded-full" style={{ flexShrink: 0 }} />
        )}
    </motion.div>
  )
}
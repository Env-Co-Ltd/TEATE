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
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchWeather()
  }, [])

  const fetchWeather = async () => {
    try {
      setLoading(true)
      setError(null)
      // console.log('Fetching weather data...')
      
      const response = await fetch('/api/weather')
      // console.log('Weather API response status:', response.status)
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }
      
      const data = await response.json()
      // console.log('Weather data received:', data)
      
      setWeather(data)
    } catch (error) {
      console.error('Weather fetch error:', error)
      setError('Failed to fetch weather data')
      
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
    if (iconCode.includes('01')) return <span style={{ color: '#3a4664' }}><Sun size={20} /></span>
    if (iconCode.includes('02') || iconCode.includes('03') || iconCode.includes('04')) return <span style={{ color: '#3a4664' }}><Cloud size={20} /></span>
    if (iconCode.includes('09') || iconCode.includes('10')) return <span style={{ color: '#3a4664' }}><CloudRain size={20} /></span>
    if (iconCode.includes('13')) return <span style={{ color: '#3a4664' }}><CloudSnow size={20} /></span>
    if (iconCode.includes('50')) return <span style={{ color: '#3a4664' }}><Wind size={20} /></span>
    return <span style={{ color: '#3a4664' }}><Sun size={20} /></span>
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
        <span style={{ color: '#ef4444' }}><AlertCircle size={16} /></span>
        <span className="text-sm text-[#3a4664]">エラー</span>
          <button 
            onClick={fetchWeather}
          className="text-sm text-[#3a4664] hover:text-[#3a4664]/80 underline flex items-center gap-1"
          >
          <span style={{ color: '#3a4664' }}><RefreshCw size={12} /></span>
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
        <span style={{ color: '#3a4664' }}><Thermometer size={16} /></span>
        <span className="text-lg font-medium text-[#3a4664]" style={{ whiteSpace: 'nowrap' }}>
              {weather.temperature}°C
            </span>
          </div>
        
        {/* 湿度 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
        <span style={{ color: '#3a4664' }}><Droplets size={16} /></span>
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
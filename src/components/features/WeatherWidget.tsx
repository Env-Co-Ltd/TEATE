'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Cloud, Sun, CloudRain, CloudSnow, Wind, Droplets, Thermometer, AlertCircle, RefreshCw } from 'lucide-react'
import { useLanguage } from '../../providers/LanguageProvider'

interface Location {
  lat: number
  lon: number
}

interface Weather {
  temperature: number
  humidity: number
  description: string
  icon: string
  isMockData?: boolean
}

export default function WeatherWidget() {
  const [weather, setWeather] = useState<Weather | null>(null)
  const [loading, setLoading] = useState(false)
  const [location, setLocation] = useState<Location | null>(null)
  const { t } = useLanguage()

  useEffect(() => {
    if (!location) {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            setLocation({
              lat: pos.coords.latitude,
              lon: pos.coords.longitude,
            });
          },
          (err) => {
            setLocation({ lat: 35.6762, lon: 139.6503 }); // 東京デフォルト
          }
        );
      } else {
        setLocation({ lat: 35.6762, lon: 139.6503 });
      }
    }
  }, [location]);

  useEffect(() => {
    if (!location) return;
    const today = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
    const cacheKey = `weather_${today}`;
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      setWeather(JSON.parse(cached));
      return;
    }
    fetchWeatherWithCache(location, cacheKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location]);

  const fetchWeatherWithCache = async (loc: Location, cacheKey: string) => {
    try {
      setLoading(true);
      const response = await fetch(`/api/weather?lat=${loc.lat}&lon=${loc.lon}`);
      if (!response.ok) {
        throw new Error('Weather API request failed');
      }
      const data = await response.json();
      setWeather(data);
      localStorage.setItem(cacheKey, JSON.stringify(data));
    } catch (err) {
      console.error('Failed to fetch weather:', err);
      setWeather(null);
    } finally {
      setLoading(false);
    }
  };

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
            onClick={() => {
              if (location) {
                fetchWeatherWithCache(location, `weather_${new Date().toISOString().slice(0, 10)}`);
              }
            }}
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
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const lat = searchParams.get('lat') || '35.6762'
  const lon = searchParams.get('lon') || '139.6503'
  const lang = searchParams.get('lang') || 'ja'

  console.log('Weather API called with params:', { lat, lon, lang })

  // Check if API key is available and properly configured
  if (!process.env.OPENWEATHER_API_KEY || process.env.OPENWEATHER_API_KEY === 'your_openweather_api_key') {
    console.warn('OpenWeatherMap API key not configured, using mock data')
    return NextResponse.json({
      temperature: 22,
      humidity: 65,
      description: '晴れ',
      icon: '01d',
      isMockData: true
    })
  }

  try {
    const apiUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${process.env.OPENWEATHER_API_KEY}&units=metric&lang=${lang}`
    
    console.log('Calling OpenWeatherMap API...')
    
    const response = await fetch(apiUrl, {
      headers: {
        'User-Agent': 'WeatherApp/1.0'
      },
      // Add timeout
      signal: AbortSignal.timeout(10000), // 10 second timeout
    })

    console.log('OpenWeatherMap API response status:', response.status)

    if (!response.ok) {
      throw new Error(`OpenWeatherMap API error! status: ${response.status}`)
    }

    const data = await response.json()
    console.log('OpenWeatherMap API data:', data)

    const weatherData = {
      temperature: Math.round(data.main.temp),
      humidity: data.main.humidity,
      description: data.weather[0].description,
      icon: data.weather[0].icon,
      isMockData: false
    }

    console.log('Processed weather data:', weatherData)
    return NextResponse.json(weatherData)

  } catch (error) {
    console.error('Weather API error:', error)
    
    // Return mock data as fallback with error info
    const fallbackData = {
      temperature: 22,
      humidity: 65,
      description: '晴れ',
      icon: '01d',
      isMockData: true,
      error: error instanceof Error ? error.message : 'Unknown error'
    }

    console.log('Returning fallback data:', fallbackData)
    return NextResponse.json(fallbackData)
  }
}
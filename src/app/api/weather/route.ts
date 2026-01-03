import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const latParam = searchParams.get('lat')
    const lonParam = searchParams.get('lon')
    const lang = searchParams.get('lang') || 'ja'

    // セキュリティ: 入力検証
    const lat = latParam ? parseFloat(latParam) : 35.6762
    const lon = lonParam ? parseFloat(lonParam) : 139.6503

    // セキュリティ: 座標の範囲検証（DoS攻撃防止）
    if (isNaN(lat) || isNaN(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      return NextResponse.json(
        { error: 'Invalid coordinates' },
        { status: 400 }
      )
    }

    // セキュリティ: 本番環境では機密情報をログに出力しない
    if (process.env.NODE_ENV === 'development') {
      console.log('Weather API called with params:', { lat, lon, lang })
    }

    // Check if API key is available and properly configured
    if (!process.env.OPENWEATHER_API_KEY || process.env.OPENWEATHER_API_KEY === 'your_openweather_api_key') {
      if (process.env.NODE_ENV === 'development') {
        console.warn('OpenWeatherMap API key not configured, using mock data')
      }
    return NextResponse.json({
      temperature: 22,
      humidity: 65,
      description: '晴れ',
      icon: '01d',
      isMockData: true
    })
  }

  try {
      // セキュリティ: URL構築時のインジェクション防止
      const apiUrl = new URL('https://api.openweathermap.org/data/2.5/weather')
      apiUrl.searchParams.set('lat', lat.toString())
      apiUrl.searchParams.set('lon', lon.toString())
      apiUrl.searchParams.set('appid', process.env.OPENWEATHER_API_KEY || '')
      apiUrl.searchParams.set('units', 'metric')
      apiUrl.searchParams.set('lang', lang)
      
      if (process.env.NODE_ENV === 'development') {
        console.log('Calling OpenWeatherMap API...')
      }
      
      const response = await fetch(apiUrl.toString(), {
        headers: {
          'User-Agent': 'WeatherApp/1.0'
        },
        // セキュリティ: タイムアウト設定（DoS攻撃防止）
        signal: AbortSignal.timeout(10000), // 10 second timeout
      })

      if (process.env.NODE_ENV === 'development') {
        console.log('OpenWeatherMap API response status:', response.status)
      }

    if (!response.ok) {
      throw new Error(`OpenWeatherMap API error! status: ${response.status}`)
    }

      const data = await response.json()
      
      // セキュリティ: レスポンスデータの検証
      if (!data || !data.main || !data.weather || !Array.isArray(data.weather) || data.weather.length === 0) {
        throw new Error('Invalid API response format')
      }

      const weatherData = {
        temperature: Math.round(data.main.temp),
        humidity: data.main.humidity,
        description: data.weather[0].description,
        icon: data.weather[0].icon,
        isMockData: false
      }

      if (process.env.NODE_ENV === 'development') {
        console.log('Processed weather data:', weatherData)
      }
      return NextResponse.json(weatherData)

    } catch (error) {
      // セキュリティ: エラーの詳細情報をログに出力しない（本番環境）
      if (process.env.NODE_ENV === 'development') {
        console.error('Weather API error:', error)
      }
      
      // セキュリティ: エラーの詳細情報をクライアントに返さない
      const fallbackData = {
        temperature: 22,
        humidity: 65,
        description: '晴れ',
        icon: '01d',
        isMockData: true
      }

      if (process.env.NODE_ENV === 'development') {
        console.log('Returning fallback data:', fallbackData)
      }
      return NextResponse.json(fallbackData)
    }
  } catch (error) {
    // セキュリティ: 予期しないエラーも詳細を返さない
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
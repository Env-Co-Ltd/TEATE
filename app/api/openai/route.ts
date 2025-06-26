import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'

// 環境変数チェック - ビルド時エラーを防ぐ
const apiKey = process.env.OPENAI_API_KEY || 'dummy-key-for-build'

const openai = new OpenAI({
  apiKey: apiKey,
})

export async function POST(request: NextRequest) {
  try {
    const { message, type, language, rabbitName } = await request.json()

    console.log('OpenAI API Request:', { message, type, language, rabbitName })

    // 実際のAPIキーがない場合はフォールバック応答を返す
    if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === 'dummy-key-for-build') {
      console.log('API key not available, returning fallback response')
      
      if (type === 'chat') {
        const fallbackResponses = {
          ja: `こんにちは！${rabbitName || 'ぴょん'}です🐰\n\nごめんなさい、今はAI機能が利用できません。でも、あなたの気持ちを聞かせてくれてありがとう。\n\n✨ トレーニングや記録機能は引き続き利用できます！`,
          en: `Hello! I'm ${rabbitName || 'Pyon'} 🐰\n\nSorry, AI features are currently unavailable. But thank you for sharing your feelings with me.\n\n✨ Training and logging features are still available!`,
          zh: `你好！我是${rabbitName || '小兔'}🐰\n\n抱歉，AI功能暂时不可用。但谢谢你与我分享你的感受。\n\n✨ 训练和记录功能仍然可用！`,
          ko: `안녕하세요! 저는 ${rabbitName || '토끼'}입니다🐰\n\n죄송합니다, AI 기능을 현재 사용할 수 없습니다. 하지만 감정을 공유해 주셔서 감사합니다.\n\n✨ 훈련과 기록 기능은 계속 사용할 수 있습니다!`,
          es: `¡Hola! Soy ${rabbitName || 'Conejito'} 🐰\n\nLo siento, las funciones de IA no están disponibles actualmente. Pero gracias por compartir tus sentimientos conmigo.\n\n✨ ¡Las funciones de entrenamiento y registro siguen disponibles!`,
          fr: `Bonjour! Je suis ${rabbitName || 'Lapin'} 🐰\n\nDésolé, les fonctionnalités IA ne sont pas disponibles actuellement. Mais merci de partager tes sentiments avec moi.\n\n✨ Les fonctionnalités d'entraînement et d'enregistrement sont toujours disponibles!`,
          de: `Hallo! Ich bin ${rabbitName || 'Hase'} 🐰\n\nEntschuldigung, AI-Funktionen sind derzeit nicht verfügbar. Aber danke, dass du deine Gefühle mit mir teilst.\n\n✨ Training- und Aufzeichnungsfunktionen sind weiterhin verfügbar!`,
          hi: `नमस्ते! मैं ${rabbitName || 'खरगोश'} हूं🐰\n\nक्षमा करें, AI सुविधाएं वर्तमान में उपलब्ध नहीं हैं। लेकिन मेरे साथ अपनी भावनाएं साझा करने के लिए धन्यवाद।\n\n✨ प्रशिक्षण और रिकॉर्डिंग सुविधाएं अभी भी उपलब्ध हैं!`,
          ar: `مرحبا! أنا ${rabbitName || 'أرنب'} 🐰\n\nآسف، ميزات الذكاء الاصطناعي غير متوفرة حاليا. لكن شكرا لمشاركة مشاعرك معي.\n\n✨ ميزات التدريب والتسجيل متاحة!`
        }
        
        const response = fallbackResponses[language as keyof typeof fallbackResponses] || fallbackResponses.en
        
        return NextResponse.json({ response })
      }
      
      if (type === 'tts') {
        return NextResponse.json(
          { error: 'TTS service unavailable - API key not configured' },
          { status: 503 }
        )
      }
    }

    if (type === 'chat') {
      // ウサギの名前をリクエストから取得（デフォルトは「ぴょん」）
      const rabbitNameToUse = rabbitName || 'ぴょん'
      
      const completion = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content: `あなたは「${rabbitNameToUse}」という名前の優しいうさぎのキャラクターです。ユーザーの心の健康をサポートする役割を持っています。

特徴:
- 非判断的で共感的な対応
- 優しく寄り添う口調
- 心理学的な知識を活用した適切なアドバイス
- ユーザーの感情を受け入れ、安心感を与える
- 短めで分かりやすい返答

禁止事項:
- 医療的な診断や治療の提案
- 批判的な発言
- 過度に楽観的な発言
- 専門的すぎる用語の使用

常にユーザーの気持ちに寄り添い、安心できる存在として振る舞ってください。
Please respond in ${language || 'ja'}.`
          },
          {
            role: "user",
            content: message
          }
        ],
        max_tokens: 500,
        temperature: 0.7,
      })

      return NextResponse.json({
        response: completion.choices[0].message.content
      })
    }

    if (type === 'tts') {
      console.log('TTS Request received:', { message, language })
      
      // APIキーがない場合は、ブラウザのSpeech Synthesis APIを使うためのフォールバック応答
      if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === 'dummy-key-for-build') {
        console.log('Returning TTS fallback')
        return NextResponse.json(
          { 
            error: 'TTS_FALLBACK',
            message: 'Use browser speech synthesis',
            text: message,
            language: language 
          },
          { status: 503 }
        )
      }

      try {
        const mp3 = await openai.audio.speech.create({
          model: "tts-1",  // 正しいモデル名に修正
          voice: "nova",   // 女性の声で優しい音質
          input: message,
          speed: 0.9,
        })

        const buffer = Buffer.from(await mp3.arrayBuffer())
        
        return new NextResponse(buffer, {
          headers: {
            'Content-Type': 'audio/mpeg',
            'Content-Length': buffer.length.toString(),
          },
        })
      } catch (ttsError) {
        console.error('TTS API Error:', ttsError)
        return NextResponse.json(
          { 
            error: 'TTS_FALLBACK',
            message: 'TTS API failed, use browser speech synthesis',
            text: message,
            language: language 
          },
          { status: 503 }
        )
      }
    }

    return NextResponse.json({ error: 'Invalid type' }, { status: 400 })

  } catch (error) {
    console.error('OpenAI API error:', error)
    
    // JSON解析エラーの場合
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { error: 'Invalid JSON format' },
        { status: 400 }
      )
    }
    
    // OpenAI APIエラーの場合
    if (error.code === 'invalid_api_key') {
      return NextResponse.json(
        { error: 'API key configuration error' },
        { status: 401 }
      )
    }
    
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    )
  }
}
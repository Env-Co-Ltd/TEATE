import { NextResponse } from 'next/server'
import OpenAI from 'openai'

// 翻訳関数
async function translateText(text: string, targetLanguage: string) {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error('OpenAI API key is not configured')
    }

    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    })

    const languageNames: { [key: string]: string } = {
      'ja': 'Japanese',
      'en': 'English',
      'zh': 'Chinese',
      'ko': 'Korean',
      'es': 'Spanish',
      'fr': 'French',
      'de': 'German',
      'hi': 'Hindi',
      'ar': 'Arabic'
    }

    const languageName = languageNames[targetLanguage] || targetLanguage

    const completion = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content: `You are a professional translator. Translate the given text to ${languageName}. Keep the same tone and nuance. Only respond with the translation, no explanations or additional text.`
        },
        {
          role: "user",
          content: text
        }
      ],
      temperature: 0.3,
      max_tokens: 500
    })

  return completion.choices[0].message.content
}

export async function POST(request: Request) {
  try {
    const { text, targetLanguage } = await request.json()
    
    // 翻訳処理（実際のAPIキーは環境変数から取得）
    const translatedText = await translateText(text, targetLanguage)

    return NextResponse.json({ translatedText })
  } catch (error) {
    console.error('Translation error:', error)
    return NextResponse.json({ error: 'Translation failed' }, { status: 500 })
  }
}
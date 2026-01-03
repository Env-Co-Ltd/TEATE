import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'
import { z } from 'zod'
import { getTranslationPrompt, type Language } from '@/lib/prompts/chatPrompts'

// 入力データの検証スキーマ
const translateRequestSchema = z.object({
  text: z.string()
    .min(1, 'テキストは必須です')
    .max(10000, 'テキストが長すぎます（最大10000文字）'),
  targetLanguage: z.enum(['ja', 'en', 'zh', 'ko', 'es', 'fr', 'de', 'hi', 'ar'])
    .optional()
    .default('en'),
  sourceLanguage: z.enum(['ja', 'en', 'zh', 'ko', 'es', 'fr', 'de', 'hi', 'ar'])
    .optional()
    .default('ja'),
})

// 翻訳処理を行う関数
async function translateText(
  text: string, 
  targetLanguage: Language, 
  sourceLanguage: Language
): Promise<string | null> {
  // APIキーがない場合のフォールバック（開発環境用）
  if (!process.env.OPENAI_API_KEY) {
    if (process.env.NODE_ENV === 'development') {
      console.warn('OpenAI API Key is missing. Returning original text.')
    }
    return text
  }

  try {
    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    })

    const translationPrompt = getTranslationPrompt(targetLanguage, sourceLanguage)

    const completion = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content: translationPrompt
        },
        {
          role: "user",
          content: text
        }
      ],
      temperature: 0.3,
      max_tokens: 1000 // 翻訳量に応じて調整
    })

    return completion.choices[0].message.content
  } catch (error) {
    console.error('OpenAI Translation Error:', error)
    throw error
  }
}

export async function POST(request: NextRequest) {
  try {
    // Content-Typeの検証
    const contentType = request.headers.get('content-type')
    if (!contentType?.includes('application/json')) {
      return NextResponse.json(
        { error: 'Content-Type must be application/json' },
        { status: 400 }
      )
    }

    // リクエストボディの取得とパース
    const body = await request.json()
    const result = translateRequestSchema.safeParse(body)

    if (!result.success) {
      // バリデーションエラーの詳細を返す
      return NextResponse.json(
        { error: 'Invalid request data', details: result.error.errors },
        { status: 400 }
      )
    }

    const { text, targetLanguage, sourceLanguage } = result.data

    // 翻訳実行
    const translatedText = await translateText(text, targetLanguage, sourceLanguage) // extract sourceLanguage too

    if (translatedText === null) {
        return NextResponse.json(
            { error: 'Translation failed' },
            { status: 500 }
        )
    }

    return NextResponse.json({ translatedText })

  } catch (error) {
    // 想定外のエラーハンドリング
    console.error('Translation API Error:', error)
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    )
  }
}
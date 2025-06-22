import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'

// 環境変数チェック - ビルド時エラーを防ぐ
const apiKey = process.env.OPENAI_API_KEY || 'dummy-key-for-build'

const openai = new OpenAI({
  apiKey: apiKey,
})

export async function POST(request: NextRequest) {
  try {
    // 実際のAPIキーがない場合はエラーレスポンスを返す
    if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === 'dummy-key-for-build') {
      return NextResponse.json(
        { error: 'OpenAI API key is not configured' },
        { status: 500 }
      )
    }

    const { message, type, language } = await request.json()

    if (type === 'chat') {
      const completion = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content: `あなたは「ぴょん」という名前の優しいうさぎのキャラクターです。ユーザーの心の健康をサポートする役割を持っています。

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
        max_tokens: 150,
        temperature: 0.7,
      })

      return NextResponse.json({
        response: completion.choices[0].message.content
      })
    }

    if (type === 'tts') {
      const mp3 = await openai.audio.speech.create({
        model: "tts-1",
        voice: "nova",
        input: message,
        speed: 0.9
      })

      const buffer = Buffer.from(await mp3.arrayBuffer())
      
      return new NextResponse(buffer, {
        headers: {
          'Content-Type': 'audio/mpeg',
          'Content-Length': buffer.length.toString(),
        },
      })
    }

    return NextResponse.json({ error: 'Invalid type' }, { status: 400 })

  } catch (error) {
    console.error('OpenAI API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
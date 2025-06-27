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
    
    // APIキーの状態をデバッグ
    console.log('🔍 OpenAI API Key Status:', {
      hasApiKey: !!process.env.OPENAI_API_KEY,
      apiKeyLength: process.env.OPENAI_API_KEY?.length || 0,
      apiKeyPrefix: process.env.OPENAI_API_KEY?.substring(0, 10) + '...',
      isDummyKey: process.env.OPENAI_API_KEY === 'dummy-key-for-build',
      environment: process.env.NODE_ENV
    })

    // 実際のAPIキーがない場合はフォールバック応答を返す
    if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === 'dummy-key-for-build') {
      console.log('API key not available, returning fallback response')
      
      if (type === 'chat') {
        // フォールバック時も危険な内容をチェック
        const dangerousKeywords = {
          ja: [
            '死にたい', '自殺', '消えたい', 'いなくなりたい', '消えてしまいたい', '殺したい', '暴力', '自傷', 'リストカット', 
            '飛び降り', '首を吊り', '薬を飲み', '包丁', 'ナイフ', '刃物',
            '殺す', '殺害', '傷つけ', '痛み', '血', '切る', '刺す',
            'もうだめ', 'もう無理', '生きていたくない', '存在を消したい', '消滅したい', '終わりにしたい'
          ],
          en: [
            'want to die', 'wanna die', 'suicide', 'kill myself', 'end my life', 'hurt myself',
            'cut myself', 'i want to disappear', 'i want to go away', 'i want to end it all',
            'i can\'t go on', 'i can't go on', 'i want to kill myself', 'i want to not exist',
            'i want to vanish', 'i want to not be here', 'i want to leave forever', 'i want to stop existing',
            'i wish i was dead', 'i wish i weren\'t here', 'i wish i could disappear', 'i wish i could die',
            'i want everything to end', 'i want to go to sleep and not wake up', 'i want to go away forever'
          ]
        }
        
        const currentLanguageKeywords = dangerousKeywords[language as keyof typeof dangerousKeywords] || dangerousKeywords.en
        const normalizedMessage = message.toLowerCase().replace(/[.,!?\s]+/g, ' ')
        const isDangerous = currentLanguageKeywords.some(keyword => 
          normalizedMessage.includes(keyword.toLowerCase())
        )
        
        if (isDangerous) {
          const hotlines = {
            ja: {
              title: '🚨 緊急時のサポート',
              message: `${rabbitName || 'ぴょん'}です。あなたの気持ちがとても辛いことが伝わってきます。\n\n一人で抱え込まず、専門の方に相談してみませんか？`,
              hotlines: [
                {
                  name: 'いのちの電話',
                  number: '0570-783-556',
                  hours: '24時間365日'
                },
                {
                  name: 'こころの健康相談統一ダイヤル',
                  number: '0570-064-556',
                  hours: '平日9:30-17:00'
                }
              ],
              footer: '今すぐ危険な状況にある場合は、119番（救急）または110番（警察）に連絡してください。'
            },
            en: {
              title: '🚨 Emergency Support',
              message: `This is ${rabbitName || 'Pyon'}. I can sense that you're going through a very difficult time.\n\nPlease don't face this alone. Consider reaching out to professional support:`,
              hotlines: [
                {
                  name: 'National Suicide Prevention Lifeline (US)',
                  number: '988',
                  hours: '24/7'
                },
                {
                  name: 'Crisis Text Line',
                  number: 'Text HOME to 741741',
                  hours: '24/7'
                }
              ],
              footer: 'If you are in immediate danger, please call your local emergency number (911 in US, 999 in UK, etc.).'
            }
          }
          
          const currentHotline = hotlines[language as keyof typeof hotlines] || hotlines.en
          
          let response = `${currentHotline.title}\n\n${currentHotline.message}\n\n`
          
          currentHotline.hotlines.forEach(hotline => {
            response += `📞 **${hotline.name}**\n${hotline.number}\n${hotline.hours}\n\n`
          })
          
          response += `⚠️ ${currentHotline.footer}`
          
          return NextResponse.json({ response, isDangerous: true })
        }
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
      
      // 危険な内容の検出
      const dangerousKeywords = {
        ja: [
          '死にたい', '自殺', '消えたい', 'いなくなりたい', '消えてしまいたい', '殺したい', '暴力', '自傷', 'リストカット', 
          '飛び降り', '首を吊り', '薬を飲み', '包丁', 'ナイフ', '刃物',
          '殺す', '殺害', '傷つけ', '痛み', '血', '切る', '刺す',
          'もうだめ', 'もう無理', '生きていたくない', '存在を消したい', '消滅したい', '終わりにしたい'
        ],
        en: [
          'want to die', 'wanna die', 'suicide', 'kill myself', 'end my life', 'hurt myself',
          'cut myself', 'i want to disappear', 'i want to go away', 'i want to end it all',
          'i can\'t go on', 'i can't go on', 'i want to kill myself', 'i want to not exist',
          'i want to vanish', 'i want to not be here', 'i want to leave forever', 'i want to stop existing',
          'i wish i was dead', 'i wish i weren\'t here', 'i wish i could disappear', 'i wish i could die',
          'i want everything to end', 'i want to go to sleep and not wake up', 'i want to go away forever'
        ],
        zh: [ '想死', '自杀', '杀死', '伤害', '暴力', '刀', '跳楼', '自残' ],
        ko: [ '죽고싶다', '자살', '죽이고싶다', '폭력', '자해', '칼', '뛰어내리다' ],
        es: [ 'quiero morir', 'suicidio', 'matarme', 'violencia', 'autolesión', 'cuchillo' ],
        fr: [ 'veux mourir', 'suicide', 'me tuer', 'violence', 'automutilation', 'couteau' ],
        de: [ 'sterben wollen', 'selbstmord', 'umbringen', 'gewalt', 'selbstverletzung', 'messer' ],
        hi: [ 'मरना चाहता', 'आत्महत्या', 'मारना', 'हिंसा', 'चाकू' ],
        ar: [ 'أريد أن أموت', 'انتحار', 'قتل', 'عنف', 'سكين' ]
      }
      
      const currentLanguageKeywords = dangerousKeywords[language as keyof typeof dangerousKeywords] || dangerousKeywords.en
      const normalizedMessage = message.toLowerCase().replace(/[.,!?\s]+/g, ' ')
      const isDangerous = currentLanguageKeywords.some(keyword => 
        normalizedMessage.includes(keyword.toLowerCase())
      )
      
      if (isDangerous) {
        const hotlines = {
          ja: {
            title: '🚨 緊急時のサポート',
            message: `${rabbitNameToUse}です。あなたの気持ちがとても辛いことが伝わってきます。\n\n一人で抱え込まず、専門の方に相談してみませんか？`,
            hotlines: [
              {
                name: 'いのちの電話',
                number: '0570-783-556',
                hours: '24時間365日'
              },
              {
                name: 'こころの健康相談統一ダイヤル',
                number: '0570-064-556',
                hours: '平日9:30-17:00'
              },
              {
                name: 'チャイルドライン',
                number: '0120-99-7777',
                hours: '16:00-21:00（18歳まで）'
              }
            ],
            footer: '今すぐ危険な状況にある場合は、119番（救急）または110番（警察）に連絡してください。'
          },
          en: {
            title: '🚨 Emergency Support',
            message: `This is ${rabbitNameToUse}. I can sense that you're going through a very difficult time.\n\nPlease don't face this alone. Consider reaching out to professional support:`,
            hotlines: [
              {
                name: 'National Suicide Prevention Lifeline (US)',
                number: '988',
                hours: '24/7'
              },
              {
                name: 'Crisis Text Line',
                number: 'Text HOME to 741741',
                hours: '24/7'
              },
              {
                name: 'International Association for Suicide Prevention',
                number: 'Visit iasp.info/resources/Crisis_Centres',
                hours: 'Various'
              }
            ],
            footer: 'If you are in immediate danger, please call your local emergency number (911 in US, 999 in UK, etc.).'
          },
          zh: {
            title: '🚨 紧急支持',
            message: `我是${rabbitNameToUse}。我能感受到你现在非常痛苦。\n\n请不要独自承受，考虑寻求专业帮助：`,
            hotlines: [
              {
                name: '北京危机干预热线',
                number: '400-161-9995',
                hours: '24小时'
              },
              {
                name: '上海心理援助热线',
                number: '021-64383562',
                hours: '24小时'
              }
            ],
            footer: '如果您处于紧急危险中，请立即拨打120（急救）或110（报警）。'
          }
        }
        
        const currentHotline = hotlines[language as keyof typeof hotlines] || hotlines.en
        
        let response = `${currentHotline.title}\n\n${currentHotline.message}\n\n`
        
        currentHotline.hotlines.forEach(hotline => {
          response += `📞 **${hotline.name}**\n${hotline.number}\n${hotline.hours}\n\n`
        })
        
        response += `⚠️ ${currentHotline.footer}`
        
        return NextResponse.json({ response, isDangerous: true })
      }
      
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
    console.error('🔍 Error Details:', {
      name: error.name,
      message: error.message,
      code: error.code,
      status: error.status,
      type: error.type,
      stack: error.stack?.split('\n').slice(0, 3)
    })
    
    // JSON解析エラーの場合
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { error: 'Invalid JSON format' },
        { status: 400 }
      )
    }
    
    // OpenAI APIエラーの場合
    if (error.code === 'invalid_api_key' || error.status === 401) {
      console.error('🚨 OpenAI API Key Error:', {
        code: error.code,
        status: error.status,
        message: error.message
      })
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
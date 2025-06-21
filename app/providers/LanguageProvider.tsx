'use client'

import React, { createContext, useContext, useState, useEffect } from 'react'

// サポートする言語の定義
export type Language = 'ja' | 'en' | 'zh' | 'ko' | 'es' | 'fr' | 'de' | 'hi' | 'ar'

// 言語コードとサポート言語のマッピング
const LANGUAGE_MAPPINGS: { [key: string]: Language } = {
  'ja': 'ja',    // 日本語
  'ja-jp': 'ja', // 日本語（日本）
  'en': 'en',    // 英語
  'en-us': 'en', // 英語（アメリカ）
  'en-gb': 'en', // 英語（イギリス）
  'zh': 'zh',    // 中国語
  'zh-cn': 'zh', // 中国語（簡体字）
  'zh-tw': 'zh', // 中国語（繁体字）
  'ko': 'ko',    // 韓国語
  'ko-kr': 'ko', // 韓国語（韓国）
  'es': 'es',    // スペイン語
  'es-es': 'es', // スペイン語（スペイン）
  'es-mx': 'es', // スペイン語（メキシコ）
  'fr': 'fr',    // フランス語
  'fr-fr': 'fr', // フランス語（フランス）
  'de': 'de',    // ドイツ語
  'de-de': 'de', // ドイツ語（ドイツ）
  'hi': 'hi',    // ヒンディー語
  'hi-in': 'hi', // ヒンディー語（インド）
  'ar': 'ar',    // アラビア語
  'ar-sa': 'ar', // アラビア語（サウジアラビア）
  'ar-ae': 'ar', // アラビア語（UAE）
  'ar-eg': 'ar', // アラビア語（エジプト）
}

// デフォルト言語
const DEFAULT_LANGUAGE: Language = 'en'

interface LanguageContextType {
  language: Language
  setLanguage: (lang: Language) => void
  t: (key: string) => string
  getSupportedLanguages: () => Language[]
  translateText: (text: string) => Promise<string>
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined)

// 翻訳キャッシュの型定義
interface TranslationCache {
  [key: string]: {
    [lang: string]: string
  }
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<Language>(DEFAULT_LANGUAGE)
  const [isInitialized, setIsInitialized] = useState(false)
  const [translationCache, setTranslationCache] = useState<TranslationCache>({})

  // ブラウザの言語設定から最適な言語を検出する
  const detectLanguage = (): Language => {
    // ブラウザの言語設定を取得
    const browserLanguages = navigator.languages || [navigator.language]
    
    // 優先順位の高い言語から順にマッチするものを探す
    for (const browserLang of browserLanguages) {
      const langCode = browserLang.toLowerCase()
      
      // 完全一致を確認
      if (LANGUAGE_MAPPINGS[langCode]) {
        return LANGUAGE_MAPPINGS[langCode]
      }
      
      // 部分一致を確認（例：'en-US' → 'en'）
      const primaryLang = langCode.split('-')[0]
      if (LANGUAGE_MAPPINGS[primaryLang]) {
        return LANGUAGE_MAPPINGS[primaryLang]
      }
    }
    
    // マッチする言語が見つからない場合はデフォルト言語を返す
    return DEFAULT_LANGUAGE
  }

  useEffect(() => {
    // ローカルストレージから言語設定を取得
    const savedLanguage = localStorage.getItem('preferred_language') as Language
    
    if (savedLanguage && Object.values(LANGUAGE_MAPPINGS).includes(savedLanguage)) {
      // 保存された設定があり、サポートされている言語であればそれを使用
      setLanguage(savedLanguage)
    } else {
      // ブラウザの言語設定を検出
      const detectedLang = detectLanguage()
      setLanguage(detectedLang)
      // 検出した言語を保存
      localStorage.setItem('preferred_language', detectedLang)
    }
    
    setIsInitialized(true)
  }, [])

  // 言語設定が変更されたら保存
  useEffect(() => {
    if (isInitialized) {
      localStorage.setItem('preferred_language', language)
    }
  }, [language, isInitialized])

  // サポートされている言語のリストを取得
  const getSupportedLanguages = (): Language[] => {
    return Array.from(new Set(Object.values(LANGUAGE_MAPPINGS)))
  }

  // テキストを翻訳する関数
  const translateText = async (text: string): Promise<string> => {
    try {
      // キャッシュをチェック（メモリキャッシュ）
      if (translationCache[text]?.[language]) {
        return translationCache[text][language]
      }

      // LocalStorageキャッシュをチェック
      const cacheKey = `translation_${language}_${text}`
      const cachedTranslation = localStorage.getItem(cacheKey)
      if (cachedTranslation) {
        console.log('Using cached translation for:', text)
        // メモリキャッシュにも保存
        setTranslationCache(prev => ({
          ...prev,
          [text]: {
            ...(prev[text] || {}),
            [language]: cachedTranslation
          }
        }))
        return cachedTranslation
      }

      // 空のテキストや短すぎるテキストは翻訳しない
      if (!text || text.length < 2) {
        return text
      }

      // APIを呼び出して翻訳を取得
      const response = await fetch('/api/translate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text,
          targetLanguage: language,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        console.error('Translation API error:', {
          status: response.status,
          statusText: response.statusText,
          error: errorData
        })
        
        // APIキーが設定されていない場合やその他のエラーの場合
        if (response.status === 500 && errorData.error?.includes('API key')) {
          throw new Error('OpenAI API key not configured')
        }
        
        throw new Error(`Translation failed: ${response.status} ${response.statusText}`)
      }

      const data = await response.json()
      const translation = data.translation

      if (!translation) {
        throw new Error('No translation received from API')
      }

      // LocalStorageにキャッシュを保存
      localStorage.setItem(cacheKey, translation)

      // メモリキャッシュに保存
      setTranslationCache(prev => ({
        ...prev,
        [text]: {
          ...(prev[text] || {}),
          [language]: translation
        }
      }))

      return translation
    } catch (error) {
      console.error('Translation error:', error)
      // エラーの場合は元のテキストを返す（英語フォールバック）
      return text
    }
  }

  const t = (key: string): string => {
    // 翻訳辞書
    const translations: { [key: string]: { [key in Language]: string } } = {
      welcome: {
        ja: 'ようこそ',
        en: 'Welcome',
        zh: '欢迎',
        ko: '환영합니다',
        es: 'Bienvenido',
        fr: 'Bienvenue',
        de: 'Willkommen',
        hi: 'स्वागत है',
        ar: 'مرحباً'
      },
      'breathing.total_time': {
        ja: '合計時間',
        en: 'Total Time',
        zh: '总时间',
        ko: '총 시간',
        es: 'Tiempo Total',
        fr: 'Temps Total',
        de: 'Gesamtzeit',
        hi: 'कुल समय',
        ar: 'الوقت الإجمالي'
      },
      'breathing.instruction': {
        ja: 'まず、ゆっくりと落ち着いていきましょう',
        en: 'First, let\'s calm down slowly',
        zh: '首先，让我们慢慢冷静下来',
        ko: '먼저, 천천히 진정합시다',
        es: 'Primero, vamos a calmarnos lentamente',
        fr: 'Tout d\'abord, calmons-nous lentement',
        de: 'Zuerst wollen wir uns langsam beruhigen',
        hi: 'सबसे पहले, आइए धीरे-धीरे शांत हों',
        ar: 'أولاً، دعنا نهدأ ببطء'
      },
      welcome_sub_message: {
        ja: 'この旅があなたの心をサポートすることを願っています。',
        en: 'I hope that you will find this journey helpful.',
        zh: '希望这段旅程能帮助到你。',
        ko: '이 여정이 도움이 되기를 바랍니다.',
        es: 'Espero que este viaje te sea útil.',
        fr: "J'espère que ce voyage vous sera utile.",
        de: 'Ich hoffe, diese Reise wird dir helfen.',
        hi: 'मुझे आशा है कि यह यात्रा आपके लिए मददगार होगी।',
        ar: 'آمل أن تجد هذه الرحلة مفيدة.'
      },
      next_ja_help: {
        ja: 'あとから変更できます',
        en: 'You can change the name later',
        zh: '稍后可以更改名称',
        ko: '나중에 이름을 변경할 수 있습니다',
        es: 'Puedes cambiar el nombre más tarde',
        fr: 'Vous pouvez changer le nom plus tard',
        de: 'Du kannst den Namen später ändern',
        hi: 'आप बाद में नाम बदल सकते हैं',
        ar: 'يمكنك تغيير الاسم لاحقاً'
      },
      'greeting.morning': {
        ja: 'おはようございます',
        en: 'Good morning',
        zh: '早上好',
        ko: '좋은 아침',
        es: 'Buenos días',
        fr: 'Bonjour',
        de: 'Guten Morgen',
        hi: 'सुप्रभात',
        ar: 'صباح الخير'
      },
      'greeting.afternoon': {
        ja: 'こんにちは',
        en: 'Good afternoon',
        zh: '下午好',
        ko: '좋은 오후',
        es: 'Buenas tardes',
        fr: 'Bon après-midi',
        de: 'Guten Tag',
        hi: 'नमस्ते',
        ar: 'مساء الخير'
      },
      'greeting.evening': {
        ja: 'こんばんは',
        en: 'Good evening',
        zh: '晚上好',
        ko: '좋은 저녁',
        es: 'Buenas noches',
        fr: 'Bonsoir',
        de: 'Guten Abend',
        hi: 'शुभ संध्या',
        ar: 'مساء الخير'
      },
      'greeting.night': {
        ja: 'こんばんは',
        en: 'Good evening',
        zh: '晚上好',
        ko: '안녕하세요',
        es: 'Buenas noches',
        fr: 'Bonsoir',
        de: 'Guten Abend',
        hi: 'शुभ रात्रि',
        ar: 'مساء الخير'
      },
      'dailyTip.today': {
        ja: '今日も一歩ずつ、自分のペースで進んでいきましょう',
        en: 'Let\'s take it one step at a time, at your own pace today',
        zh: '今天让我们按照自己的节奏，一步一步地前进',
        ko: '오늘도 자신의 속도로 한 걸음씩 나아가요',
        es: 'Vamos paso a paso, a tu propio ritmo hoy',
        fr: 'Allons-y étape par étape, à votre rythme aujourd\'hui',
        de: 'Gehen wir heute Schritt für Schritt in Ihrem eigenen Tempo',
        hi: 'आज अपनी गति से एक-एक कदम उठाें',
        ar: 'دعونا نأخذ الأمر خطوة بخطوة، بوتيرتك اليوم'
      },
      'calmMode.title': {
        ja: 'Calm モード',
        en: 'Calm Mode',
        zh: '冷静模式',
        ko: '차분한 모드',
        es: 'Modo Calma',
        fr: 'Mode Calme',
        de: 'Ruhiger Modus',
        hi: 'शांत मोड',
        ar: 'وضع الهدوء'
      },
      'calmMode.description': {
        ja: '発作時などに使ってください',
        en: 'Use during panic attacks or emergencies',
        zh: '在恐慌发作等情况下使用',
        ko: '공황 발작 등에 사용하세요',
        es: 'Usar durante ataques de pánico o emergencias',
        fr: 'À utiliser lors de crises de panique ou d\'urgences',
        de: 'Bei Panikattacken oder Notfällen verwenden',
        hi: 'पैनिक अटैक या आपातकाल के दौरान उपयोग करें',
        ar: 'استخدم أثناء نوبات الهلع أو الطوارئ'
      },
      'chat.title': {
        ja: 'と話す',
        en: 'Chat with',
        zh: '与聊天',
        ko: '와 대화하기',
        es: 'Chatear con',
        fr: 'Discuter avec',
        de: 'Chatten mit',
        hi: 'के साथ चैट करें',
        ar: 'دردش مع'
      },
      'chat.description': {
        ja: 'いつでも話しかけて！おしゃべりしよう！',
        en: 'Talk to me anytime! Let\'s chat!',
        zh: '随时和我聊天！让我们聊天吧！',
        ko: '언제든지 말을 걸어보세요! 채팅해요!',
        es: '¡Háblame cuando quieras! ¡Charlemos!',
        fr: 'Parlez-moi à tout moment ! Discutons !',
        de: 'Sprich mich jederzeit an! Lass uns chatten!',
        hi: 'कभी भी मुझसे बात करें! चलो बात करते हैं!',
        ar: 'تحدث معي في أي وقت! دعونا نتحدث!'
      },
      'training.title': {
        ja: 'マインドトレーニング',
        en: 'Mindfulness',
        zh: '正念训练',
        ko: '마음챙김 훈련',
        es: 'Entrenamiento',
        fr: 'Entraînement',
        de: 'Achtsamkeitstraining',
        hi: 'माइंडफुलनेस प्रशिक्षण',
        ar: 'تدريب اليقظة الذهنية'
      },
      'training.description': {
        ja: 'トレーニングとその日の記録ができるよ',
        en: 'Training and daily record keeping',
        zh: '训练和每日记录',
        ko: '훈련과 일일 기록을 할 수 있어요',
        es: 'Entrenamiento y registro diario',
        fr: 'Entraînement et tenue de registre quotidien',
        de: 'Training und tägliche Aufzeichnungen',
        hi: 'प्रशिक्षण और दैनिक रिकॉर्ड रखना',
        ar: 'التدريب وحفظ السجلات اليومية'
      },
      'reflection.title': {
        ja: 'ふりかえり',
        en: 'Reflection',
        zh: '反思',
        ko: '돌아보기',
        es: 'Reflexión',
        fr: 'Réflexion',
        de: 'Reflexion',
        hi: 'चिंतन',
        ar: 'التأمل'
      },
      'reflection.description': {
        ja: '今までの記録で自分のことを知ろう！',
        en: 'Learn about yourself through your records!',
        zh: '通过记录了解自己！',
        ko: '지금까지의 기록으로 자신을 알아보세요!',
        es: '¡Aprende sobre ti mismo a través de tus registros!',
        fr: 'Apprenez à vous connaître grâce à vos enregistrements !',
        de: 'Lerne dich durch deine Aufzeichnungen kennen!',
        hi: 'अपने रिकॉर्ड के माध्यम से अपने बारे में जानें!',
        ar: 'تعرف على نفسك من خلال سجلاتك!'
      }
      // 他の翻訳キーをここに追加
    }

    // 辞書に登録されている場合はそれを使用
    if (translations[key]?.[language]) {
      return translations[key][language]
    }

    // 辞書にない場合は自動翻訳を試みる
    translateText(key).then(translation => {
      // 翻訳結果を辞書に追加
      translations[key] = {
        ...translations[key],
        [language]: translation
      }
    })

    return key // 翻訳が完了するまでは元のテキストを表示
  }

  if (!isInitialized) {
    return null // 初期化中は何も表示しない
  }

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, getSupportedLanguages, translateText }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  const context = useContext(LanguageContext)
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider')
  }
  return context
}
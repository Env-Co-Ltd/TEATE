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
  t: (key: string, replacements?: { [key: string]: string }) => string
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

// 翻訳辞書をエクスポート可能にする
export const translations: { [key: string]: { [key in Language]: string } } = {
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
  'breathing.instruction_calm': {
    ja: '大丈夫！',
    en: 'It\'s okay!',
    zh: '没关系！',
    ko: '괜찮아요!',
    es: '¡Está bien!',
    fr: 'C\'est bien !',
    de: 'Es ist in Ordnung!',
    hi: 'ठीक है!',
    ar: 'لا بأس!'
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
  'mood.question': {
    ja: '今の気分はどう？',
    en: 'How are you feeling now?',
    zh: '现在感觉怎么样？',
    ko: '지금 기분이 어때?',
    es: '¿Cómo te sientes ahora?',
    fr: 'Comment te sens-tu maintenant ?',
    de: 'Wie fühlst du dich jetzt?',
    hi: 'अब आप कैसा महसूस कर रहे हैं?',
    ar: 'كيف تشعر الآن؟'
  },
  'mood.very_bad': {
    ja: 'とても悪い',
    en: 'Very Bad',
    zh: '非常糟糕',
    ko: '매우 나쁨',
    es: 'Muy Mal',
    fr: 'Très Mauvais',
    de: 'Sehr Schlecht',
    hi: 'बहुत खराब',
    ar: 'سيئ جدا'
  },
  'mood.bad': {
    ja: '悪い',
    en: 'Bad',
    zh: '不好',
    ko: '나쁨',
    es: 'Mal',
    fr: 'Mauvais',
    de: 'Schlecht',
    hi: 'खराब',
    ar: 'سيئ'
  },
  'mood.normal': {
    ja: 'ふつう',
    en: 'Normal',
    zh: '一般',
    ko: '보통',
    es: 'Normal',
    fr: 'Normal',
    de: 'Normal',
    hi: 'सामान्य',
    ar: 'عادي'
  },
  'mood.good': {
    ja: '良い',
    en: 'Good',
    zh: '很好',
    ko: '좋음',
    es: 'Bien',
    fr: 'Bien',
    de: 'Gut',
    hi: 'अच्छा',
    ar: 'جيد'
  },
  'mood.very_good': {
    ja: 'とても良い',
    en: 'Very Good',
    zh: '非常好',
    ko: '매우 좋음',
    es: 'Muy Bien',
    fr: 'Très Bien',
    de: 'Sehr Gut',
    hi: 'बहुत अच्छा',
    ar: 'جيد جدا'
  },
  'mood.set': {
    ja: '記録する',
    en: 'Set',
    zh: '设置',
    ko: '설정',
    es: 'Establecer',
    fr: 'Définir',
    de: 'Einstellen',
    hi: 'सेट',
    ar: 'ضبط'
  },
  'mood.logged_today': {
    ja: '記録済み',
    en: 'Logged',
    zh: '已记录',
    ko: '기록됨',
    es: 'Registrado',
    fr: 'Enregistré',
    de: 'Gespeichert',
    hi: 'लॉग किया गया',
    ar: 'تم التسجيل'
  },
  'header.settings': {
    ja: '設定',
    en: 'Settings',
    ko: '설정',
    zh: '设置',
    es: 'Ajustes',
    fr: 'Paramètres',
    de: 'Einstellungen',
    hi: 'सेटिंग्स',
    ar: 'الإعدادات'
  },
  'header.guest': {
    ja: 'ゲスト',
    en: 'Guest',
    zh: '游客',
    ko: '게스트',
    es: 'Invitado',
    fr: 'Invité',
    de: 'Gast',
    hi: 'अतिथि',
    ar: 'ضيف'
  },
  'header.user': {
    ja: 'ユーザー',
    en: 'User',
    ko: '사용자',
    zh: '用户',
    es: 'Usuario',
    fr: 'Utilisateur',
    de: 'Benutzer',
    hi: 'उपयोगकर्ता',
    ar: 'مستخدم'
  },
  'header.logout': {
    ja: 'ログアウト',
    en: 'Logout',
    zh: '登出',
    ko: '로그아웃',
    es: 'Cerrar sesión',
    fr: 'Déconnexion',
    de: 'Abmelden',
    hi: 'लॉग आउट',
    ar: 'تسجيل الخروج'
  },
  'header.login_with_google': {
    ja: 'Googleでログイン',
    en: 'Login with Google',
    zh: '使用Google登录',
    ko: 'Google로 로그인',
    es: 'Iniciar sesión con Google',
    fr: 'Se connecter avec Google',
    de: 'Mit Google anmelden',
    hi: 'Google से लॉग इन करें',
    ar: 'تسجيل الدخول باستخدام جوجل'
  },
  'dailyTip.today': {
    ja: '今日も一歩ずつ、自分のペースで進んでいきましょう',
    en: 'Let\'s take it one step at a time, at your own pace today',
    zh: '今天让我们按照自己的节奏，一步一步地前进',
    ko: '오늘도 자신의 속도로 한 걸음씩 나아가요',
    es: 'Vamos paso a paso, a tu propio ritmo hoy',
    fr: 'Allons-y étape par étape, à votre rythme aujourd\'hui',
    de: 'Gehen wir heute Schritt für Schritt in Ihrem eigenen Tempo',
    hi: 'आज अपनी गति से एक-एक कदम उठाएं',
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
  'log.title': {
    ja: '記録',
    en: 'Log',
    zh: '记录',
    ko: '기록',
    es: 'Registro',
    fr: 'Journal',
    de: 'Protokoll',
    hi: 'लॉग',
    ar: 'سجل'
  },
  'log.description': {
    ja: '過去の気分や活動を振り返る',
    en: 'Review past moods and activities',
    zh: '回顾过去的心情和活动',
    ko: '과거의 기분과 활동을 돌아보세요',
    es: 'Revisa estados de ánimo y actividades pasadas',
    fr: 'Passez en revue les humeurs et activités passées',
    de: 'Überprüfe vergangene Stimmungen und Aktivitäten',
    hi: 'पिछले मूड और गतिविधियों की समीक्षा करें',
    ar: 'مراجعة الحالات المزاجية والأنشطة السابقة'
  },
  'chat.initialMessage': {
    ja: 'こんにちは！何でも話してくださいね！',
    en: "Hello! Feel free to talk about anything!",
    zh: '你好！有什么都可以跟我说哦！',
    ko: '안녕하세요! 무엇이든 이야기해주세요!',
    es: '¡Hola! ¡No dudes en hablar de lo que sea!',
    fr: "Bonjour ! N'hésitez pas à parler de tout.",
    de: 'Hallo! Du kannst über alles reden.',
    hi: 'नमस्ते! किसी भी बारे में बात करने में संकोच न करें!',
    ar: 'مرحباً! لا تتردد في الحديث عن أي شيء'
  },
  'chat.placeholder': {
    ja: 'メッセージを入力...',
    en: 'Type a message...',
    zh: '输入消息...',
    ko: '메시지를 입력하세요...',
    es: 'Escribe un mensaje...',
    fr: 'Écrivez un message...',
    de: 'Nachricht eingeben...',
    hi: 'एक संदेश लिखें...',
    ar: 'اكتب رسالة...'
  },
  'chat.errorMessage': {
    ja: 'ごめんなさい、ちょっと調子が悪いみたい...。少し時間をおいてから、もう一度話しかけてみてね。',
    en: "I'm sorry, something seems to be wrong... Please try talking to me again after a little while.",
    zh: '抱歉，好像有点问题……请稍后再跟我说话。',
    ko: '죄송합니다. 뭔가 좀 이상한 것 같아요... 잠시 후에 다시 말을 걸어주세요.',
    es: 'Lo siento, parece que algo va mal... Por favor, intenta hablarme de nuevo en un momento.',
    fr: "Je suis désolé, quelque chose ne va pas... Essayez de me reparler dans un petit moment.",
    de: 'Entschuldigung, irgendetwas scheint nicht zu stimmen... Bitte versuche es in einer Weile noch einmal.',
    hi: 'मुझे खेद है, कुछ गड़बड़ लगती है... कृपया थोड़ी देर बाद मुझसे फिर से बात करने का प्रयास करें।',
    ar: 'أنا آسف، يبدو أن هناك خطأ ما... يرجى محاولة التحدث معي مرة أخرى بعد قليل'
  },
  'meta.title': {
    ja: 'TE・A・TE',
    en: 'TE・A・TE',
    zh: 'TE・A・TE',
    ko: 'TE・A・TE',
    es: 'TE・A・TE',
    fr: 'TE・A・TE',
    de: 'TE・A・TE',
    hi: 'TE・A・TE',
    ar: 'TE・A・TE'
  },
  'meta.description': {
    ja: 'TE・A・TE（てあて）は、あなたの心に寄り添うAIメンタルヘルスパートナーです。日々の記録、チャット、呼吸法を通じて、心のセルフケアをサポートします。',
    en: 'TE・A・TE is your AI mental health partner that stands by you. It supports your mental self-care through daily logs, chats, and breathing exercises.',
    zh: 'TE・A・TE是您的AI心理健康伙伴，随时陪伴您。通过每日记录、聊天和呼吸练习，支持您的心理自我保健。',
    ko: 'TE・A・TE는 당신의 마음에寄り添움AI 정신 건강 파트너입니다. 매일의 기록, 채팅, 호흡법을 통해 마음의 셀프케어를 지원합니다.',
    es: 'TE・A・TE es tu compañero de salud mental con IA que está a tu lado. Apoya tu autocuidado mental a través de registros diarios, chats y ejercicios de respiración.',
    fr: 'TE・A・TE est votre partenaire de santé mentale IA qui vous accompagne. Il soutient votre auto-soin mental à travers des journaux quotidiens, des discussions et des exercices de respiration.',
    de: 'TE・A・TE ist Ihr KI-Partner für psychische Gesundheit, der Ihnen zur Seite steht. Es unterstützt Ihre psychische Selbstfürsorge durch tägliche Protokolle, Chats und Atemübungen.',
    hi: 'TE・A・TE आपका AI मानसिक स्वास्थ्य साथी है जो आपके साथ खड़ा है। यह दैनिक लॉग, चैट और साँस लेने के व्यायाम के माध्यम से आपके मानसिक स्व-देखभाल का समर्थन करता है।',
    ar: 'TE・A・TE هو شريكك في الصحة النفسية بالذكاء الاصطناعي الذي يقف بجانبك। يدعم الرعاية الذاتية النفسية من خلال السجلات اليومية والمحادثات وتمارين التنفس.'
  }
};

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<Language>(DEFAULT_LANGUAGE)
  const [isInitialized, setIsInitialized] = useState(false)
  const [translationCache, setTranslationCache] = useState<TranslationCache>({})

  // ブラウザの言語設定から最適な言語を検出する
  const detectLanguage = (): Language => {
    if (typeof window === 'undefined') return DEFAULT_LANGUAGE
    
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
    if (typeof window === 'undefined') return
    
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
    if (isInitialized && typeof window !== 'undefined') {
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
      if (typeof window !== 'undefined') {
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
      if (typeof window !== 'undefined') {
        const cacheKey = `translation_${language}_${text}`
        localStorage.setItem(cacheKey, translation)
      }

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

  const t = (key: string, replacements?: { [key: string]: string }): string => {
    let translation = translations[key]?.[language] || key;

    if (replacements) {
      Object.keys(replacements).forEach(placeholder => {
        translation = translation.replace(`{${placeholder}}`, replacements[placeholder]);
      });
    }

    return translation;
  };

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
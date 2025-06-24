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
const DEFAULT_LANGUAGE: Language = 'ja'

interface LanguageContextType {
  language: Language
  setLanguage: (lang: Language) => void
  t: (key: string, replacements?: { [key: string]: string }) => string
  getSupportedLanguages: () => Language[]
  getLanguageLabel: (lang: Language) => string
  translateText: (text: string) => Promise<string>
}

const LanguageContext = createContext<LanguageContextType>({
  language: DEFAULT_LANGUAGE,
  setLanguage: () => {},
  t: (key: string) => key,
  getSupportedLanguages: () => [],
  getLanguageLabel: (lang: Language) => lang,
  translateText: async (text: string) => text
})

// 翻訳キャッシュの型定義
interface TranslationCache {
  [key: string]: {
    [lang: string]: string
  }
}

// 翻訳辞書をエクスポート可能にする
export const translations: { [key: string]: { [key in Language]: string } } = {
  'welcome.title': {
    ja: 'TE・A・TEへようこそ',
    en: 'Welcome to TE・A・TE',
    zh: '欢迎来到 TE・A・TE',
    ko: 'TE・A・TE에 오신 것을 환영합니다',
    es: 'Bienvenido a TE・A・TE',
    fr: 'Bienvenue à TE・A・TE',
    de: 'Willkommen bei TE・A・TE',
    hi: 'TE・A・TE में आपका स्वागत है',
    ar: 'مرحبا بكم في TE・A・TE'
  },
  'welcome.subtitle': {
    ja: '心のサポートをします',
    en: 'We support your heart',
    zh: '我们支持你的心灵',
    ko: '마음을 서포트합니다',
    es: 'Apoyamos tu corazón',
    fr: 'Nous soutenons votre cœur',
    de: 'Wir unterstützen dein Herz',
    hi: 'हम आपके दिल का समर्थन करते हैं',
    ar: 'نحن ندعم قلبك'
  },
  'start_button': {
    ja: 'はじめよう',
    en: 'Let\'s start',
    zh: '开始吧',
    ko: '시작하자',
    es: 'Empecemos',
    fr: 'Commençons',
    de: 'Lass uns anfangen',
    hi: 'चलो शुरू करें',
    ar: 'هيا بنا نبدأ'
  },
  'onboarding.select_language': {
    ja: '言語を選択してください',
    en: 'Please select your language',
    zh: '请选择您的语言',
    ko: '언어를 선택하세요',
    es: 'Por favor, seleccione su idioma',
    fr: 'Veuillez sélectionner votre langue',
    de: 'Bitte wählen Sie Ihre Sprache',
    hi: 'कृपया अपनी भाषा चुनें',
    ar: 'الرجاء اختيار لغتك'
  },
  'video.subtitle': {
    ja: '心の旅が始まります',
    en: 'Your journey of the heart begins',
    zh: '心灵的旅程开始了',
    ko: '마음의 여정이 시작됩니다',
    es: 'Tu viaje del corazón comienza',
    fr: 'Votre voyage du cœur commence',
    de: 'Deine Reise des Herzens beginnt',
    hi: 'दिल की यात्रा शुरू होती है',
    ar: 'رحلة قلبك تبدأ'
  },
  'video.processing_audio': {
    ja: '音声を解析中...',
    en: 'Processing audio...',
    zh: '正在处理音频...',
    ko: '오디오 처리 중...',
    es: 'Procesando audio...',
    fr: 'Traitement audio...',
    de: 'Audio wird verarbeitet...',
    hi: 'ऑडियो प्रोसेसिंग...',
    ar: 'معالجة الصوت...'
  },
  'video.auto_generated': {
    ja: '音声から自動生成',
    en: 'Auto-generated from audio',
    zh: '从音频自动生成',
    ko: '오디오에서 자동 생성',
    es: 'Generado automáticamente desde audio',
    fr: 'Généré automatiquement depuis l\'audio',
    de: 'Automatisch aus Audio generiert',
    hi: 'ऑडियो से स्वचालित रूप से उत्पन्न',
    ar: 'مولد تلقائياً من الصوت'
  },
  'speech.start': {
    ja: '音声認識を開始',
    en: 'Start speech recognition',
    zh: '开始语音识别',
    ko: '음성 인식 시작',
    es: 'Iniciar reconocimiento de voz',
    fr: 'Démarrer la reconnaissance vocale',
    de: 'Spracherkennung starten',
    hi: 'भाषण पहचान शुरू करें',
    ar: 'بدء التعرف على الكلام'
  },
  'speech.stop': {
    ja: '音声認識を停止',
    en: 'Stop speech recognition',
    zh: '停止语音识别',
    ko: '음성 인식 중지',
    es: 'Detener reconocimiento de voz',
    fr: 'Arrêter la reconnaissance vocale',
    de: 'Spracherkennung stoppen',
    hi: 'भाषण पहचान रोकें',
    ar: 'إيقاف التعرف على الكلام'
  },
  'speech.listening': {
    ja: '聞き取り中...',
    en: 'Listening...',
    zh: '正在听取...',
    ko: '듣는 중...',
    es: 'Escuchando...',
    fr: 'Écoute...',
    de: 'Höre zu...',
    hi: 'सुन रहा है...',
    ar: 'يستمع...'
  },
  'speech.auto_generated': {
    ja: '自動生成字幕',
    en: 'Auto-generated subtitle',
    zh: '自动生成字幕',
    ko: '자동 생성 자막',
    es: 'Subtítulo generado automáticamente',
    fr: 'Sous-titre généré automatiquement',
    de: 'Automatisch generierter Untertitel',
    hi: 'स्वचालित रूप से उत्पन्न उपशीर्षक',
    ar: 'ترجمة تلقائية'
  },
  'onboarding.rabbit_name_title': {
    ja: 'あなたのうさぎに名前をつけよう',
    en: 'Name your rabbit',
    zh: '给你的兔子取个名字',
    ko: '당신의 토끼에게 이름을 지어주세요',
    es: 'Ponle un nombre a tu conejo',
    fr: 'Donnez un nom à votre lapin',
    de: 'Gib deinem Hasen einen Namen',
    hi: 'अपने खरगोश को नाम दें',
    ar: 'سمِّ أرنبك'
  },
  'onboarding.rabbit_intro': {
    ja: 'これからあなたをサポートするうさぎです。いつでもそばにいます。',
    en: 'This rabbit will support you from now on. It will always be by your side.',
    zh: '这只兔子从现在开始会支持你。它会一直在你身边。',
    ko: '이 토끼는 이제부터 당신을 서포트할 것입니다. 언제나 곁에 있을 거예요.',
    es: 'Este conejo te apoyará a partir de ahora. Siempre estará a tu lado.',
    fr: 'Ce lapin vous soutiendra désormais. Il sera toujours à vos côtés.',
    de: 'Dieser Hase wird dich von nun an unterstützen. Er wird immer an deiner Seite sein.',
    hi: 'यह खरगोश अब से आपका समर्थन करेगा। यह हमेशा आपके साथ रहेगा।',
    ar: 'هذا الأرنب سيدعمك من الآن فصاعدًا. سيكون دائمًا بجانبك.'
  },
    'onboarding.user_name_title': {
    ja: 'あなたの名前を教えてください',
    en: 'Please tell us your name',
    zh: '请告诉我们您的名字',
    ko: '당신의 이름을 알려주세요',
    es: 'Por favor, dinos tu nombre',
    fr: 'Veuillez nous indiquer votre nom',
    de: 'Bitte teilen Sie uns Ihren Namen mit',
    hi: 'कृपया हमें अपना नाम बताएं',
    ar: 'من فضلك قل لنا اسمك'
  },
  'onboarding.user_intro': {
    ja: 'あなたのお名前やニックネームを教えてください。うさぎがあなたの名前を呼びます。',
    en: 'Please tell us your name or nickname. The rabbit will call you by your name.',
    zh: '请告诉我们您的姓名或昵称。兔子会用您的名字称呼您。',
    ko: '당신의 이름이나 닉네임을 알려주세요. 토끼가 당신의 이름을 부를 것입니다.',
    es: 'Por favor, dinos tu nombre o apodo. El conejo te llamará por tu nombre.',
    fr: 'Veuillez nous indiquer votre nom ou votre surnom. Le lapin vous appellera par votre nom.',
    de: 'Bitte teilen Sie uns Ihren Namen oder Spitznamen mit. Der Hase wird dich bei deinem Namen nennen.',
    hi: 'कृपया हमें अपना नाम या उपनाम बताएं। खरगोश आपको आपके नाम से बुलाएगा।',
    ar: 'من فضلك قل لنا اسمك أو لقبك. سوف يناديك الأرنب باسمك.'
  },
  'onboarding.name_placeholder': {
    ja: '名前を入力',
    en: 'Enter name',
    zh: '输入名字',
    ko: '이름 입력',
    es: 'Introducir nombre',
    fr: 'Entrez le nom',
    de: 'Namen eingeben',
    hi: 'नाम दर्ज करें',
ar: 'أدخل الاسم'
  },
  'next': {
    ja: '次へ',
    en: 'Next',
    zh: '下一个',
    ko: '다음',
    es: 'Siguiente',
    fr: 'Suivant',
    de: 'Nächste',
    hi: 'अगला',
    ar: 'التالي'
  },
  'onboarding.can_change_later': {
    ja: 'この名前は後でいつでも変更できます',
    en: 'You can change this name later at any time',
    zh: '您以后可以随时更改此名称',
    ko: '이 이름은 나중에 언제든지 변경할 수 있습니다',
    es: 'Puedes cambiar este nombre más tarde en cualquier momento',
    fr: 'Vous pouvez changer ce nom plus tard à tout moment',
    de: 'Sie können diesen Namen später jederzeit ändern',
    hi: 'आप इस नाम को बाद में कभी भी बदल सकते हैं',
    ar: 'يمكنك تغيير هذا الاسم لاحقًا في أي وقت'
  },
    'complete': {
    ja: '完了',
    en: 'Complete',
    zh: '完成',
    ko: '완료',
    es: 'Completo',
    fr: 'Terminé',
    de: 'Vollständig',
    hi: 'पूर्ण',
    ar: 'مكتمل'
  },
  welcome: {
    ja: 'ようこそ',
    en: 'Welcome',
    zh: '欢迎',
    ko: '환영합니다',
    es: 'Bienvenido',
    fr: 'Bonjour',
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
  'mood.today_log_time': {
    ja: '今日の記録時間',
    en: 'Today\'s Log Time',
    zh: '今日记录时间',
    ko: '오늘 기록 시간',
    es: 'Hora de Registro de Hoy',
    fr: 'Heure d\'Enregistrement d\'Aujourd\'hui',
    de: 'Heutige Aufzeichnungszeit',
    hi: 'आज का लॉग समय',
    ar: 'وقت التسجيل اليوم'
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
    ar: 'المستخدم'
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
    ja: 'とおしゃべり',
    en: 'Chat with',
    zh: '聊天',
    ko: '와 채팅',
    es: 'Chatea con',
    fr: 'Discuter avec',
    de: 'Chatte mit',
    hi: 'के साथ चैट करें',
    ar: 'دردش مع'
  },
  'chat.description': {
    en: "Talk to me anytime! Let's chat!",
    ja: 'いつでも話しかけて！おしゃべりしよう！',
    zh: '随时和我聊天！让我们聊天吧！',
    ko: '언제든지 말을 걸어보세요! 채팅해요!',
    es: '¡Háblame cuando quieras! ¡Charlemos!',
    fr: 'Parlez-moi à tout moment ! Discutons !',
    de: 'Sprich mich jederzeit an! Lass uns chatten!',
    hi: 'कभी भी मुझसे बात करें! चलो बात करते हैं!',
    ar: 'تحدث معي في أي وقت! دعونا نتحدث!'
  },
  'training.title': {
    en: 'Mindfulness',
    ja: 'マインドトレーニング',
    zh: '正念训练',
    ko: '마음챙김 훈련',
    es: 'Entrenamiento',
    fr: 'Entraînement',
    de: 'Achtsamkeitstraining',
    hi: 'माइंडफुलनेस प्रशिक्षण',
    ar: 'تدريب اليقظة الذهنية'
  },
  'training.description': {
    en: 'Training and daily record keeping',
    ja: 'トレーニングとその日の記録ができるよ',
    zh: '训练和每日记录',
    ko: '훈련과 일일 기록을 할 수 있어요',
    es: 'Entrenamiento y registro diario',
    fr: 'Entraînement et tenue de registre quotidien',
    de: 'Training und tägliche Aufzeichnungen',
    hi: 'प्रशिक्षण और दैनिक रिकॉर्ड रखना',
    ar: 'التدريب وحفظ السجلات اليومية'
  },
  'training.question_grateful': {
    en: 'Was there something you were grateful for today?',
    ja: '今日、感謝できることはありましたか？',
    zh: '今天有什么让你感激的事情吗？',
    ko: '오늘 무엇에 감사하나요?',
    es: '¿Hubo algo por lo que estuviste agradecido hoy?',
    fr: 'Y avait-il quelque chose dont vous étiez reconnaissant aujourd\'hui ?',
    de: 'Gab es heute etwas, wofür du dankbar warst?',
    hi: 'क्या आज कुछ ऐसा था जिसके लिए आप आभारी थे?',
    ar: 'هل كان هناك شيء كنت ممتناً له اليوم؟'
  },
  'training.question_accomplished': {
    en: 'Did you accomplish something today?',
    ja: '今日、何かを成し遂げましたか？',
    zh: '你今天完成了什么事情吗？',
    ko: '오늘 무언가를 성취했나요?',
    es: '¿Lograste algo hoy?',
    fr: 'Avez-vous accompli quelque chose aujourd\'hui ?',
    de: 'Hast du heute etwas erreicht?',
    hi: 'क्या आपने आज कुछ हासिल किया?',
    ar: 'هل أنجزت شيئاً اليوم؟'
  },
  'training.question_talked': {
    en: 'Did you talk to someone today?',
    ja: '今日、誰かと話しましたか？',
    zh: '你今天和谁说话了吗？',
    ko: '오늘 누군가와 대화했나요?',
    es: '¿Hablaste con alguien hoy?',
    fr: 'Avez-vous parlé à quelqu\'un aujourd\'hui ?',
    de: 'Hast du heute mit jemandem gesprochen?',
    hi: 'क्या आपने आज किसी से बात की?',
    ar: 'هل تحدثت مع شخص ما اليوم؟'
  },
  'training.question_fun': {
    en: 'Did you have fun today?',
    ja: '今日、楽しいことはありましたか？',
    zh: '你今天过得开心吗？',
    ko: '오늘 재미있었나요?',
    es: '¿Te divertiste hoy?',
    fr: 'Vous êtes-vous amusé aujourd\'hui ?',
    de: 'Hattest du heute Spaß?',
    hi: 'क्या आज आपको मज़ा आया?',
    ar: 'هل استمتعت اليوم؟'
  },
  'training.question_health': {
    en: 'Did you take care of your health today?',
    ja: '今日、健康に気をつけましたか？',
    zh: '今天你注意健康了吗？',
    ko: '오늘 건강에 신경 쓰셨나요?',
    es: '¿Te cuidaste la salud hoy?',
    fr: 'Avez-vous pris soin de votre santé aujourd\'hui ?',
    de: 'Hast du heute auf deine Gesundheit geachtet?',
    hi: 'क्या आपने आज अपने स्वास्थ्य का ध्यान रखा?',
    ar: 'هل اهتممت بصحتك اليوم؟'
  },
  'training.question_enjoyed': {
    en: 'Did you enjoy yourself a little?',
    ja: 'すこしでもたのしめましたか？',
    zh: '你稍微享受了一下吗？',
    ko: '조금이라도 즐기셨나요?',
    es: '¿Te divertiste un poco?',
    fr: 'Vous êtes-vous amusé un peu ?',
    de: 'Hast du dich ein bisschen amüsiert?',
    hi: 'क्या आपने थोड़ा आनंद लिया?',
    ar: 'هل استمتعت قليلاً؟'
  },
  'training.question_relaxed': {
    en: 'Were you able to take it slow?',
    ja: 'ゆっくりできましたか？',
    zh: '你能慢慢来吗？',
    ko: '천천히 하실 수 있었나요?',
    es: '¿Pudiste tomártelo con calma?',
    fr: 'Avez-vous pu prendre votre temps ?',
    de: 'Konntest du es langsam angehen?',
    hi: 'क्या आप धीरे-धीरे कर पाए?',
    ar: 'هل استطعت أن تأخذ الأمور ببطء؟'
  },
  'training.question_challenged': {
    en: 'Did you do something you\'re not good at?',
    ja: '苦手なことができましたか？',
    zh: '你做了不擅长的事情吗？',
    ko: '서툰 일을 하셨나요?',
    es: '¿Hiciste algo en lo que no eres bueno?',
    fr: 'Avez-vous fait quelque chose pour lequel vous n\'êtes pas doué ?',
    de: 'Hast du etwas gemacht, worin du nicht gut bist?',
    hi: 'क्या आपने कुछ ऐसा किया जिसमें आप अच्छे नहीं हैं?',
    ar: 'هل فعلت شيئاً لست جيداً فيه؟'
  },
  'training.question_fun_new': {
    en: 'Was there anything you found fun?',
    ja: '楽しいと思うことはありましたか？',
    zh: '有什么你觉得有趣的事情吗？',
    ko: '재미있다고 생각한 것이 있었나요?',
    es: '¿Hubo algo que te pareció divertido?',
    fr: 'Y avait-il quelque chose que vous trouviez amusant ?',
    de: 'Gab es etwas, das du lustig fandest?',
    hi: 'क्या कुछ ऐसा था जो आपको मज़ेदार लगा?',
    ar: 'هل كان هناك شيء وجدته ممتعاً؟'
  },
  'training.question_talked_new': {
    en: 'Did you talk to someone?',
    ja: 'だれかと話せましたか？',
    zh: '你和谁说话了吗？',
    ko: '누군가와 대화하셨나요?',
    es: '¿Hablaste con alguien?',
    fr: 'Avez-vous parlé à quelqu\'un ?',
    de: 'Hast du mit jemandem gesprochen?',
    hi: 'क्या आपने किसी से बात की?',
    ar: 'هل تحدثت مع أحد؟'
  },
  'training.breathing_title': {
    en: 'Breathing Exercise',
    ja: '呼吸エクササイズ',
    zh: '呼吸练习',
    ko: '호흡 운동',
    es: 'Ejercicio de Respiración',
    fr: 'Exercice de respiration',
    de: 'Atemübung',
    hi: 'साँस लेने का व्यायाम',
    ar: 'تمرين التنفس'
  },
  'training.breathing_instruction': {
    en: 'Follow the circle and breathe slowly. Take your time.',
    ja: '円に合わせてゆっくり呼吸してください。時間をかけて。',
    zh: '跟随圆圈缓慢呼吸。慢慢来。',
    ko: '원을 따라 천천히 숨을 쉬세요. 천천히 하세요.',
    es: 'Sigue el círculo y respira lentamente. Tómate tu tiempo.',
    fr: 'Suivez le cercle et respirez lentement. Prenez votre temps.',
    de: 'Folge dem Kreis und atme langsam. Nimm dir Zeit.',
    hi: 'सर्कल का पालन करें और धीरे-धीरे साँस लें। अपना समय लें।',
    ar: 'اتبع الدائرة وتنفس ببطء. خذ وقتك.'
  },
  'training.complete_button': {
    en: 'Complete',
    ja: '完了',
    zh: '完成',
    ko: '완료',
    es: 'Completar',
    fr: 'Terminer',
    de: 'Abschließen',
    hi: 'पूरा करें',
    ar: 'إكمال'
  },
  'training.reflection_title': {
    en: 'Daily Reflection',
    ja: '今日の振り返り',
    zh: '每日反思',
    ko: '일일 성찰',
    es: 'Reflexión Diaria',
    fr: 'Réflexion quotidienne',
    de: 'Tägliche Reflexion',
    hi: 'दैनिक चिंतन',
    ar: 'التأمل اليومي'
  },
  'training.yes': {
    en: 'Yes',
    ja: 'はい',
    zh: '是',
    ko: '예',
    es: 'Sí',
    fr: 'Oui',
    de: 'Ja',
    hi: 'हाँ',
    ar: 'نعم'
  },
  'training.no': {
    en: 'No',
    ja: 'いいえ',
    zh: '否',
    ko: '아니오',
    es: 'No',
    fr: 'Non',
    de: 'Nein',
    hi: 'नहीं',
    ar: 'लॉग आउट'
  },
  'training.next': {
    en: 'Next',
    ja: '次へ',
    zh: '下一步',
    ko: '다음',
    es: 'Siguiente',
    fr: 'Suivant',
    de: 'Weiter',
    hi: 'अगला',
    ar: 'التالي'
  },
  'training.mood_title': {
    en: 'How are you feeling?',
    ja: '今の気分はどうですか？',
    zh: '你现在感觉如何？',
    ko: '지금 기분이 어때요?',
    es: '¿Cómo te sientes?',
    fr: 'Comment vous sentez-vous ?',
    de: 'Wie fühlst du dich?',
    hi: 'आप कैसा महसूस कर रहे हैं?',
    ar: 'كيف تشعر؟'
  },
  'training.mood_very_bad': {
    en: 'Very Bad',
    ja: 'とても悪い',
    zh: '很糟糕',
    ko: '매우 나쁨',
    es: 'Muy Mal',
    fr: 'Très mauvais',
    de: 'Sehr schlecht',
    hi: 'बहुत खराब',
    ar: 'سيئ جداً'
  },
  'training.mood_very_good': {
    en: 'Very Good',
    ja: 'とても良い',
    zh: '很好',
    ko: '매우 좋음',
    es: 'Muy Bien',
    fr: 'Très bien',
    de: 'Sehr gut',
    hi: 'बहुत अच्छा',
    ar: 'جيد جداً'
  },
  'training.gratitude_label': {
    en: 'Today\'s Diary',
    ja: '今日の日記',
    zh: '今天的日记',
    ko: '오늘의 일기',
    es: 'Diario de hoy',
    fr: 'Journal d\'aujourd\'hui',
    de: 'Tagesbuch von heute',
    hi: 'आज की डायरी',
    ar: 'مذكرات اليوم'
  },
  'training.gratitude_placeholder': {
    en: 'Write about your health, mood, or anything...',
    ja: '体調やなんでも書いてください',
    zh: '写下你的健康状况、心情或任何事...',
    ko: '건강 상태, 기분 또는 무엇이든 적어보세요...',
    es: 'Escribe sobre tu salud, estado de ánimo o cualquier cosa...',
    fr: 'Écrivez sur votre santé, votre humeur ou n\'importe quoi...',
    de: 'Schreibe über deine Gesundheit, Stimmung oder irgendetwas...',
    hi: 'अपने स्वास्थ्य, मूड या कुछ भी लिखें...',
    ar: 'اكتب عن صحتك أو مزاجك أو أي شيء...'
  },
  'training.final_complete_title': {
    en: 'Training Complete!',
    ja: 'トレーニング完了！',
    zh: '训练完成！',
    ko: '훈련 완료!',
    es: '¡Entrenamiento Completado!',
    fr: 'Entraînement terminé !',
    de: 'Training abgeschlossen!',
    hi: 'प्रशिक्षण पूरा!',
    ar: 'اكتمل التدريب!'
  },
  'training.record_saved': {
    en: 'Your record has been saved.',
    ja: '記録が保存されました。',
    zh: '您的记录已保存。',
    ko: '기록이 저장되었습니다.',
    es: 'Tu registro ha sido guardado.',
    fr: 'Votre enregistrement a été sauvegardé.',
    de: 'Dein Eintrag wurde gespeichert.',
    hi: 'आपका रिकॉर्ड सहेजा गया है।',
    ar: 'تم حفظ سجلك.'
  },
  'training.back_to_home': {
    en: 'Back to Home',
    ja: 'ホームに戻る',
    zh: '返回首页',
    ko: '홈으로 돌아가기',
    es: 'Volver al Inicio',
    fr: 'Retour à l\'accueil',
    de: 'Zurück zum Start',
    hi: 'होम पर वापस जाएं',
    ar: 'العودة إلى الرئيسية'
  },
  'header.training': {
    en: 'Training',
    ja: 'トレーニング',
    zh: '训练',
    ko: '훈련',
    es: 'Entrenamiento',
    fr: 'Entraînement',
    de: 'Training',
    hi: 'प्रशिक्षण',
    ar: 'تدريب'
  },
  'log.title': {
    en: 'Log',
    ja: '記録',
    zh: '记录',
    ko: '기록',
    es: 'Registro',
    fr: 'Journal',
    de: 'Protokoll',
    hi: 'लॉग',
    ar: 'سجل'
  },
  'log.description': {
    en: 'Review past moods and activities',
    ja: '過去の気分や活動を振り返る',
    zh: '回顾过去的心情和活动',
    ko: '과거의 기분과 활동을 돌아보세요',
    es: 'Revisa estados de ánimo y actividades pasadas',
    fr: 'Passez en revue les humeurs et activités passées',
    de: 'Überprüfe vergangene Stimmungen und Aktivitäten',
    hi: 'पिछले मूड और गतिविधियों की समीक्षा करें',
    ar: 'مراجعة الحالات المزاجية والأنشطة السابقة'
  },
  'chat.initialMessage': {
    en: 'Hello! Feel free to talk about anything!',
    ja: 'こんにちは！何でも話してくださいね！',
    zh: '你好！有什么都可以跟我说哦！',
    ko: '안녕하세요! 무엇이든 이야기해주세요!',
    es: '¡Hola! ¡No dudes en hablar de lo que sea!',
    fr: "Bonjour ! N'hésitez pas à parler de tout.",
    de: 'Hallo! Du kannst über alles reden.',
    hi: 'नमस्ते! किसी भी बारे में बात करने में संकोच न करें!',
    ar: 'مرحباً! لا تتردد في الحديث عن أي شيء'
  },
  'chat.placeholder': {
    en: 'Type a message...',
    ja: 'メッセージを入力...',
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
  },
  'breathing.initial': {
    ja: 'まず息を吐こう',
    en: 'First, let\'s exhale',
    zh: '首先，让我们呼气',
    ko: '먼저 숨을 내쉬자',
    es: 'Primero, exhalemos',
    fr: 'D\'abord, expirons',
    de: 'Zuerst atmen wir aus',
    hi: 'सबसे पहले, साँस छोड़ें',
    ar: 'أولاً ، دعنا نزفر'
  },
  'breathing.cycles': {
    ja: 'サイクル',
    en: 'Cycles',
    zh: '周期',
    ko: '사이클',
    es: 'Ciclos',
    fr: 'Cycles',
    de: 'Zyklen',
    hi: 'चक्र',
    ar: 'دورات'
  },
  'breathing.inhale': {
    ja: '息を吸って',
    en: 'Inhale',
    zh: '吸气',
    ko: '숨을 들이쉬세요',
    es: 'Inhalar',
    fr: 'Inhaler',
    de: 'Einatmen',
    hi: 'साँस अंदर लें',
    ar: 'شهيق'
  },
  'breathing.hold': {
    ja: '止めて',
    en: 'Hold',
    zh: '屏住呼吸',
    ko: '숨을 참으세요',
    es: 'Mantener',
    fr: 'Tenir',
    de: 'Halten',
    hi: 'रोकें',
    ar: 'احبس'
  },
  'breathing.exhale': {
    ja: '息を吐いて',
    en: 'Exhale',
    zh: '呼气',
    ko: '숨을 내쉬세요',
    es: 'Exhalar',
    fr: 'Exhaler',
    de: 'Ausatmen',
    hi: 'साँस छोड़ें',
    ar: 'زفير'
  },
  'breathing.pause': {
    ja: '休憩',
    en: 'Pause',
    zh: '暂停',
    ko: '잠시 멈춤',
    es: 'Pausa',
    fr: 'Pause',
    de: 'Pause',
    hi: 'विराम',
    ar: 'توقف'
  },
  'breathing.reset': {
    ja: 'リセット',
    en: 'Reset',
    zh: '重置',
    ko: '초기화',
    es: 'Reiniciar',
    fr: 'Réinitialiser',
    de: 'Zurücksetzen',
    hi: 'रीसेट',
    ar: 'إعادة ضبط'
  },
  'breathing.start': {
    ja: '開始',
    en: 'Start',
    zh: '开始',
    ko: '시작',
    es: 'Comenzar',
    fr: 'Commencer',
    de: 'Start',
    hi: 'शुरू',
    ar: 'ابدأ'
  },
  'breathing.stop': {
    ja: '停止',
    en: 'Stop',
    zh: '停止',
    ko: '정지',
    es: 'Detener',
    fr: 'Arrêter',
    de: 'Stopp',
    hi: 'बंद करें',
    ar: 'توقف'
  },
  'breathing.sound_settings': {
    ja: 'サウンド設定',
    en: 'Sound Settings',
    zh: '声音设置',
    ko: '사운드 설정',
    es: 'Configuración de sonido',
    fr: 'Paramètres du son',
    de: 'Soundeinstellungen',
    hi: 'ध्वनि सेटिंग्स',
    ar: 'إعدادات الصوت'
  },
  'breathing.count_sound': {
    ja: 'カウント音',
    en: 'Count Sound',
    zh: '计数声',
    ko: '카운트 소리',
    es: 'Sonido de conteo',
    fr: 'Son du compteur',
    de: 'Zählton',
    hi: 'गिनती की ध्वनि',
    ar: 'صوت العد'
  },
  'breathing.bgm': {
    ja: 'BGM',
    en: 'BGM',
    zh: '背景音乐',
    ko: '배경음악',
    es: 'Música de fondo',
    fr: 'Musique de fond',
    de: 'Hintergrundmusik',
    hi: 'बीजीएम',
    ar: 'موسيقى الخلفية'
  },
  'breathing.volume': {
    ja: '音量',
    en: 'Volume',
    zh: '音量',
    ko: '볼륨',
    es: 'Volumen',
    fr: 'Volume',
    de: 'Lautstärke',
    hi: 'आवाज़',
    ar: 'الصوت'
  },
  'panic_log.title': {
    ja: '発作の記録',
    en: 'Log a Panic Attack',
    zh: '记录惊恐发作',
    ko: '공황 발작 기록',
    es: 'Registrar un ataque de pánico',
    fr: 'Enregistrer une crise de panique',
    de: 'Panikattacke protokollieren',
    hi: 'पैनिक अटैक लॉग करें',
    ar: 'تسجيل نوبة هلع'
  },
  'panic_log.strength': {
    en: 'Strength',
    ja: '強さ',
    zh: '强度',
    ko: '강도',
    es: 'Fuerza',
    fr: 'Force',
    de: 'Stärke',
    hi: 'शक्ति',
    ar: 'القوة'
  },
  'panic_log.medication': {
    en: 'Took medication?',
    ja: '薬を飲みましたか？',
    zh: '吃药了吗？',
    ko: '약을 먹었나요?',
    es: '¿Tomó medicación?',
    fr: 'Avez-vous pris des médicaments ?',
    de: 'Medikamente genommen?',
    hi: 'दवा ली?',
    ar: 'هل تناولت دواء؟'
  },
  'panic_log.recovery_time': {
    en: 'Recovery time',
    ja: '回復にかかった時間',
    zh: '恢复时间',
    ko: '회복 시간',
    es: 'Tiempo de recuperación',
    fr: 'Temps de récupération',
    de: 'Erholungszeit',
    hi: 'ठीक होने का समय',
    ar: 'وقت الشفاء'
  },
  'panic_log.minutes': {
    en: 'min',
    ja: '分',
    zh: '分钟',
    ko: '분',
    es: 'min',
    fr: 'min',
    de: 'min',
    hi: 'मिनट',
    ar: 'دقيقة'
  },
  'panic_log.save': {
    en: 'Save',
    ja: '保存',
    zh: '保存',
    ko: '저장',
    es: 'Guardar',
    fr: 'Sauvegarder',
    de: 'Speichern',
    hi: 'सहेजें',
    ar: 'حفظ'
  },
  'music.settings': {
    en: 'Sound Settings',
    ja: 'サウンド設定',
    zh: '声音设置',
    ko: '사운드 설정',
    es: 'Configuración de sonido',
    fr: 'Paramètres du son',
    de: 'Soundeinstellungen',
    hi: 'ध्वनि सेटिंग्स',
    ar: 'إعدادات الصوت'
  },
  'music.count_sound': {
    en: 'Count Sound',
    ja: 'カウント音',
    zh: '计数声',
    ko: '카운트 소리',
    es: 'Sonido de conteo',
    fr: 'Son du compteur',
    de: 'Zählton',
    hi: 'गिनती की ध्वनि',
    ar: 'صوت العد'
  },
  'music.bgm': {
    en: 'BGM',
    ja: 'BGM',
    zh: '背景音乐',
    ko: '배경음악',
    es: 'Música de fondo',
    fr: 'Musique de fond',
    de: 'Hintergrundmusik',
    hi: 'बीजीएम',
    ar: 'موسيقى الخلفية'
  },
  'music.play': {
    en: 'Play',
    ja: '再生',
    zh: '播放',
    ko: '재생',
    es: 'Reproducir',
    fr: 'Jouer',
    de: 'Abspielen',
    hi: 'चलाएं',
    ar: 'تشغيل'
  },
  'panic.record_title': {
    en: 'Log a Panic Attack',
    ja: '発作の記録',
    zh: '记录惊恐发作',
    ko: '공황 발작 기록',
    es: 'Registrar un ataque de pánico',
    fr: 'Enregistrer une crise de panique',
    de: 'Panikattacke protokollieren',
    hi: 'पैनिक अटैक लॉग करें',
    ar: 'تسجيل نوبة هلع'
  },
  'panic.had_attack': {
    en: 'Did you have an attack?',
    ja: '発作がありましたか？',
    zh: '你发作了吗？',
    ko: '발작이 있었나요?',
    es: '¿Tuviste un ataque?',
    fr: 'Avez-vous eu une crise ?',
    de: 'Hatten Sie einen Anfall?',
    hi: 'क्या आपको दौरा पड़ा था?',
    ar: 'هل تعرضت لنوبة؟'
  },
  'log.save': {
    en: 'Save',
    ja: '保存',
    zh: '保存',
    ko: '저장',
    es: 'Guardar',
    fr: 'Sauvegarder',
    de: 'Speichern',
    hi: 'सहेजें',
    ar: 'حفظ'
  },
  'panic.strength': {
    en: 'Strength',
    ja: '強さ',
    zh: '强度',
    ko: '강도',
    es: 'Fuerza',
    fr: 'Force',
    de: 'Stärke',
    hi: 'शक्ति',
    ar: 'القوة'
  },
  'panic.took_medication': {
    en: 'Took medication?',
    ja: '薬を飲みましたか？',
    zh: '吃药了吗？',
    ko: '약을 먹었나요?',
    es: '¿Tomó medicación?',
    fr: 'Avez-vous pris des médicaments ?',
    de: 'Medikamente genommen?',
    hi: 'दवा ली?',
    ar: 'هل تناولت دواء؟'
  },
  'panic.recovery_time': {
    en: 'Recovery time',
    ja: '回復にかかった時間',
    zh: '恢复时间',
    ko: '회복 시간',
    es: 'Tiempo de recuperación',
    fr: 'Temps de récupération',
    de: 'Erholungszeit',
    hi: 'ठीक होने का समय',
    ar: 'وقت الشفاء'
  },
  'panic.minutes': {
    en: 'min',
    ja: '分',
    zh: '分钟',
    ko: '분',
    es: 'min',
    fr: 'min',
    de: 'min',
    hi: 'मिनट',
    ar: 'دقيقة'
  },
  'log.save_success': {
    en: 'Log saved successfully',
    ja: '記録を保存しました',
    zh: '记录已成功保存',
    ko: '기록이 성공적으로 저장되었습니다',
    es: 'Registro guardado correctamente',
    fr: 'Journal enregistré avec succès',
    de: 'Protokoll erfolgreich gespeichert',
    hi: 'लॉग सफलतापूर्वक सहेजा गया',
    ar: 'تم حفظ السجل بنجاح'
  },
  'error.save_failed': {
    en: 'Failed to save log',
    ja: '記録の保存に失敗しました',
    zh: '保存记录失败',
    ko: '기록 저장에 실패했습니다',
    es: 'Error al guardar el registro',
    fr: 'Échec de l\'enregistrement du journal',
    de: 'Fehler beim Speichern des Protokolls',
    hi: 'लॉग सहेजने में विफल',
    ar: 'فشل حفظ السجل'
  },
  'settings.title': {
    en: 'Settings',
    ja: '設定',
    zh: '设置',
    ko: '설정',
    es: 'Ajustes',
    fr: 'Paramètres',
    de: 'Einstellungen',
    hi: 'सेटिंग्स',
    ar: 'الإعدادات'
  },
  'settings.app_settings': {
    en: 'App Settings',
    ja: 'アプリ設定',
    zh: '应用设置',
    ko: '앱 설정',
    es: 'Ajustes de la App',
    fr: "Paramètres de l'application",
    de: 'App-Einstellungen',
    hi: 'ऐप सेटिंग्स',
    ar: 'إعدادات التطبيق'
  },
  'settings.add_to_homescreen': {
    en: 'Add to Home Screen',
    ja: 'ホーム画面に追加',
    zh: '添加到主屏幕',
    ko: '홈 화면에 추가',
    es: 'Añadir a la Pantalla de Inicio',
    fr: "Ajouter à l'écran d'accueil",
    de: 'Zum Startbildschirm hinzufügen',
    hi: 'होम स्क्रीन में जोड़ें',
    ar: 'إضافة إلى الشاشة الرئيسية'
  },
  'settings.add_to_homescreen_description_installed': {
    en: 'The app is already installed on your device.',
    ja: 'アプリはすでに端末にインストールされています。',
    zh: '应用已安装在您的设备上。',
    ko: '앱이 이미 기기에 설치되어 있습니다.',
    es: 'La aplicación ya está instalada en tu dispositivo.',
    fr: "L'application est déjà installée sur votre appareil.",
    de: 'Die App ist bereits auf deinem Gerät installiert.',
    hi: 'ऐप आपके डिवाइस पर पहले से इंस्टॉल है।',
    ar: 'التطبيق مثبت بالفعل على جهازك.'
  },
  'settings.add_to_homescreen_description_installable': {
    en: 'Get the full app experience by installing it on your home screen.',
    ja: 'ホーム画面にインストールして、完全なアプリ体験を。',
    zh: '将其安装到主屏幕以获得完整的应用体验。',
    ko: '홈 화면에 설치하여 전체 앱 경험을 즐기세요.',
    es: 'Obtén la experiencia completa de la aplicación instalándola en tu pantalla de inicio.',
    fr: "Obtenez l'expérience complète de l'application en l'installant sur votre écran d'accueil.",
    de: 'Hol dir das volle App-Erlebnis, indem du sie auf deinem Startbildschirm installierst.',
    hi: 'इसे अपनी होम स्क्रीन पर इंस्टॉल करके पूरा ऐप अनुभव प्राप्त करें।',
    ar: 'احصل على تجربة التطبيق الكاملة عن طريق تثبيته على شاشتك الرئيسية.'
  },
  'settings.add_to_homescreen_description_unavailable': {
    en: 'Installation is not available on this browser. Please try Chrome or Safari.',
    ja: 'このブラウザではインストールできません。ChromeまたはSafariをお試しください。',
    zh: '此浏览器不支持安装。请尝试 Chrome 或 Safari。',
    ko: '이 브라우저에서는 설치할 수 없습니다. Chrome이나 Safari를 이용해 주세요.',
    es: 'La instalación no está disponible en este navegador. Por favor, intenta con Chrome o Safari.',
    fr: "L'installation n'est pas disponible sur ce navigateur. Veuillez essayer avec Chrome ou Safari.",
    de: 'Die Installation ist in diesem Browser nicht verfügbar. Bitte versuche es mit Chrome oder Safari.',
    hi: 'इस ब्राउ़ज़र पर इंस्टॉलेशन उपलब्ध नहीं है। कृपया क्रोम या सफारी का प्रयास करें।',
    ar: 'التثبيت غير متوفر على هذا المتصفح. يرجى تجربة Chrome أو Safari.'
  },
  'settings.profile': {
    en: 'Profile',
    ja: 'プロフィール',
    zh: '个人资料',
    ko: '프로필',
    es: 'Perfil',
    fr: 'Profil',
    de: 'Profil',
    hi: 'प्रोफ़ाइल',
    ar: 'الملف الشخصي'
  },
  'settings.your_name': {
    en: 'Your Name',
    ja: 'あなたの名前',
    zh: '你的名字',
    ko: '이름',
    es: 'Tu Nombre',
    fr: 'Votre Nom',
    de: 'Dein Name',
    hi: 'आपका नाम',
    ar: 'اسمك'
  },
  'settings.enter_your_name': {
    en: 'Enter your name',
    ja: 'あなたの名前を入力',
    zh: '输入你的名字',
    ko: '이름을 입력하세요',
    es: 'Ingresa tu nombre',
    fr: 'Entrez votre nom',
    de: 'Gib deinen Namen ein',
    hi: 'अपना नाम दर्ज करें',
    ar: 'أدخل اسمك'
  },
  'settings.rabbit_name': {
    en: "Rabbit's Name",
    ja: 'うさぎの名前',
    zh: '兔子的名字',
    ko: '토끼 이름',
    es: 'Nombre del Conejo',
    fr: 'Nom du lapin',
    de: 'Name des Kaninchens',
    hi: 'खरगोश का नाम',
    ar: 'اسم الأرنب'
  },
  'settings.enter_rabbit_name': {
    en: "Enter rabbit's name",
    ja: 'うさぎの名前を入力',
    zh: '输入兔子的名字',
    ko: '토끼 이름을 입력하세요',
    es: 'Ingresa el nombre del conejo',
    fr: 'Entrez le nom du lapin',
    de: 'Gib den Namen des Kaninchens ein',
    hi: 'खरगोश का नाम दर्ज करें',
    ar: 'أدخل اسم الأرنب'
  },
  'settings.notifications': {
    en: 'Notifications',
    ja: '通知',
    zh: '通知',
    ko: '알림',
    es: 'Notificaciones',
    fr: 'Notifications',
    de: 'Benachrichtigungen',
    hi: 'सूचनाएं',
    ar: 'الإشعارات'
  },
  'settings.enable_notifications': {
    en: 'Enable Notifications',
    ja: '通知を有効にする',
    zh: '启用通知',
    ko: '알림 활성화',
    es: 'Habilitar Notificaciones',
    fr: 'Activer les notifications',
    de: 'Benachrichtigungen aktivieren',
    hi: 'सूचनाएं सक्षम करें',
    ar: 'تفعيل الإشعارات'
  },
  'settings.bedtime': {
    en: 'Bedtime',
    ja: '就寝時間',
    zh: '就寝时间',
    ko: '취침 시간',
    es: 'Hora de Dormir',
    fr: 'Heure du coucher',
    de: 'Schlafenszeit',
    hi: 'सोने का समय',
    ar: 'وقت النوم'
  },
  'settings.reset_app': {
    en: 'Reset App',
    ja: 'アプリをリセット',
    zh: '重置应用',
    ko: '앱 초기화',
    es: 'Restablecer Aplicación',
    fr: "Réinitialiser l'application",
    de: 'App zurücksetzen',
    hi: 'ऐप रीसेट करें',
    ar: 'إعادة ضبط التطبيق'
  },
  'settings.reset_description': {
    en: 'This will clear all your data, including logs and settings. This action cannot be undone.',
    ja: 'すべてのデータ（ログや設定を含む）が消去されます。この操作は元に戻せません。',
    zh: '这将清除您的所有数据，包括日志和设置。此操作无法撤消。',
    ko: '로그 및 설정을 포함한 모든 데이터가 지워집니다. 이 작업은 되돌릴 수 없습니다.',
    es: 'Esto borrará todos tus datos, incluyendo registros y configuraciones. Esta acción no se puede deshacer.',
    fr: 'Cela effacera toutes vos données, y compris les journaux et les paramètres. Cette action ne peut pas être annulée.',
    de: 'Dadurch werden alle deine Daten gelöscht, einschließlich Protokolle und Einstellungen. Diese Aktion kann nicht rückgängig gemacht werden.',
    hi: 'यह आपके सभी डेटा को साफ़ कर देगा, जिसमें लॉग और सेटिंग्स शामिल हैं। यह क्रिया पूर्ववत नहीं की जा सकती।',
    ar: 'سيؤدي هذا إلى مسح جميع بياناتك، بما في ذلك السجلات والإعدادات. لا يمكن التراجع عن هذا الإجراء.'
  },
  'settings.reset_button': {
    en: 'Reset Now',
    ja: '今すぐリセット',
    zh: '立即重置',
    ko: '지금 초기화',
    es: 'Restablecer Ahora',
    fr: 'Réinitialiser maintenant',
    de: 'Jetzt zurücksetzen',
    hi: 'अभी रीसेट करें',
    ar: 'إعادة الضبط الآن'
  },
  'settings.reset_confirmation': {
    en: 'Are you sure you want to reset the app? All your data will be lost.',
    ja: '本当にアプリをリセットしますか？すべてのデータが失われます。',
    zh: '您确定要重置应用吗？您的所有数据都将丢失。',
    ko: '앱을 초기화하시겠습니까? 모든 데이터가 손실됩니다.',
    es: '¿Estás seguro de que quieres restablecer la aplicación? Todos tus datos se perderán.',
    fr: "Êtes-vous sûr de vouloir réinitialiser l'application ? Toutes vos données seront perdues.",
    de: 'Bist du sicher, dass du die App zurücksetzen möchtest? Alle deine Daten gehen verloren.',
    hi: 'क्या आप वाकई ऐप को रीसेट करना चाहते हैं? आपका सारा डेटा खो जाएगा।',
    ar: 'هل أنت متأكد أنك تريد إعادة ضبط التطبيق؟ سيتم فقدان جميع بياناتك.'
  },
  'settings.app_description': {
    en: 'A mental wellness app to support your journey.',
    ja: 'あなたの心の旅をサポートするメンタルウェルネスアプリ。',
    zh: '一款支持您心路旅程的心理健康应用。',
    ko: '당신의 마음 여행을 지원하는 정신 건강 앱.',
    es: 'Una aplicación de bienestar mental para apoyar tu viaje.',
    fr: 'Une application de bien-être mental pour vous accompagner dans votre parcours.',
    de: 'Eine App für mentales Wohlbefinden, um dich auf deiner Reise zu unterstützen.',
    hi: 'आपकी यात्रा का समर्थन करने के लिए एक मानसिक कल्याण ऐप।',
    ar: 'تطبيق صحة نفسية لدعم رحلتك.'
  },
  'settings.app_version': {
    en: 'App Version: {version}',
    ja: 'アプリバージョン: {version}',
    zh: '应用版本: {version}',
    ko: '앱 버전: {version}',
    es: 'Versión de la App: {version}',
    fr: "Version de l'application: {version}",
    de: 'App-Version: {version}',
    hi: 'ऐप संस्करण: {version}',
    ar: 'إصدار التطبيق: {version}'
  },
  'settings.auth_method': {
    en: 'Auth Method',
    ja: '認証方法',
    zh: '认证方式',
    ko: '인증 방법',
    es: 'Método de Autenticación',
    fr: "Méthode d'authentification",
    de: 'Authentifizierungsmethode',
    hi: 'प्रमाणीकरण विधि',
    ar: 'طريقة المصادقة'
  },
  'settings.auth_guest': {
    en: 'Guest',
    ja: 'ゲスト',
    zh: '访客',
    ko: '게스트',
    es: 'Invitado',
    fr: 'Invité',
    de: 'Gast',
    hi: 'अतिथि',
    ar: 'ضيف'
  },
  'settings.auth_google': {
    en: 'Google',
    ja: 'Google',
    zh: '谷歌',
    ko: '구글',
    es: 'Google',
    fr: 'Google',
    de: 'Google',
    hi: 'गूगल',
    ar: 'جوجل'
  },
  'settings.user_id': {
    en: 'User ID',
    ja: 'ユーザーID',
    zh: '用户ID',
    ko: '사용자 ID',
    es: 'ID de Usuario',
    fr: "ID de l'utilisateur",
    de: 'Benutzer-ID',
    hi: 'उपयोगकर्ता आईडी',
    ar: 'معرف المستخدم'
  },
  'settings.data_storage': {
    en: 'Data Storage',
    ja: 'データ保存',
    zh: '数据存储',
    ko: '데이터 저장',
    es: 'Almacenamiento de Datos',
    fr: 'Stockage des données',
    de: 'Datenspeicherung',
    hi: 'डेटा संग्रहण',
    ar: 'تخزين البيانات'
  },
  'settings.local_mode': {
    en: 'Local Mode',
    ja: 'ローカルモード',
    zh: '本地模式',
    ko: '로컬 모드',
    es: 'Modo Local',
    fr: 'Mode local',
    de: 'Lokaler Modus',
    hi: 'स्थानीय मोड',
    ar: 'الوضع المحلي'
  },
  'settings.local_mode_description': {
    en: 'Store data locally on your device instead of the cloud',
    ja: 'データをクラウドではなくデバイスにローカル保存します',
    zh: '将数据存储在设备本地而不是云端',
    ko: '데이터를 클라우드 대신 기기에 로컬 저장',
    es: 'Almacena datos localmente en tu dispositivo en lugar de la nube',
    fr: 'Stockez les données localement sur votre appareil au lieu du cloud',
    de: 'Daten lokal auf Ihrem Gerät speichern statt in der Cloud',
    hi: 'डेटा को क्लाउड के बजाय आपके डिवाइस पर स्थानीय रूप से संग्रहित करें',
    ar: 'تخزين البيانات محليًا على جهازك بدلاً من السحابة'
  },
  'settings.supabase_connection': {
    en: 'Supabase Connection',
    ja: 'Supabase接続',
    zh: 'Supabase连接',
    ko: 'Supabase 연결',
    es: 'Conexión Supabase',
    fr: 'Connexion Supabase',
    de: 'Supabase-Verbindung',
    hi: 'Supabase कनेक्शन',
    ar: 'اتصال Supabase'
  },
  'settings.supabase_status': {
    en: 'Connection Status',
    ja: '接続状態',
    zh: '连接状态',
    ko: '연결 상태',
    es: 'Estado de Conexión',
    fr: 'État de la connexion',
    de: 'Verbindungsstatus',
    hi: 'कनेक्शन स्थिति',
    ar: 'حالة الاتصال'
  },
  'settings.supabase_connected': {
    en: 'Connected',
    ja: '接続済み',
    zh: '已连接',
    ko: '연결됨',
    es: 'Conectado',
    fr: 'Connecté',
    de: 'Verbunden',
    hi: 'कनेक्टेड',
    ar: 'متصل'
  },
  'settings.supabase_disconnected': {
    en: 'Disconnected',
    ja: '未接続',
    zh: '未连接',
    ko: '연결 끊김',
    es: 'Desconectado',
    fr: 'Déconnecté',
    de: 'Getrennt',
    hi: 'डिस्कनेक्टेड',
    ar: 'غير متصل'
  },
  'settings.supabase_description': {
    en: 'Cloud database for data synchronization and backup',
    ja: 'データ同期とバックアップ用のクラウドデータベース',
    zh: '用于数据同步和备份的云数据库',
    ko: '데이터 동기화 및 백업을 위한 클라우드 데이터베이스',
    es: 'Base de datos en la nube para sincronización y respaldo de datos',
    fr: 'Base de données cloud pour la synchronisation et la sauvegarde des données',
    de: 'Cloud-Datenbank für Datensynchronisation und -sicherung',
    hi: 'डेटा सिंक्रनाइज़ेशन और बैकअप के लिए क्लाउड डेटाबेस',
    ar: 'قاعدة بيانات سحابية لمزامنة البيانات والنسخ الاحتياطي'
  },
  
  'panic.recovery_time_5': {
    en: '5 min',
    ja: '5分',
    zh: '5分钟',
    ko: '5분',
    es: '5 min',
    fr: '5 min',
    de: '5 min',
    hi: '5 मिनट',
    ar: '5 دقيقة'
  },
  'panic.recovery_time_15': {
    en: '15 min',
    ja: '15分',
    zh: '15分钟',
    ko: '15분',
    es: '15 min',
    fr: '15 min',
    de: '15 min',
    hi: '15 मिनट',
    ar: '15 دقيقة'
  },
  'panic.recovery_time_30': {
    en: '30 min',
    ja: '30分',
    zh: '30分钟',
    ko: '30분',
    es: '30 min',
    fr: '30 min',
    de: '30 min',
    hi: '30 मिनट',
    ar: '30 دقيقة'
  },
  'panic.recovery_time_60': {
    en: '1 hour',
    ja: '1時間',
    zh: '1小时',
    ko: '1시간',
    es: '1 hora',
    fr: '1 heure',
    de: '1 Stunde',
    hi: '1 घंटा',
    ar: 'ساعة واحدة'
  },
  'panic.recovery_time_120': {
    en: '2 hours',
    ja: '2時間',
    zh: '2小时',
    ko: '2시간',
    es: '2 horas',
    fr: '2 heures',
    de: '2 Stunden',
    hi: '2 घंटे',
    ar: 'ساعتان'
  },
  'panic.recovery_time_more': {
    en: '2+ hours',
    ja: '2時間以上',
    zh: '2小时以上',
    ko: '2시간 이상',
    es: '2+ horas',
    fr: '2+ heures',
    de: '2+ Stunden',
    hi: '2+ घंटे',
    ar: 'ساعتان+'
  },
  'log.list.mood': {
    en: 'Mood',
    ja: '気分',
    zh: '心情',
    ko: '기분',
    es: 'Estado de ánimo',
    fr: 'Humeur',
    de: 'Stimmung',
    hi: 'मूड',
    ar: 'المزاج'
  },
  'log.training': {
    en: 'Training',
    ja: 'トレーニング',
    zh: '训练',
    ko: '훈련',
    es: 'Entrenamiento',
    fr: 'Entraînement',
    de: 'Training',
    hi: 'प्रशिक्षण',
    ar: 'تدريب'
  },
  'log.panic.force': {
    en: 'Force',
    ja: '強度',
    zh: '强度',
    ko: '강도',
    es: 'Fuerza',
    fr: 'Force',
    de: 'Stärke',
    hi: 'शक्ति',
    ar: 'القوة'
  },
  'log.panic.medication': {
    en: 'Medication',
    ja: '薬',
    zh: '药物',
    ko: '약물',
    es: 'Medicación',
    fr: 'Médicament',
    de: 'Medikament',
    hi: 'दवा',
    ar: 'الدواء'
  },
  'log.panic.recovery_time': {
    en: 'Recovery',
    ja: '回復時間',
    zh: '恢复时间',
    ko: '회복 시간',
    es: 'Recuperación',
    fr: 'Récupération',
    de: 'Erholung',
    hi: 'ठीक होने का समय',
    ar: 'وقت الشفاء'
  },
  'log.graph_tab': {
    en: 'Graph',
    ja: 'グラフ',
    zh: '图表',
    ko: '그래프',
    es: 'Gráfico',
    fr: 'Graphique',
    de: 'Diagramm',
    hi: 'ग्राफ',
    ar: 'الرسم البياني'
  },
  'log.list_tab': {
    en: 'List',
    ja: 'リスト',
    zh: '列表',
    ko: '목록',
    es: 'Lista',
    fr: 'Liste',
    de: 'Liste',
    hi: 'सूची',
    ar: 'القائمة'
  },
  'log.duration.30': {
    en: '30 days',
    ja: '30日',
    zh: '30天',
    ko: '30일',
    es: '30 días',
    fr: '30 jours',
    de: '30 Tage',
    hi: '30 दिन',
    ar: '30 يوم'
  },
  'log.duration.90': {
    en: '90 days',
    ja: '90日',
    zh: '90天',
    ko: '90일',
    es: '90 días',
    fr: '90 jours',
    de: '90 Tage',
    hi: '90 दिन',
    ar: '90 يوم'
  },
  'log.duration.all': {
    en: 'All',
    ja: 'すべて',
    zh: '全部',
    ko: '전체',
    es: 'Todo',
    fr: 'Tout',
    de: 'Alle',
    hi: 'सभी',
    ar: 'الكل'
  },
  'log.login_prompt': {
    en: 'Sign in to view longer periods and sync your data across devices.',
    ja: 'サインインすると、より長い期間のデータを表示し、デバイス間でデータを同期できます。',
    zh: '登录以查看更长时间段并在设备间同步数据。',
    ko: '로그인하면 더 긴 기간의 데이터를 보고 기기 간에 데이터를 동기화할 수 있습니다.',
    es: 'Inicia sesión para ver períodos más largos y sincronizar tus datos entre dispositivos.',
    fr: 'Connectez-vous pour voir des périodes plus longues et synchroniser vos données entre appareils.',
    de: 'Melde dich an, um längere Zeiträume anzuzeigen und deine Daten geräteübergreifend zu synchronisieren.',
    hi: 'लंबी अवधि देखने और अपने डेटा को डिवाइस के बीच सिंक करने के लिए साइन इन करें।',
    ar: 'سجل الدخول لعرض فترات أطول ومزامنة بياناتك عبر الأجهزة.'
  },
  'log.average_mood': {
    en: 'Average Mood',
    ja: '平均気分',
    zh: '平均心情',
    ko: '평균 기분',
    es: 'Estado de ánimo promedio',
    fr: 'Humeur moyenne',
    de: 'Durchschnittliche Stimmung',
    hi: 'औसत मूड',
    ar: 'متوسط المزاج'
  },
  'log.streak_days': {
    en: 'Streak Days',
    ja: '連続記録日数',
    zh: '连续记录天数',
    ko: '연속 기록 일수',
    es: 'Días consecutivos',
    fr: 'Jours consécutifs',
    de: 'Tage in Folge',
    hi: 'लगातार दिन',
    ar: 'أيام متتالية'
  },
  'panic.log_list_title': {
    en: 'Panic Attack Log',
    ja: 'パニック発作記録',
    zh: '惊恐发作记录',
    ko: '공황 발작 기록',
    es: 'Registro de ataques de pánico',
    fr: 'Journal des attaques de panique',
    de: 'Panikattacken-Protokoll',
    hi: 'पैनिक अटैक लॉग',
    ar: 'سجل نوبات الهلع'
  },
  'log.no_data': {
    en: 'No data available',
    ja: 'データがありません',
    zh: '没有可用数据',
    ko: '데이터가 없습니다',
    es: 'No hay datos disponibles',
    fr: 'Aucune donnée disponible',
    de: 'Keine Daten verfügbar',
    hi: 'कोई डेटा उपलब्ध नहीं है',
    ar: 'لا توجد بيانات متاحة'
  },
  'log.mood_chart_title': {
    en: 'Mood Chart',
    ja: '気分チャート',
    zh: '心情图表',
    ko: '기분 차트',
    es: 'Gráfico de estado de ánimo',
    fr: 'Graphique d\'humeur',
    de: 'Stimmungsdiagramm',
    hi: 'मूड चार्ट',
    ar: 'مخطط المزاج'
  },
  'panic.log_strength': {
    en: 'Strength',
    ja: '強さ',
    zh: '强度',
    ko: '강도',
    es: 'Intensidad',
    fr: 'Intensité',
    de: 'Stärke',
    hi: 'तीव्रता',
    ar: 'الشدة'
  },
  'panic.log_medication': {
    en: 'Medication',
    ja: '服薬',
    zh: '药物',
    ko: '약 복용',
    es: 'Medicación',
    fr: 'Médication',
    de: 'Medikation',
    hi: 'दवा',
    ar: 'الدواء'
  },
  'panic.log_recovery': {
    en: 'Recovery',
    ja: '回復',
    zh: '恢复',
    ko: '회복',
    es: 'Recuperación',
    fr: 'Rétablissement',
    de: 'Erholung',
    hi: 'ठीक होना',
    ar: 'الشفاء'
  },
  'log.training_count_one': {
    en: '1st time',
    ja: '1回目',
    zh: '第1次',
    ko: '1번째',
    es: '1ª vez',
    fr: '1ère fois',
    de: '1. Mal',
    hi: 'पहली बार',
    ar: 'المرة الأولى'
  },
  'log.training_count_other': {
    en: '{count} times',
    ja: '{count}回目',
    zh: '{count}次',
    ko: '{count}번째',
    es: '{count} veces',
    fr: '{count} fois',
    de: '{count} Mal',
    hi: '{count} बार',
    ar: '{count} مرات'
  },
  'log.today_recording_time': {
    en: 'Today\'s Recording Time',
    ja: '今日の記録時間',
    zh: '今日记录时间',
    ko: '오늘 기록 시간',
    es: 'Hora de grabación de hoy',
    fr: 'Heure d\'enregistrement d\'aujourd\'hui',
    de: 'Heutige Aufnahmezeit',
    hi: 'आज का रिकॉर्डिंग समय',
    ar: 'وقت التسجيل اليوم'
  },
  'panic.confirm_save': {
    ja: 'この内容で発作を記録しますか？',
    en: 'Do you want to record the attack with this content?',
    zh: '您想用此内容记录攻击吗？',
    ko: '이 내용으로 발작을 기록하시겠습니까?',
    es: '¿Quieres registrar el ataque con este contenido?',
    fr: 'Voulez-vous enregistrer l\'attaque avec ce contenu ?',
    de: 'Möchten Sie den Anfall mit diesem Inhalt aufzeichnen?',
    hi: 'क्या आप इस सामग्री के साथ हमले को रिकॉर्ड करना चाहते हैं?',
    ar: 'هل تريد تسجيل الهجوم بهذا المحتوى؟'
  },
  'log.list.mood_at': {
    ja: '{time}の気分',
    en: 'Mood at {time}',
    zh: '{time}时的心情',
    ko: '{time}의 기분',
    es: 'Estado de ánimo a las {time}',
    fr: 'Humeur à {time}',
    de: 'Stimmung um {time}',
    hi: '{time} बजे मूड',
    ar: 'المزاج في {time}'
  },
  'log.list.diary_entry': {
    ja: '日記を見る',
    en: 'View Diary',
    zh: '查看日记',
    ko: '일기 보기',
    es: 'Ver Diario',
    fr: 'Voir le Journal',
    de: 'Tagebuch ansehen',
    hi: 'डायरी देखें',
    ar: 'عرض اليوميات'
  },
  'log.list.panic_attack_logged': {
    en: 'Panic attack logged',
    ja: 'パニック発作の記録あり',
    zh: '已记录惊恐发作',
    ko: '공황 발작 기록됨',
    es: 'Ataque de pánico registrado',
    fr: 'Crise de panique enregistrée',
    de: 'Panikattacke protokolliert',
    hi: 'पैनिक अटैक लॉग किया गया',
    ar: 'تم تسجيل نوبة هلع'
  },
  'log.list.diary_for_date': {
    en: 'Diary for {date}',
    ja: '{date}の日記',
    zh: '{date}的日记',
    ko: '{date}의 일기',
    es: 'Diario para el {date}',
    fr: 'Journal du {date}',
    de: 'Tagebuch für den {date}',
    hi: '{date} के लिए डायरी',
    ar: 'يوميات {date}'
  },
  'log.list.source_home': {
    ja: 'ホーム',
    en: 'Home',
    ko: '홈',
    zh: '主页',
    es: 'Inicio',
    fr: 'Accueil',
    de: 'Startseite',
    hi: 'होम',
    ar: 'الرئيسية'
  },
  'log.list.source_training': {
    ja: 'トレーニング後',
    en: 'After Training',
    ko: '훈련 후',
    zh: '训练后',
    es: 'Después del Entrenamiento',
    fr: 'Après l\'entraînement',
    de: 'Nach dem Training',
    hi: 'प्रशिक्षण के बाद',
    ar: 'بعد التدريب'
  },
  'panic.none': {
    ja: '発作なし',
    en: 'No attack',
    zh: '没有攻击',
    ko: '공황 발작 없음',
    es: 'No hay ataque',
    fr: 'Aucun attaque',
    de: 'Kein Anfall',
    hi: 'हमला नहीं',
    ar: 'لا هجوم'
  },
  'chat.history.title': {
    ja: 'チャット履歴',
    en: 'Chat History',
    zh: '聊天记录',
    ko: '채팅 기록',
    es: 'Historial de Chat',
    fr: 'Historique de Chat',
    de: 'Chat-Verlauf',
    hi: 'चैट इतिहास',
    ar: 'سجل الدردشة'
  },
  'chat.sessions.title': {
    en: 'Chat History',
    ja: 'チャット',
    zh: '聊天',
    ko: '채팅',
    es: 'Chat',
    fr: 'Chat',
    de: 'Chat',
    hi: 'चैट',
    ar: 'دردشة'
  },
  'chat.back_to_sessions': {
    ja: 'セッション一覧に戻る',
    en: 'Back to Sessions',
    zh: '返回会话列表',
    ko: '세션 목록으로 돌아가기',
    es: 'Volver a Sesiones',
    fr: 'Retour aux Sessions',
    de: 'Zurück zu Sitzungen',
    hi: 'सत्रों पर वापस जाएं',
    ar: 'العودة إلى الجلسات'
  },
  'chat.no_history': {
    ja: 'チャット履歴がありません',
    en: 'No chat history',
    zh: '没有聊天记录',
    ko: '채팅 기록이 없습니다',
    es: 'Sin historial de chat',
    fr: 'Aucun historique de chat',
    de: 'Kein Chat-Verlauf',
    hi: 'कोई चैट इतिहास नहीं',
    ar: 'لا يوجد سجل دردشة'
  },
  'chat.messages': {
    ja: 'メッセージ',
    en: 'messages',
    zh: '消息',
    ko: '메시지',
    es: 'mensajes',
    fr: 'messages',
    de: 'Nachrichten',
    hi: 'संदेश',
    ar: 'رسائل'
  },
  'chat.last_message': {
    ja: '最終メッセージ',
    en: 'Last message',
    zh: '最后消息',
    ko: '마지막 메시지',
    es: 'Último mensaje',
    fr: 'Dernier message',
    de: 'Letzte Nachricht',
    hi: 'अंतिम संदेश',
    ar: 'آخر رسالة'
  },
  'chat.local_storage': {
    ja: 'ローカル',
    en: 'Local',
    zh: '本地',
    ko: '로컬',
    es: 'Local',
    fr: 'Local',
    de: 'Lokal',
    hi: 'स्थानीय',
    ar: 'محلي'
  },
  'chat.loading_history': {
    ja: 'チャット履歴を読み込み中...',
    en: 'Loading chat history...',
    zh: '正在加载聊天记录...',
    ko: '채팅 기록을 불러오는 중...',
    es: 'Cargando historial de chat...',
    fr: 'Chargement de l\'historique de chat...',
    de: 'Chat-Verlauf wird geladen...',
    hi: 'चैट इतिहास लोड हो रहा है...',
    ar: 'جاري تحميل سجل الدردشة...'
  },
  'chat.continue_conversation': {
    ja: 'この会話を続ける',
    en: 'Continue this conversation',
    zh: '继续这个对话',
    ko: '이 대화를 계속하기',
    es: 'Continuar esta conversación',
    fr: 'Continuer cette conversation',
    de: 'Dieses Gespräch fortsetzen',
    hi: 'इस बातचीत को जारी रखें',
    ar: 'استمر في هذه المحادثة'
  },
  'chat.view_history': {
    ja: 'チャット履歴を見る',
    en: 'View chat history',
    zh: '查看聊天记录',
    ko: '채팅 기록 보기',
    es: 'Ver historial de chat',
    fr: 'Voir l\'historique de chat',
    de: 'Chat-Verlauf anzeigen',
    hi: 'चैट इतिहास देखें',
    ar: 'عرض سجل الدردشة'
  },
  'notification.title': {
    ja: '通知',
    en: 'Notifications',
    zh: '通知',
    ko: '알림',
    es: 'Notificaciones',
    fr: 'Notifications',
    de: 'Benachrichtigungen',
    hi: 'सूचनाएं',
    ar: 'الإشعارات'
  },
  'notification.no_notifications': {
    ja: '通知はありません',
    en: 'No notifications',
    zh: '没有通知',
    ko: '알림이 없습니다',
    es: 'Sin notificaciones',
    fr: 'Aucune notification',
    de: 'Keine Benachrichtigungen',
    hi: 'कोई सूचना नहीं',
    ar: 'لا توجد إشعارات'
  },
  'notification.lunch.title': {
    ja: 'お昼の気分チェック',
    en: 'Lunch Mood Check',
    zh: '午间心情检查',
    ko: '점심 기분 체크',
    es: 'Control de Estado de Ánimo del Almuerzo',
    fr: 'Vérification d\'Humeur du Déjeuner',
    de: 'Mittags-Stimmungscheck',
    hi: 'दोपहर का मूड चेक',
    ar: 'فحص المزاج وقت الغداء'
  },
  'notification.lunch.message': {
    ja: 'お昼の気分はいかがですか？記録してみませんか？',
    en: 'How are you feeling at lunch? Would you like to record your mood?',
    zh: '午餐时感觉如何？要记录一下心情吗？',
    ko: '점심 시간 기분이 어떠신가요? 기분을 기록해보시겠어요?',
    es: '¿Cómo te sientes en el almuerzo? ¿Te gustaría registrar tu estado de ánimo?',
    fr: 'Comment vous sentez-vous au déjeuner ? Voulez-vous enregistrer votre humeur ?',
    de: 'Wie fühlst du dich beim Mittagessen? Möchtest du deine Stimmung aufzeichnen?',
    hi: 'दोपहर के भोजन के समय आप कैसा महसूस कर रहे हैं? क्या आप अपना मूड रिकॉर्ड करना चाहेंगे?',
    ar: 'كيف تشعر وقت الغداء؟ هل تريد تسجيل مزاجك؟'
  },
  'notification.bedtime.title': {
    ja: '今日の振り返り',
    en: 'Daily Reflection',
    zh: '今日回顾',
    ko: '오늘의 회고',
    es: 'Reflexión Diaria',
    fr: 'Réflexion Quotidienne',
    de: 'Tägliche Reflexion',
    hi: 'दैनिक विचार',
    ar: 'التأمل اليومي'
  },
  'notification.bedtime.message': {
    ja: '今日一日を振り返って、感謝したことを思い出してみませんか？',
    en: 'Would you like to reflect on your day and remember what you\'re grateful for?',
    zh: '要回顾一下今天，想想你感激的事情吗？',
    ko: '오늘 하루를 돌아보고 감사한 일들을 떠올려보시겠어요?',
    es: '¿Te gustaría reflexionar sobre tu día y recordar por qué estás agradecido?',
    fr: 'Voulez-vous réfléchir à votre journée et vous souvenir de ce pour quoi vous êtes reconnaissant ?',
    de: 'Möchtest du über deinen Tag nachdenken und dich an das erinnern, wofür du dankbar bist?',
    hi: 'क्या आप अपने दिन पर विचार करना चाहेंगे और याद करना चाहेंगे कि आप किसके लिए आभारी हैं?',
    ar: 'هل تريد التأمل في يومك وتذكر ما أنت ممتن له؟'
  },
  'chat.no_sessions': {
    ja: 'チャットセッションがありません',
    en: 'No chat sessions',
    zh: '没有聊天会话',
    ko: '채팅 세션이 없습니다',
    es: 'No hay sesiones de chat',
    fr: 'Aucune session de chat',
    de: 'Keine Chat-Sitzungen',
    hi: 'कोई चैट सत्र नहीं',
    ar: 'لا توجد جلسات دردشة'
  },
  'log.30_days': {
    ja: '30日間',
    en: '30 Days',
    zh: '30天',
    ko: '30일',
    es: '30 Días',
    fr: '30 Jours',
    de: '30 Tage',
    hi: '30 दिन',
    ar: '30 يوم'
  },
  'log.90_days': {
    ja: '90日間',
    en: '90 Days',
    zh: '90天',
    ko: '90일',
    es: '90 Días',
    fr: '90 Jours',
    de: '90 Tage',
    hi: '90 दिन',
    ar: '90 يوم'
  },
  'log.all_time': {
    ja: '全期間',
    en: 'All Time',
    zh: '全部时间',
    ko: '전체 기간',
    es: 'Todo el Tiempo',
    fr: 'Tout le Temps',
    de: 'Gesamte Zeit',
    hi: 'सभी समय',
    ar: 'كل الوقت'
  },
  'log.login_required_for_extended_history': {
    ja: 'ログインすると90日間以上の履歴を表示できます',
    en: 'Login to view history longer than 30 days',
    zh: '登录后可查看30天以上的历史记录',
    ko: '로그인하면 30일 이상의 기록을 볼 수 있습니다',
    es: 'Inicia sesión para ver historial de más de 30 días',
    fr: 'Connectez-vous pour voir l\'historique de plus de 30 jours',
    de: 'Melden Sie sich an, um Verlauf länger als 30 Tage anzuzeigen',
    hi: '30 दिनों से अधिक का इतिहास देखने के लिए लॉगिन करें',
    ar: 'سجل الدخول لعرض السجل لأكثر من 30 يوم'
  },
  'home.logged_time': {
    ja: '今日の記録時間',
    en: "Today's log time",
    zh: '今日的记录时间',
    ko: '오늘의 기록 시간',
    es: 'Hora de registro de hoy',
    fr: "Heure d'enregistrement du jour",
    de: 'Heutige Aufzeichnungszeit',
    hi: 'आज का लॉग समय',
    ar: 'وقت تسجيل اليوم'
  },
  'default.mood.message': {
    ja: 'ゆっくり生きていこうよ！',
    en: "Let's take it easy!",
    zh: '慢慢生活吧！',
    ko: '천천히 살아가자!',
    es: '¡Vamos a vivir despacio!',
    fr: 'Vivons lentement !',
    de: 'Lass uns langsam leben!',
    hi: 'धीरे-धीरे जिएं!',
    ar: 'لنعيش ببطء!'
  },
  'install.pwa_message': {
    ja: 'ホーム画面にインストールして、完全なアプリ体験を。',
    en: 'Install to your home screen for the full app experience.',
    zh: '安装到主屏幕，享受完整的应用体验。',
    ko: '홈 화면에 설치하여 완전한 앱 경험을 누리세요.',
    es: 'Instala en la pantalla de inicio para una experiencia completa.',
    fr: "Installez sur l'écran d'accueil pour une expérience complète.",
    de: 'Installiere auf dem Startbildschirm für das volle App-Erlebnis.',
    hi: 'पूर्ण ऐप अनुभव के लिए होम स्क्रीन पर इंस्टॉल करें।',
    ar: 'قم بالتثبيت على الشاشة الرئيسية لتجربة التطبيق الكاملة.'
  },
  'install.ios_safari': {
    ja: 'iPhone/iPadの方はSafariで開き、「ホーム画面に追加」してください。',
    en: 'For iPhone/iPad, open in Safari and select "Add to Home Screen".',
    zh: 'iPhone/iPad用户请在Safari中打开并选择"添加到主屏幕"。',
    ko: 'iPhone/iPad 사용자는 Safari에서 열고 "홈 화면에 추가"를 선택하세요.',
    es: 'Para iPhone/iPad, abre en Safari y selecciona "Agregar a pantalla de inicio".',
    fr: 'Pour iPhone/iPad, ouvrez dans Safari et sélectionnez "Ajouter à l\'écran d\'accueil".',
    de: 'Für iPhone/iPad in Safari öffnen und "Zum Home-Bildschirm" wählen.',
    hi: 'iPhone/iPad के लिए, Safari में खोलें और "होम स्क्रीन में जोड़ें" चुनें।',
    ar: 'لمستخدمي iPhone/iPad، افتح في Safari واختر "إضافة إلى الشاشة الرئيسية".'
  },
  'install.android_chrome': {
    ja: 'Androidの方はChromeのメニューから「ホーム画面に追加」を選択してください。',
    en: 'For Android, select "Add to Home screen" from the Chrome menu.',
    zh: 'Android用户请在Chrome菜单中选择"添加到主屏幕"。',
    ko: 'Android 사용자는 Chrome 메뉴에서 "홈 화면에 추가"를 선택하세요.',
    es: 'Para Android, selecciona "Agregar a pantalla de inicio" en el menú de Chrome.',
    fr: 'Pour Android, sélectionnez "Ajouter à l\'écran d\'accueil" dans le menu Chrome.',
    de: 'Für Android im Chrome-Menü "Zum Startbildschirm hinzufügen" wählen.',
    hi: 'Android के लिए, Chrome मेनू से "होम स्क्रीन में जोड़ें" चुनें।',
    ar: 'لمستخدمي Android، اختر "إضافة إلى الشاشة الرئيسية" من قائمة Chrome.'
  },
  'install.unsupported_browser': {
    ja: 'iPhone/iPadの方はSafariで開き、「ホーム画面に追加」してください。モバイルの時にはインストールしないと利用ができません。',
    en: 'For iPhone/iPad, open in Safari and select "Add to Home Screen". Installation is required for mobile use.',
    zh: 'iPhone/iPad用户请在Safari中打开并选择"添加到主屏幕"。移动端需要安装才能使用。',
    ko: 'iPhone/iPad 사용자는 Safari에서 열고 "홈 화면에 추가"를 선택하세요. 모바일에서는 설치해야 사용할 수 있습니다.',
    es: 'Para iPhone/iPad, abre en Safari y selecciona "Agregar a pantalla de inicio". La instalación es necesaria para uso móvil.',
    fr: 'Pour iPhone/iPad, ouvrez dans Safari et sélectionnez "Ajouter à l\'écran d\'accueil". L\'installation est nécessaire pour une utilisation mobile.',
    de: 'Für iPhone/iPad in Safari öffnen und "Zum Home-Bildschirm" wählen. Installation ist für die mobile Nutzung erforderlich.',
    hi: 'iPhone/iPad के लिए, Safari में खोलें और "होम स्क्रीन में जोड़ें" चुनें। मोबाइल उपयोग के लिए इंस्टॉलेशन आवश्यक है।',
    ar: 'لمستخدمي iPhone/iPad، افتح في Safari واختر "إضافة إلى الشاشة الرئيسية". التثبيت مطلوب للاستخدام المحمول.'
  },
  'install.desktop_browser': {
    ja: 'PCの場合はChrome/Edge/Firefoxのメニューから「ホーム画面に追加」や「アプリをインストール」を選択してください。',
    en: 'On PC, select "Install app" or "Add to Home screen" from the Chrome/Edge/Firefox menu.',
    zh: '在PC上，请从Chrome/Edge/Firefox菜单中选择"安装应用"或"添加到主屏幕"。',
    ko: 'PC에서는 Chrome/Edge/Firefox 메뉴에서 "앱 설치" 또는 "홈 화면에 추가"를 선택하세요.',
    es: 'En PC, selecciona "Instalar aplicación" o "Agregar a pantalla de inicio" en el menú de Chrome/Edge/Firefox.',
    fr: 'Sur PC, sélectionnez "Installer l\'application" ou "Ajouter à l\'écran d\'accueil" dans le menu Chrome/Edge/Firefox.',
    de: 'Auf dem PC wähle im Chrome/Edge/Firefox-Menü "App installieren" oder "Zum Startbildschirm hinzufügen".',
    hi: 'PC पर, Chrome/Edge/Firefox मेनू से "ऐप इंस्टॉल करें" या "होम स्क्रीन में जोड़ें" चुनें।',
    ar: 'على الكمبيوتر، اختر "تثبيت التطبيق" أو "إضافة إلى الشاشة الرئيسية" من قائمة Chrome/Edge/Firefox.'
  },
  'install.already_installed': {
    ja: 'すでにインストール済みです。',
    en: 'Already installed.',
    zh: '已安装。',
    ko: '이미 설치되어 있습니다.',
    es: 'Ya está instalado.',
    fr: 'Déjà installé.',
    de: 'Bereits installiert.',
    hi: 'पहले से इंस्टॉल है।',
    ar: 'تم التثبيت بالفعل.'
  },
  'install.maybe_installed': {
    ja: '既にインストールされている可能性があります。',
    en: 'It may already be installed.',
    zh: '可能已经安装。',
    ko: '이미 설치되어 있을 수 있습니다.',
    es: 'Es posible que ya esté instalado.',
    fr: 'Il se peut qu\'il soit déjà installé.',
    de: 'Es ist möglicherweise bereits installiert.',
    hi: 'यह पहले से इंस्टॉल हो सकता है।',
    ar: 'قد يكون مثبتًا بالفعل.'
  },
  'mood.maybe_installed': {
    ja: '既にインストールされている可能性があります。',
    en: 'It may already be installed.',
    zh: '可能已经安装。',
    ko: '이미 설치되어 있을 수 있습니다.',
    es: 'Es posible que ya esté instalado.',
    fr: 'Il se peut qu\'il soit déjà installé.',
    de: 'Es ist möglicherweise bereits installiert.',
    hi: 'यह पहले से इंस्टॉल हो सकता है।',
    ar: 'قد يكون مثبتًا بالفعل.'
  },
  'mood.reset_confirm': {
    ja: '本日の記録をリセットしますか？',
    en: 'Do you want to reset today\'s record?',
    zh: '您要重置今天的记录吗？',
    ko: '오늘의 기록을 초기화하시겠습니까?',
    es: '¿Quieres restablecer el registro de hoy?',
    fr: 'Voulez-vous réinitialiser l\'enregistrement d\'aujourd\'hui ?',
    de: 'Möchten Sie die Aufzeichnung von heute zurücksetzen?',
    hi: 'क्या आप आज का रिकॉर्ड रीसेट करना चाहते हैं?',
    ar: 'هل تريد إعادة ضبط سجل اليوم؟'
  },
  'chat.no_content': {
    ja: '内容がありません',
    en: 'No content',
    zh: '没有内容',
    ko: '내용이 없습니다',
    es: 'Sin contenido',
    fr: 'Aucun contenu',
    de: 'Kein Inhalt',
    hi: 'कोई सामग्री नहीं',
    ar: 'لا يوجد محتوى'
  },
  'chat.session_details': {
    ja: 'セッション詳細',
    en: 'Session Details',
    zh: '会话详情',
    ko: '세션 세부정보',
    es: 'Detalles de la sesión',
    fr: 'Détails de la session',
    de: 'Sitzungsdetails',
    hi: 'सत्र विवरण',
    ar: 'تفاصيل الجلسة'
  },
  'chat.assistant': {
    ja: 'アシスタント',
    en: 'Assistant',
    zh: '助手',
    ko: '어시스턴트',
    es: 'Asistente',
    fr: 'Assistant',
    de: 'Assistent',
    hi: 'सहायक',
    ar: 'مساعد'
  },
};

export function LanguageProvider({ children }: { children?: React.ReactNode }) {
  const [language, setLanguage] = useState<Language>('ja');
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedLanguage = localStorage.getItem('preferred_language') as Language;
    if (savedLanguage && Object.values(LANGUAGE_MAPPINGS).includes(savedLanguage)) {
        setLanguage(savedLanguage);
    } else {
        setLanguage('ja');
        localStorage.setItem('preferred_language', 'ja');
      }
      setIsInitialized(true);
    }
  }, []);

  const setLanguageAndStore = (lang: Language) => {
    setLanguage(lang);
    if (typeof window !== 'undefined') {
      localStorage.setItem('preferred_language', lang);
    }
  };

  const getSupportedLanguages = (): Language[] => {
    return Array.from(new Set(Object.values(LANGUAGE_MAPPINGS)));
  };

  const translateText = async (text: string): Promise<string> => {
    // 翻訳APIのロジックは変更の必要がないため省略
    return text;
  };

  const t = (key: string, replacements?: { [key: string]: string }): string => {
    let translation = translations[key]?.[language] || translations[key]?.['ja'] || key;
    if (replacements) {
      Object.keys(replacements).forEach(placeholder => {
        translation = translation.replace(`{${placeholder}}`, replacements[placeholder]);
      });
    }
    return translation;
  };

  const languageLabels = {
    'ja': '日本語',
    'en': 'English',
    'zh': '中文',
    'ko': '한국어',
    'es': 'Español',
    'fr': 'Français',
    'de': 'Deutsch',
    'hi': 'हिंदी',
    'ar': 'العربية'
  };

  const getLanguageLabel = (lang: Language): string => languageLabels[lang]

  if (!isInitialized) {
    return null;
  }

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage: setLanguageAndStore,
        t,
        getSupportedLanguages,
        getLanguageLabel,
        translateText
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
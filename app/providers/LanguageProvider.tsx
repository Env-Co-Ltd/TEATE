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
  'panic.record_title': {
    ja: '発作の記録',
    en: 'Panic Attack Log',
    zh: '惊恐发作记录',
    ko: '공황 발작 기록',
    es: 'Registro de Ataque de Pánico',
    fr: 'Journal des Attaques de Panique',
    de: 'Panikattacken-Protokoll',
    hi: 'पैनिक अटैक लॉग',
    ar: 'سجل نوبات الهلع'
  },
  'panic.had_attack': {
    ja: '発作が起きた',
    en: 'Had a panic attack',
    zh: '惊恐发作了',
    ko: '공황 발작이 있었다',
    es: 'Tuvo un ataque de pánico',
    fr: 'A eu une crise de panique',
    de: 'Hatte eine Panikattacke',
    hi: 'पैनिक अटैक हुआ',
    ar: 'حدثت نوبة هلع'
  },
  'panic.strength': {
    ja: '発作の強さ',
    en: 'Attack Strength',
    zh: '发作强度',
    ko: '발작 강도',
    es: 'Fuerza del Ataque',
    fr: 'Force de l\'Attaque',
    de: 'Anfallsstärke',
    hi: 'हमले की ताकत',
    ar: 'قوة النوبة'
  },
  'panic.took_medication': {
    ja: '服薬した',
    en: 'Took medication',
    zh: '服药了',
    ko: '약을 복용했다',
    es: 'Tomó medicación',
    fr: 'A pris des médicaments',
    de: 'Medikamente genommen',
    hi: 'दवा ली',
    ar: 'تناول الدواء'
  },
  'panic.recovery_time': {
    ja: 'どれくらいで治まったか',
    en: 'How long to recover',
    zh: '多久恢复',
    ko: '회복하는 데 걸린 시간',
    es: '¿Cuánto tiempo para recuperarse?',
    fr: 'Combien de temps pour récupérer',
    de: 'Wie lange bis zur Erholung',
    hi: 'ठीक होने में कितना समय लगा',
    ar: 'كم من الوقت للتعافي'
  },
  'panic.recovery_time_5': {
    ja: '5分以内',
    en: 'Within 5 minutes',
    zh: '5分钟内',
    ko: '5분 이내',
    es: 'En 5 minutos',
    fr: 'En 5 minutes',
    de: 'Innerhalb von 5 Minuten',
    hi: '5 मिनट के भीतर',
    ar: 'في غضون 5 دقائق'
  },
  'panic.recovery_time_15': {
    ja: '15分以内',
    en: 'Within 15 minutes',
    zh: '15分钟内',
    ko: '15분 이내',
    es: 'En 15 minutes',
    fr: 'En 15 minutes',
    de: 'Innerhalb von 15 Minuten',
    hi: '15 मिनट के भीतर',
    ar: 'في غضون 15 دقيقة'
  },
  'panic.recovery_time_30': {
    ja: '30分以内',
    en: 'Within 30 minutes',
    zh: '30分钟内',
    ko: '30분 이내',
    es: 'En 30 minutos',
    fr: 'En 30 minutes',
    de: 'Innerhalb von 30 Minuten',
    hi: '30 मिनट के भीतर',
    ar: 'في غضون 30 دقيقة'
  },
  'panic.recovery_time_60': {
    ja: '1時間以内',
    en: 'Within 1 hour',
    zh: '1小时内',
    ko: '1시간 이내',
    es: 'En 1 hora',
    fr: 'En 1 heure',
    de: 'Innerhalb von 1 Stunde',
    hi: '1 घंटे के भीतर',
    ar: 'في غضون ساعة واحدة'
  },
  'panic.recovery_time_120': {
    ja: '2時間以内',
    en: 'Within 2 hours',
    zh: '2小时内',
    ko: '2시간 이내',
    es: 'En 2 horas',
    fr: 'En 2 heures',
    de: 'Innerhalb von 2 Stunden',
    hi: '2 घंटे के भीतर',
    ar: 'في غضون ساعتين'
  },
  'panic.recovery_time_more': {
    ja: 'それ以上',
    en: 'More than that',
    zh: '更长时间',
    ko: '그 이상',
    es: 'Más que eso',
    fr: 'Plus que ça',
    de: 'Mehr als das',
    hi: 'उससे अधिक',
    ar: 'أكثر من ذلك'
  },
  'log.save_success': {
    ja: '記録しました',
    en: 'Saved successfully',
    zh: '保存成功',
    ko: '성공적으로 저장되었습니다',
    es: 'Guardado con éxito',
    fr: 'Enregistré avec succès',
    de: 'Erfolgreich gespeichert',
    hi: 'सफलतापूर्वक सहेजा गया',
    ar: 'تم الحفظ بنجاح'
  },
  'error.save_failed': {
    ja: '保存に失敗しました',
    en: 'Failed to save',
    zh: '保存失败',
    ko: '저장에 실패했습니다',
    es: 'Error al guardar',
    fr: 'Échec de l\'enregistrement',
    de: 'Speichern fehlgeschlagen',
    hi: 'सहेजने में विफल',
    ar: 'فشل الحفظ'
  },
  'error.login_required_for_save': {
    ja: '記録を保存するにはログインが必要です',
    en: 'You must be logged in to save your record',
    zh: '您必须登录才能保存记录',
    ko: '기록을 저장하려면 로그인해야 합니다',
    es: 'Debe iniciar sesión para guardar su registro',
    fr: 'Vous devez être connecté pour enregistrer votre progression',
    de: 'Sie müssen angemeldet sein, um Ihren Eintrag zu speichern',
    hi: 'अपना रिकॉर्ड सहेजने के लिए आपको लॉग इन करना होगा',
    ar: 'يجب عليك تسجيل الدخول لحفظ سجلك'
  },
  'panic.log_list_title': {
    ja: '発作の記録',
    en: 'Panic Attack History',
    zh: '惊恐发作历史',
    ko: '공황 발작 기록',
    es: 'Historial de Ataques de Pánico',
    fr: 'Historique des Attaques de Panique',
    de: 'Verlauf der Panikattacken',
    hi: 'पैनिक अटैक का इतिहास',
    ar: 'سجل نوبات الهلع'
  },
  'panic.log_strength': {
    ja: '強度',
    en: 'Strength',
    zh: '强度',
    ko: '강도',
    es: 'Fuerza',
    fr: 'Force',
    de: 'Stärke',
    hi: 'शक्ति',
    ar: 'القوة'
  },
  'panic.log_medication': {
    ja: '服薬',
    en: 'Medication',
    zh: '药物',
    ko: '약물',
    es: 'Medicación',
    fr: 'Médicament',
    de: 'Medikamente',
    hi: 'दवा',
    ar: 'الدواء'
  },
  'panic.log_recovery': {
    ja: '回復時間',
    en: 'Recovery Time',
    zh: '恢复时间',
    ko: '회복 시간',
    es: 'Tiempo de Recuperación',
    fr: 'Temps de Récupération',
    de: 'Erholungszeit',
    hi: 'ठीक होने का समय',
    ar: 'وقت الشفاء'
  },
  'common.yes': {
    ja: 'あり',
    en: 'Yes',
    zh: '是',
    ko: '예',
    es: 'Sí',
    fr: 'Oui',
    de: 'Ja',
    hi: 'हाँ',
    ar: 'نعم'
  },
  'common.no': {
    ja: 'なし',
    en: 'No',
    zh: '否',
    ko: '아니요',
    es: 'No',
    fr: 'Non',
    de: 'Nein',
    hi: 'नहीं',
    ar: 'لا'
  },
  'log.gratitude_short': {
    ja: '感謝',
    en: 'Grateful',
    zh: '感恩',
    ko: '감사',
    es: 'Agradecido',
    fr: 'Reconnaissant',
    de: 'Dankbar',
    hi: 'आभारी',
    ar: 'ممتن'
  },
  'log.training_short': {
    ja: 'トレーニング',
    en: 'Training',
    zh: '训练',
    ko: '트레이닝',
    es: 'Entrenamiento',
    fr: 'Entraînement',
    de: 'Training',
    hi: 'प्रशिक्षण',
    ar: 'تدريب'
  },
  'breathing.initial': {
    ja: 'まずは息を吐いて',
    en: 'First, exhale',
    zh: '首先，呼气',
    ko: '먼저 숨을 내쉬세요',
    es: 'Primero, exhala',
    fr: 'D\'abord, expirez',
    de: 'Zuerst ausatmen',
    hi: 'पहले सांस छोड़ें',
    ar: 'أولاً، زفر'
  },
  'breathing.inhale': {
    ja: '息を吸って',
    en: 'Inhale',
    zh: '吸气',
    ko: '숨을 들이마세요',
    es: 'Inhala',
    fr: 'Inspirez',
    de: 'Einatmen',
    hi: 'सांस लें',
    ar: 'شهيق'
  },
  'breathing.hold': {
    ja: '息を止めて',
    en: 'Hold',
    zh: '屏息',
    ko: '숨을 참으세요',
    es: 'Mantén',
    fr: 'Retenez',
    de: 'Halten',
    hi: 'सांस रोकें',
    ar: 'احتفظ'
  },
  'breathing.exhale': {
    ja: '息を吐いて',
    en: 'Exhale',
    zh: '呼气',
    ko: '숨을 내쉬세요',
    es: 'Exhala',
    fr: 'Expirez',
    de: 'Ausatmen',
    hi: 'सांस छोड़ें',
    ar: 'زفر'
  },
  'breathing.pause': {
    ja: '少し待って',
    en: 'Pause',
    zh: '暂停',
    ko: '잠시 기다리세요',
    es: 'Pausa',
    fr: 'Pause',
    de: 'Pause',
    hi: 'रुकें',
    ar: 'استراحة'
  },
  'breathing.cycles': {
    ja: 'クール',
    en: 'Cycles',
    zh: '循环',
    ko: '사이클',
    es: 'Ciclos',
    fr: 'Cycles',
    de: 'Zyklen',
    hi: 'चक्र',
    ar: 'دورات'
  },
  'music.settings': {
    ja: '音楽設定',
    en: 'Music Settings',
    zh: '音乐设置',
    ko: '음악 설정',
    es: 'Configuración de Música',
    fr: 'Paramètres de Musique',
    de: 'Musikeinstellungen',
    hi: 'संगीत सेटिंग्स',
    ar: 'إعدادات الموسيقى'
  },
  'music.count_sound': {
    ja: 'カウント音',
    en: 'Count Sound',
    zh: '计数音',
    ko: '카운트 사운드',
    es: 'Sonido de Conteo',
    fr: 'Son de Comptage',
    de: 'Zählsound',
    hi: 'गिनती ध्वनि',
    ar: 'صوت العد'
  },
  'music.bgm': {
    ja: 'BGM',
    en: 'BGM',
    zh: '背景音乐',
    ko: 'BGM',
    es: 'BGM',
    fr: 'BGM',
    de: 'BGM',
    hi: 'BGM',
    ar: 'BGM'
  },
  'music.play': {
    ja: '再生',
    en: 'Play',
    zh: '播放',
    ko: '재생',
    es: 'Reproducir',
    fr: 'Jouer',
    de: 'Abspielen',
    hi: 'चलाएं',
    ar: 'تشغيل'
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
  'training.back_to_home': {
    ja: 'ホームに戻る',
    en: 'Back to Home',
    zh: '返回首页',
    ko: '홈으로 돌아가기',
    es: 'Volver al inicio',
    fr: 'Retour à l\'accueil',
    de: 'Zurück zur Startseite',
    hi: 'होम पर वापस जाएं',
    ar: 'العودة إلى الصفحة الرئيسية'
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
  'header.training': {
    ja: 'トレーニング',
    en: 'Training',
    ko: '훈련',
    zh: '训练',
    es: 'Entrenamiento',
    fr: 'Entraînement',
    de: 'Training',
    hi: 'प्रशिक्षण',
    ar: 'تدريب'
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
  'reflection.title': {
    ja: '今日の振り返り',
    en: 'Today\'s Reflection',
    zh: '今日反思',
    ko: '오늘의 회고',
    es: 'Reflexión de Hoy',
    fr: 'Réflexion d\'aujourd\'hui',
    de: 'Heutige Reflexion',
    hi: 'आज का चिंतन',
    ar: 'تأمل اليوم'
  },
  'reflection.description': {
    ja: '今日一日を振り返りましょう',
    en: 'Let\'s reflect on your day',
    zh: '反思你的一天',
    ko: '당신의 하루를 되돌아보세요',
    es: 'Reflexionemos sobre tu día',
    fr: 'Réfléchissons à votre journée',
    de: 'Lass uns über deinen Tag nachdenken',
    hi: 'चलो आपके दिन पर चिंतन करें',
    ar: 'دعنا نتأمل في يومك'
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
  'log.save': {
    ja: '記録する',
    en: 'Save',
    zh: '保存',
    ko: '저장',
    es: 'Guardar',
    fr: 'Enregistrer',
    de: 'Speichern',
    hi: 'सहेजें',
    ar: 'حفظ'
  },
  'training.question_grateful': {
    ja: '今日、感謝できることがありましたか？',
    en: 'Was there something you were grateful for today?',
    zh: '今天有什么让你感激的事情吗？',
    ko: '오늘 감사할 일이 있었나요?',
    es: '¿Hubo algo por lo que estuviste agradecido hoy?',
    fr: 'Y avait-il quelque chose dont vous étiez reconnaissant aujourd\'hui ?',
    de: 'Gab es heute etwas, wofür du dankbar warst?',
    hi: 'क्या आज कुछ ऐसा था जिसके लिए आप आभारी थे?',
    ar: 'هل كان هناك شيء كنت ممتناً له اليوم؟'
  },
  'training.question_accomplished': {
    ja: '今日、何か達成できたことはありますか？',
    en: 'Did you accomplish anything today?',
    zh: '今天你完成了什么吗？',
    ko: '오늘 무엇을 성취했나요?',
    es: '¿Lograste algo hoy?',
    fr: 'Avez-vous accompli quelque chose aujourd\'hui ?',
    de: 'Hast du heute etwas erreicht?',
    hi: 'क्या आज आपने कुछ हासिल किया?',
    ar: 'هل أنجزت شيئاً اليوم؟'
  },
  'training.question_talked': {
    ja: '今日、誰かと話をしましたか？',
    en: 'Did you talk to someone today?',
    zh: '今天你和谁说话了吗？',
    ko: '오늘 누군가와 대화했나요?',
    es: '¿Hablaste con alguien hoy?',
    fr: 'Avez-vous parlé à quelqu\'un aujourd\'hui ?',
    de: 'Hast du heute mit jemandem gesprochen?',
    hi: 'क्या आज आपने किसी से बात की?',
    ar: 'هل تحدثت مع شخص ما اليوم؟'
  },
  'training.question_fun': {
    ja: '今日、楽しいことがありましたか？',
    en: 'Did you have fun today?',
    zh: '今天有什么有趣的事情吗？',
    ko: '오늘 재미있는 일이 있었나요?',
    es: '¿Te divertiste hoy?',
    fr: 'Vous êtes-vous amusé aujourd\'hui ?',
    de: 'Hattest du heute Spaß?',
    hi: 'क्या आज आपको मज़ा आया?',
    ar: 'هل استمتعت اليوم؟'
  },
  'training.question_health': {
    ja: '今日、体調は良かったですか？',
    en: 'Did you feel healthy today?',
    zh: '今天你感觉健康吗？',
    ko: '오늘 건강하다고 느꼈나요?',
    es: '¿Te sentiste saludable hoy?',
    fr: 'Vous êtes-vous senti en bonne santé aujourd\'hui ?',
    de: 'Hast du dich heute gesund gefühlt?',
    hi: 'क्या आज आप स्वस्थ महसूस कर रहे थे?',
    ar: 'هل شعرت بالصحة اليوم؟'
  },
  'training.breathing_title': {
    ja: '呼吸エクササイズ',
    en: 'Breathing Exercise',
    zh: '呼吸练习',
    ko: '호흡 운동',
    es: 'Ejercicio de Respiración',
    fr: 'Exercice de Respiration',
    de: 'Atemübung',
    hi: 'श्वास व्यायाम',
    ar: 'تمرين التنفس'
  },
  'training.breathing_instruction': {
    ja: '円に合わせて呼吸を整えましょう',
    en: 'Let\'s regulate your breathing with the circle',
    zh: '让我们随着圆圈调节呼吸',
    ko: '원에 맞춰 호흡을 조절해보세요',
    es: 'Regulemos tu respiración con el círculo',
    fr: 'Régulons votre respiration avec le cercle',
    de: 'Lass uns deine Atmung mit dem Kreis regulieren',
    hi: 'सर्कल के साथ अपनी सांस को नियंत्रित करें',
    ar: 'دعنا ننظم تنفسك مع الدائرة'
  },
  'training.complete_button': {
    ja: '完了',
    en: 'Complete',
    zh: '完成',
    ko: '완료',
    es: 'Completar',
    fr: 'Terminer',
    de: 'Abschließen',
    hi: 'पूरा करें',
    ar: 'إكمال'
  },
  'training.reflection_title': {
    ja: '今日の振り返り',
    en: 'Today\'s Reflection',
    zh: '今日反思',
    ko: '오늘의 회고',
    es: 'Reflexión de Hoy',
    fr: 'Réflexion d\'aujourd\'hui',
    de: 'Heutige Reflexion',
    hi: 'आज का चिंतन',
    ar: 'تأمل اليوم'
  },
  'training.yes': {
    ja: 'はい',
    en: 'Yes',
    zh: '是',
    ko: '예',
    es: 'Sí',
    fr: 'Oui',
    de: 'Ja',
    hi: 'हाँ',
    ar: 'نعم'
  },
  'training.no': {
    ja: 'いいえ',
    en: 'No',
    zh: '否',
    ko: '아니오',
    es: 'No',
    fr: 'Non',
    de: 'Nein',
    hi: 'नहीं',
    ar: 'لا'
  },
  'training.next': {
    ja: '次へ',
    en: 'Next',
    zh: '下一步',
    ko: '다음',
    es: 'Siguiente',
    fr: 'Suivant',
    de: 'Weiter',
    hi: 'अगला',
    ar: 'التالي'
  },
  'training.mood_title': {
    ja: '今の気分はどうですか？',
    en: 'How are you feeling now?',
    zh: '你现在感觉如何？',
    ko: '지금 기분이 어떠세요?',
    es: '¿Cómo te sientes ahora?',
    fr: 'Comment vous sentez-vous maintenant ?',
    de: 'Wie fühlst du dich jetzt?',
    hi: 'अब आप कैसा महसूस कर रहे हैं?',
    ar: 'كيف تشعر الان؟'
  },
  'training.mood_very_good': {
    ja: 'とても良い',
    en: 'Very Good',
    zh: '非常好',
    ko: '아주 좋음',
    es: 'Muy Bien',
    fr: 'Très Bien',
    de: 'Sehr Gut',
    hi: 'बहुत अच्छा',
    ar: 'جيد جدا'
  },
  'training.mood_very_bad': {
    ja: 'とても悪い',
    en: 'Very Bad',
    zh: '很差',
    ko: '아주 나쁨',
    es: 'Muy Mal',
    fr: 'Très Mauvais',
    de: 'Sehr Schlecht',
    hi: 'बहुत खराब',
    ar: 'سيئ جدا'
  },
  'training.gratitude_label': {
    ja: '今日の体調や思ったこと',
    en: 'How you felt and what you thought today',
    zh: '今天的感觉和想法',
    ko: '오늘의 컨디션과 생각',
    es: 'Cómo te sentiste y qué pensaste hoy',
    fr: 'Comment vous vous êtes senti et ce que vous avez pensé aujourd\'hui',
    de: 'Wie du dich gefühlt und was du heute gedacht hast',
    hi: 'आज आप कैसा महसूस कर रहे थे और क्या सोच रहे थे',
    ar: 'كيف شعرت وما فكرت فيه اليوم'
  },
  'training.gratitude_placeholder': {
    ja: '今日の体調や思ったことを書いてください...',
    en: 'Write how you felt and what you thought today...',
    zh: '写下今天的感觉和想法...',
    ko: '오늘의 컨디션과 생각을 써주세요...',
    es: 'Escribe cómo te sentiste y qué pensaste hoy...',
    fr: 'Écrivez comment vous vous êtes senti et ce que vous avez pensé aujourd\'hui...',
    de: 'Schreibe, wie du dich gefühlt und was du heute gedacht hast...',
    hi: 'आज आप कैसा महसूस कर रहे थे और क्या सोच रहे थे, वह लिखें...',
    ar: 'اكتب كيف شعرت وما فكرت فيه اليوم...'
  },
  'training.question_title': {
    ja: '振り返り',
    en: 'Reflection',
    zh: '反思',
    ko: '회고',
    es: 'Reflexión',
    fr: 'Réflexion',
    de: 'Reflexion',
    hi: 'चिंतन',
    ar: 'تأمل'
  },
  'training.final_complete_title': {
    ja: 'トレーニング完了！',
    en: 'Training Complete!',
    zh: '训练完成！',
    ko: '훈련 완료!',
    es: '¡Entrenamiento Completado!',
    fr: 'Entraînement Terminé !',
    de: 'Training Abgeschlossen!',
    hi: 'प्रशिक्षण पूर्ण!',
    ar: 'اكتمل التدريب!'
  },
  'training.record_saved': {
    ja: '記録が保存されました',
    en: 'Record saved',
    zh: '记录已保存',
    ko: '기록이 저장되었습니다',
    es: 'Registro guardado',
    fr: 'Enregistrement sauvegardé',
    de: 'Aufzeichnung gespeichert',
    hi: 'रिकॉर्ड सहेजा गया',
    ar: 'تم حفظ السجل'
  },
  'settings.title': {
    ja: '設定',
    en: 'Settings',
    zh: '设置',
    ko: '설정',
    es: 'Ajustes',
    fr: 'Paramètres',
    de: 'Einstellungen',
    hi: 'सेटिंग्स',
    ar: 'الإعدادات'
  },
  'settings.app_settings': {
    ja: 'アプリ設定',
    en: 'App Settings',
    zh: '应用设置',
    ko: '앱 설정',
    es: 'Configuración de la aplicación',
    fr: 'Paramètres de l\'application',
    de: 'App-Einstellungen',
    hi: 'ऐप सेटिंग्स',
    ar: 'إعدادات التطبيق'
  },
  'settings.add_to_homescreen': {
    ja: 'ホーム画面に追加',
    en: 'Add to Home Screen',
    zh: '添加到主屏幕',
    ko: '홈 화면에 추가',
    es: 'Añadir a la pantalla de inicio',
    fr: 'Ajouter à l\'écran d\'accueil',
    de: 'Zum Startbildschirm hinzufügen',
    hi: 'होम स्क्रीन में जोड़ें',
    ar: 'إضافة إلى الشاشة الرئيسية'
  },
  'settings.add_to_homescreen_description_installable': {
    ja: 'スマホやデスクトップのホーム画面にアプリを追加できます',
    en: 'You can add the app to your home screen on your phone or desktop',
    zh: '您可以将应用程序添加到手机或桌面的主屏幕',
    ko: '휴대폰이나 데스크톱의 홈 화면에 앱을 추가할 수 있습니다',
    es: 'Puede agregar la aplicación a la pantalla de inicio de su teléfono o escritorio',
    fr: 'Vous pouvez ajouter l\'application à votre écran d\'accueil sur votre téléphone ou votre bureau',
    de: 'Sie können die App zu Ihrem Startbildschirm auf Ihrem Handy oder Desktop hinzufügen',
    hi: 'आप ऐप को अपने फोन या डेस्कटॉप पर अपनी होम स्क्रीन पर जोड़ सकते हैं',
    ar: 'يمكنك إضافة التطبيق إلى شاشتك الرئيسية على هاتفك أو سطح المكتب'
  },
  'settings.add_to_homescreen_description_installed': {
    ja: '既にホーム画面に追加済みです',
    en: 'Already added to home screen',
    zh: '已添加到主屏幕',
    ko: '이미 홈 화면에 추가되었습니다',
    es: 'Ya se ha añadido a la pantalla de inicio',
    fr: 'Déjà ajouté à l\'écran d\'accueil',
    de: 'Bereits zum Startbildschirm hinzugefügt',
    hi: 'होम स्क्रीन में पहले से ही जोड़ा गया है',
    ar: 'تمت الإضافة بالفعل إلى الشاشة الرئيسية'
  },
  'settings.add_to_homescreen_description_unavailable': {
    ja: 'この機能は現在お使いの環境では利用できません',
    en: 'This feature is not available in your current environment',
    zh: '此功能在您当前的环境中不可用',
    ko: '이 기능은 현재 환경에서 사용할 수 없습니다',
    es: 'Esta función no está disponible en su entorno actual',
    fr: 'Cette fonctionnalité n\'est pas disponible dans votre environnement actuel',
    de: 'Diese Funktion ist in Ihrer aktuellen Umgebung nicht verfügbar',
    hi: 'यह सुविधा आपके वर्तमान वातावरण में उपलब्ध नहीं है',
    ar: 'هذه الميزة غير متوفرة في بيئتك الحالية'
  },
  'settings.profile': {
    ja: 'プロフィール',
    en: 'Profile',
    zh: '个人资料',
    ko: '프로필',
    es: 'Perfil',
    fr: 'Profil',
    de: 'Profil',
    hi: 'प्रोफाइल',
    ar: 'الملف الشخصي'
  },
  'settings.your_name': {
    ja: 'あなたの名前',
    en: 'Your Name',
    zh: '你的名字',
    ko: '당신의 이름',
    es: 'Tu Nombre',
    fr: 'Votre Nom',
    de: 'Dein Name',
    hi: 'आपका नाम',
    ar: 'اسمك'
  },
  'settings.enter_your_name': {
    ja: 'お名前を入力してください',
    en: 'Please enter your name',
    zh: '请输入您的姓名',
    ko: '이름을 입력하세요',
    es: 'Por favor, introduzca su nombre',
    fr: 'S\'il vous plaît entrez votre nom',
    de: 'Bitte geben Sie Ihren Namen ein',
    hi: 'कृपया अपना नाम दर्ज करें',
    ar: 'الرجاء إدخال اسمك'
  },
  'settings.rabbit_name': {
    ja: 'うさぎの名前',
    en: 'Rabbit\'s Name',
    zh: '兔子的名字',
    ko: '토끼의 이름',
    es: 'Nombre del Conejo',
    fr: 'Nom du Lapin',
    de: 'Name des Kaninchens',
    hi: 'खरगोश का नाम',
    ar: 'اسم الأرنب'
  },
  'settings.enter_rabbit_name': {
    ja: 'うさぎの名前を入力してください',
    en: 'Please enter the rabbit\'s name',
    zh: '请输入兔子的名字',
    ko: '토끼의 이름을 입력하세요',
    es: 'Por favor, introduzca el nombre del conejo',
    fr: 'Veuillez saisir le nom du lapin',
    de: 'Bitte geben Sie den Namen des Kaninchens ein',
    hi: 'कृपया खरगोश का नाम दर्ज करें',
    ar: 'الرجاء إدخال اسم الأرنب'
  },
  'settings.notifications': {
    ja: '通知設定',
    en: 'Notification Settings',
    zh: '通知设置',
    ko: '알림 설정',
    es: 'Configuración de Notificaciones',
    fr: 'Paramètres de Notification',
    de: 'Benachrichtigungseinstellungen',
    hi: 'अधिसूचना सेटिंग्स',
    ar: 'إعدادات الإشعار'
  },
  'settings.enable_notifications': {
    ja: '通知を有効にする',
    en: 'Enable Notifications',
    zh: '启用通知',
    ko: '알림 활성화',
    es: 'Habilitar Notificaciones',
    fr: 'Activer les Notifications',
    de: 'Benachrichtigungen aktivieren',
    hi: 'सूचनाएं सक्षम करें',
    ar: 'تفعيل الإشعارات'
  },
  'settings.bedtime': {
    ja: '就寝時刻',
    en: 'Bedtime',
    zh: '就寝时间',
    ko: '취침 시간',
    es: 'Hora de Dormir',
    fr: 'Heure du Coucher',
    de: 'Schlafenszeit',
    hi: 'सोने का समय',
    ar: 'وقت النوم'
  },
  'settings.reset_app': {
    ja: 'アプリのリセット',
    en: 'Reset App',
    zh: '重置应用',
    ko: '앱 초기화',
    es: 'Restablecer Aplicación',
    fr: 'Réinitialiser l\'application',
    de: 'App zurücksetzen',
    hi: 'ऐप रीसेट करें',
    ar: 'إعادة تعيين التطبيق'
  },
  'settings.reset_description': {
    ja: 'すべてのデータを削除して、初期状態に戻します。この操作は取り消せません。',
    en: 'This will delete all data and reset the app to its initial state. This action cannot be undone.',
    zh: '这将删除所有数据并将应用程序重置为初始状态。此操作无法撤消。',
    ko: '모든 데이터를 삭제하고 앱을 초기 상태로 재설정합니다. 이 작업은 취소할 수 없습니다.',
    es: 'Esto eliminará todos los datos y restablecerá la aplicación a su estado inicial. Esta acción no se puede deshacer.',
    fr: 'Cela supprimera toutes les données et réinitialisera l\'application à son état initial. Cette action ne peut pas être annulée.',
    de: 'Dadurch werden alle Daten gelöscht und die App auf den Anfangszustand zurückgesetzt. Diese Aktion kann nicht rückgängig gemacht werden.',
    hi: 'यह सभी डेटा को हटा देगा और ऐप को उसकी प्रारंभिक स्थिति में रीसेट कर देगा। यह क्रिया पूर्ववत नहीं की जा सकती।',
    ar: 'سيؤدي هذا إلى حذف جميع البيانات وإعادة ضبط التطبيق إلى حالته الأولية. لا يمكن التراجع عن هذا الإجراء.'
  },
  'settings.reset_button': {
    ja: 'アプリをリセット',
    en: 'Reset App',
    zh: '重置应用',
    ko: '앱 초기화',
    es: 'Restablecer Aplicación',
    fr: 'Réinitialiser l\'application',
    de: 'App zurücksetzen',
    hi: 'ऐप रीसेट करें',
    ar: 'إعادة تعيين التطبيق'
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
    ar: 'TE・A・TE هو شريكك في الصحة النفسية بالذكاء الاصطناعي الذي يقف بجانبك. يدعم الرعاية الذاتية النفسية من خلال السجلات اليومية والمحادثات وتمارين التنفس.'
  },
  "log.panic.force": { "ja": "強さ", "en": "Force", "zh": "强度", "ko": "강도", "es": "Fuerza", "fr": "Force", "de": "Stärke", "hi": "शक्ति", "ar": "قوة" },
  "log.panic.medication": { "ja": "服薬", "en": "Medication", "zh": "药物", "ko": "약물", "es": "Medicación", "fr": "Médicament", "de": "Medikamente", "hi": "दवा", "ar": "دواء" },
  "log.panic.recovery_time": { "ja": "回復時間", "en": "Recovery Time", "zh": "恢复时间", "ko": "회복 시간", "es": "Tiempo de Recuperación", "fr": "Temps de Récupération", "de": "Erholungszeit", "hi": "स्वस्थ होने में समय", "ar": "وقت الشفاء" },
  "log.panic.minutes": { "ja": "分", "en": "min", "zh": "分钟", "ko": "분", "es": "min", "fr": "min", "de": "min", "hi": "मिनट", "ar": "دقيقة" },
  "settings.app_description": { "ja": "ウェルネス・メンタルヘルス支援アプリ", "en": "Wellness & Mental Health Support App", "zh": "健康与心理健康支持应用", "ko": "웰니스 및 정신 건강 지원 앱", "es": "Aplicación de apoyo para el bienestar y la salud mental", "fr": "Application de soutien au bien-être et à la santé mentale", "de": "App zur Unterstützung von Wellness und psychischer Gesundheit", "hi": "वेलनेस और मानसिक स्वास्थ्य सहायता ऐप", "ar": "تطبيق دعم العافية والصحة النفسية" },
  "settings.app_version": { "ja": "バージョン {version}", "en": "Version {version}", "zh": "版本 {version}", "ko": "버전 {version}", "es": "Versión {version}", "fr": "Version {version}", "de": "Version {version}", "hi": "संस्करण {version}", "ar": "إصدار {version}" },
  "settings.auth_method": { "ja": "認証方法", "en": "Auth Method", "zh": "认证方式", "ko": "인증 방법", "es": "Método de Autenticación", "fr": "Méthode d'authentification", "de": "Authentifizierungsmethode", "hi": "प्रमाणीकरण विधि", "ar": "طريقة المصادقة" },
  "settings.user_id": { "ja": "ユーザーID", "en": "User ID", "zh": "用户ID", "ko": "사용자 ID", "es": "ID de Usuario", "fr": "ID utilisateur", "de": "Benutzer-ID", "hi": "उपयोगकर्ता आईडी", "ar": "معرف المستخدم" },
  "settings.auth_google": { "ja": "Google", "en": "Google", "zh": "谷歌", "ko": "Google", "es": "Google", "fr": "Google", "de": "Google", "hi": "Google", "ar": "جوجل" },
  "settings.auth_guest": { "ja": "ゲスト", "en": "Guest", "zh": "访客", "ko": "게스트", "es": "Invitado", "fr": "Invité", "de": "Gast", "hi": "अतिथि", "ar": "ضيف" },
  "log.graph_tab": { "ja": "グラフ", "en": "Graph", "zh": "图表", "ko": "그래프", "es": "Gráfico", "fr": "Graphique", "de": "Grafik", "hi": "ग्राफ़", "ar": "رسم بياني" },
  "log.list_tab": { "ja": "リスト", "en": "List", "zh": "列表", "ko": "목록", "es": "Lista", "fr": "Liste", "de": "Liste", "hi": "सूची", "ar": "قائمة" },
  "log.stats.streak": { "ja": "連続日数", "en": "Streak", "zh": "连续天数", "ko": "연속 일수", "es": "Racha", "fr": "Série", "de": "Serie", "hi": "लगातार दिन", "ar": "سلسلة متتالية" },
  "log.list.mood": { "ja": "気分", "en": "Mood", "zh": "心情", "ko": "기분", "es": "Estado de ánimo", "fr": "Humeur", "de": "Stimmung", "hi": "मनोदशा", "ar": "المزاج" },
  "log.duration.30": { "ja": "30日", "en": "30 days", "zh": "30天", "ko": "30일", "es": "30 días", "fr": "30 jours", "de": "30 Tage", "hi": "30 दिन", "ar": "30 يوم" },
  "log.duration.90": { "ja": "90日", "en": "90 days", "zh": "90天", "ko": "90일", "es": "90 días", "fr": "90 jours", "de": "90 Tage", "hi": "90 दिन", "ar": "90 يوم" },
  "log.duration.all": { "ja": "すべて", "en": "All", "zh": "全部", "ko": "전체", "es": "Todo", "fr": "Tout", "de": "Alle", "hi": "सभी", "ar": "الكل" },
  "log.login_prompt": { "ja": "ログインすると、より詳細な記録を確認できます", "en": "Login to view more detailed records", "zh": "登录以查看更详细的记录", "ko": "더 자세한 기록을 보려면 로그인하세요", "es": "Inicia sesión para ver registros más detallados", "fr": "Connectez-vous pour voir des enregistrements plus détaillés", "de": "Melden Sie sich an, um detailliertere Aufzeichnungen zu sehen", "hi": "अधिक विस्तृत रिकॉर्ड देखने के लिए लॉगिन करें", "ar": "سجل الدخول لعرض سجلات أكثر تفصيلاً" },
  "log.average_mood": { "ja": "平均気分", "en": "Average Mood", "zh": "平均心情", "ko": "평균 기분", "es": "Estado de ánimo promedio", "fr": "Humeur moyenne", "de": "Durchschnittliche Stimmung", "hi": "औसत मनोदशा", "ar": "المزاج المتوسط" },
  "log.streak_days": { "ja": "連続日数", "en": "Streak Days", "zh": "连续天数", "ko": "연속 일수", "es": "Días consecutivos", "fr": "Jours consécutifs", "de": "Aufeinanderfolgende Tage", "hi": "लगातार दिन", "ar": "أيام متتالية" },
  "log.training": { "ja": "トレーニング", "en": "Training", "zh": "训练", "ko": "트레이닝", "es": "Entrenamiento", "fr": "Entraînement", "de": "Training", "hi": "प्रशिक्षण", "ar": "تدريب" },
  "log.mood_chart_title": { "ja": "気分のグラフ", "en": "Mood Chart", "zh": "心情图表", "ko": "기분 차트", "es": "Gráfico de Estado de Ánimo", "fr": "Graphique d'humeur", "de": "Stimmungsdiagramm", "hi": "मूड चार्ट", "ar": "مخطط المزاج" },
  "log.no_data": { "ja": "記録がありません", "en": "No records found", "zh": "没有找到记录", "ko": "기록이 없습니다", "es": "No se encontraron registros", "fr": "Aucun enregistrement trouvé", "de": "Keine Aufzeichnungen gefunden", "hi": "कोई रिकॉर्ड नहीं मिला", "ar": "لم يتم العثور على سجلات" },
  'training.question1': {
    ja: '今日、どんな小さなことでも感謝できることを見つけられましたか？',
    en: 'Did you find anything to be grateful for today, no matter how small?',
    zh: '今天你有没有发现任何小事让你感激？',
    ko: '오늘 작은 일이라도 감사할 수 있는 것을 찾았나요?',
    es: '¿Te has dado cuenta de algo pequeño que te ha hecho agradecido hoy, sin importar lo pequeño que sea?',
    fr: 'Avez-vous trouvé quelque chose de minuscule qui vous a fait du bien aujourd\'hui, peu importe la petite chose ?',
    de: 'Hast du heute etwas ganz Kleinartiges entdeckt, das dich zum Dankbarmachen veranlasst hat, egal wie klein es auch sein mag?',
    hi: 'क्या आज आपने कुछ छोटी बात भी जो आपको आभारी होने को बचाने के लिए देखा है, चाहे वो कितनी छोटी भी हो?',
    ar: 'هل أنت قد وجدت شيئاً صغيراً يجعلك ممتناً له اليوم، سواء كان صغيراً أم لا؟'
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
  'calm.title': {
    ja: 'カームモード',
    en: 'Calm Mode',
    zh: '冷静模式',
    ko: '차분한 모드',
    es: 'Modo Calma',
    fr: 'Mode Calme',
    de: 'Ruhiger Modus',
    hi: 'शांत मोड',
    ar: 'وضع الهدوء'
  }
};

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
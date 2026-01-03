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
  setLanguage: () => { },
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
  // 初回セットアップ画面用の翻訳
  'first_time.no_data': {
    ja: 'データがありません',
    en: 'No data available',
    zh: '没有数据',
    ko: '데이터가 없습니다',
    es: 'No hay datos disponibles',
    fr: 'Aucune donnée disponible',
    de: 'Keine Daten verfügbar',
    hi: 'कोई डेटा उपलब्ध नहीं',
    ar: 'لا توجد بيانات متاحة'
  },
  'first_time.welcome_message': {
    ja: '初めて利用いただくようですね！\nまずは設定から始めましょう。',
    en: 'It seems like this is your first time!\nLet\'s start with the setup.',
    zh: '看起来这是您第一次使用！\n让我们从设置开始。',
    ko: '처음 이용하시는 것 같네요!\n설정부터 시작해봅시다.',
    es: '¡Parece que es tu primera vez!\nComencemos con la configuración.',
    fr: 'Il semble que ce soit votre première fois !\nCommençons par la configuration.',
    de: 'Es scheint, als wäre dies dein erstes Mal!\nLass uns mit der Einrichtung beginnen.',
    hi: 'लगता है यह आपकी पहली बार है!\nआइए सेटअप से शुरू करते हैं।',
    ar: 'يبدو أن هذه هي المرة الأولى لك!\nلنبدأ بالإعداد.'
  },
  'first_time.start_button': {
    ja: 'はじめてください',
    en: 'Get Started',
    zh: '开始使用',
    ko: '시작하기',
    es: 'Comenzar',
    fr: 'Commencer',
    de: 'Loslegen',
    hi: 'शुरू करें',
    ar: 'ابدأ'
  },
  'first_time.start_description': {
    ja: '名前設定とアプリの使い方をご案内します',
    en: 'We\'ll guide you through name setup and app usage',
    zh: '我们将指导您进行姓名设置和应用程序使用',
    ko: '이름 설정과 앱 사용법을 안내해드립니다',
    es: 'Te guiaremos a través de la configuración del nombre y el uso de la aplicación',
    fr: 'Nous vous guiderons dans la configuration du nom et l\'utilisation de l\'application',
    de: 'Wir führen Sie durch die Namenseinrichtung und App-Nutzung',
    hi: 'हम आपको नाम सेटअप और ऐप उपयोग के माध्यम से मार्गदर्शन करेंगे',
    ar: 'سنوجهك عبر إعداد الاسم واستخدام التطبيق'
  },
  // アカウント削除関連のエラーメッセージ
  'error.no_user_found': {
    ja: 'ユーザーが見つかりません。ログインしてください。',
    en: 'User not found. Please log in.',
    zh: '未找到用户。请登录。',
    ko: '사용자를 찾을 수 없습니다. 로그인해주세요.',
    es: 'Usuario no encontrado. Por favor, inicie sesión.',
    fr: 'Utilisateur non trouvé. Veuillez vous connecter.',
    de: 'Benutzer nicht gefunden. Bitte melden Sie sich an.',
    hi: 'उपयोगकर्ता नहीं मिला। कृपया लॉग इन करें।',
    ar: 'المستخدم غير موجود. يرجى تسجيل الدخول.'
  },
  'error.deletion_failed': {
    ja: '削除に失敗しました',
    en: 'Deletion failed',
    zh: '删除失败',
    ko: '삭제에 실패했습니다',
    es: 'Error al eliminar',
    fr: 'Échec de la suppression',
    de: 'Löschen fehlgeschlagen',
    hi: 'हटाना विफल',
    ar: 'فشل في الحذف'
  },
  'error.deletion_process_error': {
    ja: '削除処理でエラーが発生しました',
    en: 'An error occurred during the deletion process',
    zh: '删除过程中发生错误',
    ko: '삭제 처리 중 오류가 발생했습니다',
    es: 'Se produjo un error durante el proceso de eliminación',
    fr: 'Une erreur s\'est produite lors du processus de suppression',
    de: 'Während des Löschvorgangs ist ein Fehler aufgetreten',
    hi: 'हटाने की प्रक्रिया के दौरान एक त्रुटि हुई',
    ar: 'حدث خطأ أثناء عملية الحذف'
  },
  'error.account_deletion_failed': {
    ja: 'アカウント削除に失敗しました',
    en: 'Account deletion failed',
    zh: '账户删除失败',
    ko: '계정 삭제에 실패했습니다',
    es: 'Error al eliminar la cuenta',
    fr: 'Échec de la suppression du compte',
    de: 'Kontolöschung fehlgeschlagen',
    hi: 'खाता हटाना विफल',
    ar: 'فشل في حذف الحساب'
  },
  // 設定ページのアカウント削除関連メッセージ
  'settings.delete_account_warning': {
    ja: '⚠️ 警告: アカウントを削除すると、すべてのデータが永久に失われます。\n\n本当にアカウントを削除しますか？',
    en: '⚠️ Warning: Deleting your account will permanently lose all data.\n\nDo you really want to delete your account?',
    zh: '⚠️ 警告：删除您的账户将永久丢失所有数据。\n\n您真的要删除您的账户吗？',
    ko: '⚠️ 경고: 계정을 삭제하면 모든 데이터가 영구적으로 손실됩니다.\n\n정말로 계정을 삭제하시겠습니까？',
    es: '⚠️ Advertencia: Eliminar tu cuenta perderá permanentemente todos los datos.\n\n¿Realmente quieres eliminar tu cuenta?',
    fr: '⚠️ Avertissement : Supprimer votre compte perdra définitivement toutes les données.\n\nVoulez-vous vraiment supprimer votre compte ?',
    de: '⚠️ Warnung: Das Löschen Ihres Kontos führt zum permanenten Verlust aller Daten.\n\nMöchten Sie Ihr Konto wirklich löschen?',
    hi: '⚠️ चेतावनी: आपका खाता हटाने से सभी डेटा स्थायी रूप से खो जाएगा।\n\nक्या आप वास्तव में अपना खाता हटाना चाहते हैं?',
    ar: '⚠️ تحذير: حذف حسابك سيفقد جميع البيانات نهائياً.\n\nهل تريد حقاً حذف حسابك؟'
  },
  'settings.delete_account_final_confirm': {
    ja: '最終確認: この操作は取り消せません。\n\n• すべての気分記録\n• すべての呼吸セッション\n• すべてのチャット履歴\n• プロフィール情報\n\nが完全に削除されます。\n\n本当に削除しますか？',
    en: 'Final confirmation: This operation cannot be undone.\n\n• All mood records\n• All breathing sessions\n• All chat history\n• Profile information\n\nwill be completely deleted.\n\nDo you really want to delete?',
    zh: '最终确认：此操作无法撤销。\n\n• 所有心情记录\n• 所有呼吸会话\n• 所有聊天历史\n• 个人资料信息\n\n将被完全删除。\n\n您真的要删除吗？',
    ko: '최종 확인: 이 작업은 취소할 수 없습니다.\n\n• 모든 기분 기록\n• 모든 호흡 세션\n• 모든 채팅 기록\n• 프로필 정보\n\n가 완전히 삭제됩니다.\n\n정말로 삭제하시겠습니까？',
    es: 'Confirmación final: Esta operación no se puede deshacer.\n\n• Todos los registros de estado de ánimo\n• Todas las sesiones de respiración\n• Todo el historial de chat\n• Información del perfil\n\nserán eliminados completamente.\n\n¿Realmente quieres eliminar?',
    fr: 'Confirmation finale : Cette opération ne peut pas être annulée.\n\n• Tous les enregistrements d\'humeur\n• Toutes les sessions de respiration\n• Tout l\'historique de chat\n• Informations de profil\n\nseront complètement supprimés.\n\nVoulez-vous vraiment supprimer ?',
    de: 'Endgültige Bestätigung: Diese Operation kann nicht rückgängig gemacht werden.\n\n• Alle Stimmungsaufzeichnungen\n• Alle Atemsitzungen\n• Alle Chat-Verläufe\n• Profilinformationen\n\nwerden vollständig gelöscht.\n\nMöchten Sie wirklich löschen?',
    hi: 'अंतिम पुष्टि: यह ऑपरेशन पूर्ववत नहीं किया जा सकता।\n\n• सभी मूड रिकॉर्ड\n• सभी सांस लेने के सत्र\n• सभी चैट इतिहास\n• प्रोफ़ाइल जानकारी\n\nपूरी तरह से हटा दिए जाएंगे।\n\nक्या आप वास्तव में हटाना चाहते हैं?',
    ar: 'التأكيد النهائي: لا يمكن التراجع عن هذه العملية.\n\n• جميع سجلات المزاج\n• جميع جلسات التنفس\n• جميع تاريخ المحادثة\n• معلومات الملف الشخصي\n\nسيتم حذفها نهائياً.\n\nهل تريد حقاً الحذف؟'
  },
  'settings.delete_account_success': {
    ja: '✅ アカウントが正常に削除されました。TEATEをご利用いただき、ありがとうございました。',
    en: '✅ Account has been successfully deleted. Thank you for using TEATE.',
    zh: '✅ 账户已成功删除。感谢您使用TEATE。',
    ko: '✅ 계정이 성공적으로 삭제되었습니다. TEATE를 이용해 주셔서 감사합니다.',
    es: '✅ La cuenta ha sido eliminada exitosamente. Gracias por usar TEATE.',
    fr: '✅ Le compte a été supprimé avec succès. Merci d\'avoir utilisé TEATE.',
    de: '✅ Das Konto wurde erfolgreich gelöscht. Vielen Dank für die Nutzung von TEATE.',
    hi: '✅ खाता सफलतापूर्वक हटा दिया गया है। TEATE का उपयोग करने के लिए धन्यवाद।',
    ar: '✅ تم حذف الحساب بنجاح. شكراً لاستخدام TEATE.'
  },
  'settings.delete_account_failed': {
    ja: '❌ アカウントの削除に失敗しました。しばらく後にもう一度お試しください。',
    en: '❌ Failed to delete account. Please try again later.',
    zh: '❌ 删除账户失败。请稍后再试。',
    ko: '❌ 계정 삭제에 실패했습니다. 나중에 다시 시도해주세요.',
    es: '❌ Error al eliminar la cuenta. Por favor, inténtelo de nuevo más tarde.',
    fr: '❌ Échec de la suppression du compte. Veuillez réessayer plus tard.',
    de: '❌ Kontolöschung fehlgeschlagen. Bitte versuchen Sie es später erneut.',
    hi: '❌ खाता हटाने में विफल। कृपया बाद में पुनः प्रयास करें।',
    ar: '❌ فشل في حذف الحساب. يرجى المحاولة مرة أخرى لاحقاً.'
  },
  'settings.delete_account_error': {
    ja: '❌ アカウントの削除中にエラーが発生しました。',
    en: '❌ An error occurred while deleting the account.',
    zh: '❌ 删除账户时发生错误。',
    ko: '❌ 계정 삭제 중 오류가 발생했습니다.',
    es: '❌ Ocurrió un error al eliminar la cuenta.',
    fr: '❌ Une erreur s\'est produite lors de la suppression du compte.',
    de: '❌ Beim Löschen des Kontos ist ein Fehler aufgetreten.',
    hi: '❌ खाता हटाते समय एक त्रुटि हुई।',
    ar: '❌ حدث خطأ أثناء حذف الحساب.'
  },
  // 設定ページのUI関連翻訳
  'settings.account_management': {
    ja: 'アカウント管理',
    en: 'Account Management',
    zh: '账户管理',
    ko: '계정 관리',
    es: 'Gestión de Cuenta',
    fr: 'Gestion du Compte',
    de: 'Kontoverwaltung',
    hi: 'खाता प्रबंधन',
    ar: 'إدارة الحساب'
  },
  'settings.delete_account_button': {
    ja: '⚠️ アカウント削除',
    en: '⚠️ Delete Account',
    zh: '⚠️ 删除账户',
    ko: '⚠️ 계정 삭제',
    es: '⚠️ Eliminar Cuenta',
    fr: '⚠️ Supprimer le Compte',
    de: '⚠️ Konto Löschen',
    hi: '⚠️ खाता हटाएं',
    ar: '⚠️ حذف الحساب'
  },
  'settings.reset_all_data': {
    ja: '全データをリセット',
    en: 'Reset All Data',
    zh: '重置所有数据',
    ko: '모든 데이터 초기화',
    es: 'Restablecer todos los datos',
    fr: 'Réinitialiser toutes les données',
    de: 'Alle Daten zurücksetzen',
    hi: 'सभी डेटा रीसेट करें',
    ar: 'إعادة تعيين جميع البيانات'
  },
  'settings.delete_account_description': {
    ja: '⚠️ 警告: この操作は取り消せません。すべてのデータが永久に削除されます。',
    en: '⚠️ Warning: This operation cannot be undone. All data will be permanently deleted.',
    zh: '⚠️ 警告：此操作无法撤销。所有数据将被永久删除。',
    ko: '⚠️ 경고: 이 작업은 취소할 수 없습니다. 모든 데이터가 영구적으로 삭제됩니다.',
    es: '⚠️ Advertencia: Esta operación no se puede deshacer. Todos los datos serán eliminados permanentemente.',
    fr: '⚠️ Avertissement : Cette opération ne peut pas être annulée. Toutes les données seront supprimées définitivement.',
    de: '⚠️ Warnung: Diese Operation kann nicht rückgängig gemacht werden. Alle Daten werden dauerhaft gelöscht.',
    hi: '⚠️ चेतावनी: यह ऑपरेशन पूर्ववत नहीं किया जा सकता। सभी डेटा स्थायी रूप से हटा दिया जाएगा।',
    ar: '⚠️ تحذير: لا يمكن التراجع عن هذه العملية. سيتم حذف جميع البيانات نهائياً.'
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
    es: 'Completar',
    fr: 'Terminer',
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
  'home.auth_success_returning': {
    ja: 'ログイン成功！データが引き継がれました',
    en: 'Login successful! Your data has been transferred',
    zh: '登录成功！您的数据已转移',
    ko: '로그인 성공! 데이터가 이어받기되었습니다',
    es: '¡Inicio de sesión exitoso! Sus datos han sido transferidos',
    fr: 'Connexion réussie ! Vos données ont été transférées',
    de: 'Anmeldung erfolgreich! Ihre Daten wurden übertragen',
    hi: 'लॉगिन सफल! आपका डेटा स्थानांतरित किया गया है',
    ar: 'تسجيل الدخول ناجح! تم نقل بياناتك'
  },
  'home.auth_success_new': {
    ja: 'ログイン成功！アカウントが作成されました',
    en: 'Login successful! Account has been created',
    zh: '登录成功！账户已创建',
    ko: '로그인 성공! 계정이 생성되었습니다',
    es: '¡Inicio de sesión exitoso! La cuenta ha sido creada',
    fr: 'Connexion réussie ! Le compte a été créé',
    de: 'Anmeldung erfolgreich! Konto wurde erstellt',
    hi: 'लॉगिन सफल! खाता बनाया गया है',
    ar: 'تسجيل الدخول ناجح! تم إنشاء الحساب'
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
  'header.profile': {
    ja: 'プロフィール',
    en: 'Profile',
    zh: '个人资料',
    ko: '프로필',
    es: 'Perfil',
    fr: 'Profil',
    de: 'Profil',
    hi: 'प्रोफ़ाइल',
    ar: 'الملف الشخصي'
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
  'header.logout_guest': {
    ja: 'ゲスト終了',
    en: 'End Guest Session',
    zh: '结束访客',
    ko: '게스트 종료',
    es: 'Finalizar invitado',
    fr: 'Fin de l\'invité',
    de: 'Gast beenden',
    hi: 'गेस्ट समाप्त करें',
    ar: 'إنهاء الضيف'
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
  'settings.execute': {
    ja: '実行',
    en: 'Execute',
    zh: '执行',
    ko: '실행',
    es: 'Ejecutar',
    fr: 'Exécuter',
    de: 'Ausführen',
    hi: 'निष्पादित करें',
    ar: 'نفذ'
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
  'training.question_warm_heart': {
    en: 'Was there even a little moment today when your heart felt warm?',
    ja: '今日、心が"少しでも"あたたかくなる瞬間がありましたか？',
    zh: '今天，你的心有没有哪怕一点点感到温暖的时刻？',
    ko: '오늘, 마음이 "조금이라도" 따뜻해지는 순간이 있었나요?',
    es: '¿Hubo algún momento hoy, aunque fuera pequeño, en el que tu corazón se sintiera cálido?',
    fr: 'Y a-t-il eu aujourd\'hui, ne serait-ce qu\'un petit moment, où votre cœur s\'est senti chaleureux ?',
    de: 'Gab es heute, auch nur einen kleinen Moment, in dem dein Herz sich warm anfühlte?',
    hi: 'क्या आज कोई ऐसा क्षण था, भले ही थोड़ा सा, जब आपका दिल गर्म महसूस हुआ?',
    ar: 'هل كانت هناك لحظة اليوم، حتى لو كانت صغيرة، شعرت فيها قلبك بالدفء؟'
  },
  'training.question_rested': {
    en: 'Were you able to rest slowly?',
    ja: 'ゆっくり休めた時はありましたか？',
    zh: '你有时间慢慢休息吗？',
    ko: '천천히 쉴 수 있는 시간이 있었나요?',
    es: '¿Tuviste tiempo para descansar con calma?',
    fr: 'Avez-vous eu le temps de vous reposer tranquillement ?',
    de: 'Hattest du Zeit, dich langsam auszuruhen?',
    hi: 'क्या आपके पास धीरे-धीरे आराम करने का समय था?',
    ar: 'هل كان لديك وقت للراحة ببطء؟'
  },
  'training.question_challenged_new': {
    en: 'Were you able to work on something you\'re not good at, even a little?',
    ja: '苦手なことに少しだけ取り組めましたか？',
    zh: '你有没有尝试做一些你不擅长的事情，哪怕只是一点点？',
    ko: '서툰 일에 조금이라도 도전해볼 수 있었나요?',
    es: '¿Pudiste trabajar en algo en lo que no eres bueno, aunque fuera un poco?',
    fr: 'Avez-vous pu travailler sur quelque chose pour lequel vous n\'êtes pas doué, même un peu ?',
    de: 'Konntest du an etwas arbeiten, worin du nicht gut bist, auch wenn es nur ein bisschen war?',
    hi: 'क्या आप कुछ ऐसा कर पाए जिसमें आप अच्छे नहीं हैं, भले ही थोड़ा सा?',
    ar: 'هل تمكنت من العمل على شيء لست جيداً فيه، حتى لو كان قليلاً؟'
  },
  'training.question_fun_exciting': {
    en: 'Were there moments when you felt "fun" or "interesting"?',
    ja: '"楽しい""おもしろい"と感じる瞬間はありましたか？',
    zh: '有没有让你感到"有趣"或"好玩"的时刻？',
    ko: '"재미있고" "흥미롭다"고 느낀 순간이 있었나요?',
    es: '¿Hubo momentos en los que sentiste "divertido" o "interesante"?',
    fr: 'Y a-t-il eu des moments où vous vous êtes senti "amusant" ou "intéressant" ?',
    de: 'Gab es Momente, in denen du dich "lustig" oder "interessant" gefühlt hast?',
    hi: 'क्या ऐसे क्षण थे जब आपको "मज़ेदार" या "दिलचस्प" लगा?',
    ar: 'هل كانت هناك لحظات شعرت فيها بـ "ممتع" أو "مثير للاهتمام"؟'
  },
  'training.question_talked_calmly': {
    en: 'Was there a time when you were able to talk calmly with someone?',
    ja: '誰かと落ち着いて話せた時間はありましたか？',
    zh: '你有没有和某人平静地交谈的时间？',
    ko: '누군가와 차분하게 대화할 수 있는 시간이 있었나요?',
    es: '¿Hubo un momento en el que pudiste hablar con calma con alguien?',
    fr: 'Y a-t-il eu un moment où vous avez pu parler calmement avec quelqu\'un ?',
    de: 'Gab es eine Zeit, in der du ruhig mit jemandem sprechen konntest?',
    hi: 'क्या कोई ऐसा समय था जब आप किसी के साथ शांति से बात कर पाए?',
    ar: 'هل كانت هناك لحظة تمكنت فيها من التحدث بهدوء مع شخص ما؟'
  },
  'training.question_heart_hurt': {
    en: 'Weren\'t there moments today when your heart felt painful?',
    ja: '今日、心が苦しくなった瞬間はありませんでしたか？',
    zh: '今天没有让你感到心痛的时刻吗？',
    ko: '오늘, 마음이 아파진 순간이 없었나요?',
    es: '¿No hubo momentos hoy en los que tu corazón se sintió dolorido?',
    fr: 'N\'y a-t-il pas eu de moments aujourd\'hui où votre cœur s\'est senti douloureux ?',
    de: 'Gab es heute keine Momente, in denen dein Herz sich schmerzhaft anfühlte?',
    hi: 'क्या आज ऐसे क्षण नहीं थे जब आपका दिल दुखी महसूस हुआ?',
    ar: 'ألم تكن هناك لحظات اليوم شعرت فيها قلبك بالألم؟'
  },
  'training.question_kind_to_self': {
    en: 'Were there moments today when you were able to be kind to yourself?',
    ja: '今日の自分に"優しくできた"瞬間はありましたか？',
    zh: '今天有没有对自己温柔的瞬间？',
    ko: '오늘 자신에게 "친절하게 할 수 있었던" 순간이 있었나요?',
    es: '¿Hubo momentos hoy en los que pudiste ser amable contigo mismo?',
    fr: 'Y a-t-il eu des moments aujourd\'hui où vous avez pu être gentil avec vous-même ?',
    de: 'Gab es heute Momente, in denen du freundlich zu dir selbst sein konntest?',
    hi: 'क्या आज ऐसे क्षण थे जब आप अपने प्रति दयालु हो पाए?',
    ar: 'هل كانت هناك لحظات اليوم تمكنت فيها من أن تكون لطيفاً مع نفسك؟'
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
  'training.analyzing': {
    en: 'Analyzing your responses...',
    ja: '回答を分析中...',
    zh: '正在分析您的回答...',
    ko: '응답 분석 중...',
    es: 'Analizando tus respuestas...',
    fr: 'Analyse de vos réponses...',
    de: 'Ihre Antworten werden analysiert...',
    hi: 'आपके उत्तरों का विश्लेषण कर रहे हैं...',
    ar: 'جارٍ تحليل إجاباتك...'
  },
  'training.analysis_title': {
    en: 'Reflection Analysis',
    ja: '振り返り分析',
    zh: '反思分析',
    ko: '성찰 분석',
    es: 'Análisis de Reflexión',
    fr: 'Analyse de réflexion',
    de: 'Reflexionsanalyse',
    hi: 'चिंतन विश्लेषण',
    ar: 'تحليل التأمل'
  },
  'training.daily_score': {
    en: 'Daily Condition Score',
    ja: '1日のようす',
    zh: '一天的情况',
    ko: '하루의 모습',
    es: 'Puntuación del Día',
    fr: 'Score de la journée',
    de: 'Tageswert',
    hi: 'दैनिक स्थिति स्कोर',
    ar: 'نقاط حالة اليوم'
  },
  'training.feedback': {
    en: 'Feedback',
    ja: 'フィードバック',
    zh: '反馈',
    ko: '피드백',
    es: 'Comentarios',
    fr: 'Commentaires',
    de: 'Feedback',
    hi: 'प्रतिक्रिया',
    ar: 'التعليقات'
  },
  'training.read_aloud': {
    en: 'Read aloud',
    ja: '読み上げる',
    zh: '朗读',
    ko: '읽어주기',
    es: 'Leer en voz alta',
    fr: 'Lire à haute voix',
    de: 'Vorlesen',
    hi: 'जोर से पढ़ें',
    ar: 'قراءة بصوت عال'
  },
  'training.stop_reading': {
    en: 'Stop reading',
    ja: '読み上げを停止',
    zh: '停止朗读',
    ko: '읽기 중지',
    es: 'Dejar de leer',
    fr: 'Arrêter la lecture',
    de: 'Vorlesen stoppen',
    hi: 'पढ़ना बंद करें',
    ar: 'إيقاف القراءة'
  },
  'training.analysis_prompt': {
    en: 'Please analyze the following daily reflection answers and provide:\n1. A daily condition score (0-100) that comprehensively evaluates the overall state of the day\n2. Personalized feedback in a warm, supportive tone\n\nFormat your response as JSON: {"dailyScore": number, "feedback": "text"}\n\nAnswers:',
    ja: '以下の日々の振り返り回答を分析し、以下を提供してください：\n1. 1日のようすを総合的に評価したスコア（0-100）\n2. 温かく支援的なトーンでの個別化されたフィードバック\n\n回答をJSON形式で提供してください: {"dailyScore": 数値, "feedback": "テキスト"}\n\n回答:',
    zh: '请分析以下每日反思回答并提供：\n1. 综合评估一天情况的分数（0-100）\n2. 以温暖、支持性语调的个性化反馈\n\n请以JSON格式提供回答: {"dailyScore": 数字, "feedback": "文本"}\n\n回答:',
    ko: '다음 일일 성찰 답변을 분석하고 다음을 제공하세요:\n1. 하루의 모습을 종합적으로 평가한 점수(0-100)\n2. 따뜻하고 지지적인 톤의 개인화된 피드백\n\nJSON 형식으로 응답을 제공하세요: {"dailyScore": 숫자, "feedback": "텍스트"}\n\n답변:',
    es: 'Por favor, analiza las siguientes respuestas de reflexión diaria y proporciona:\n1. Una puntuación del día (0-100) que evalúe de manera integral el estado general del día\n2. Comentarios personalizados en un tono cálido y de apoyo\n\nFormatea tu respuesta como JSON: {"dailyScore": número, "feedback": "texto"}\n\nRespuestas:',
    fr: 'Veuillez analyser les réponses de réflexion quotidienne suivantes et fournir :\n1. Un score de la journée (0-100) qui évalue de manière globale l\'état général de la journée\n2. Des commentaires personnalisés dans un ton chaleureux et encourageant\n\nFormatez votre réponse en JSON : {"dailyScore": nombre, "feedback": "texte"}\n\nRéponses :',
    de: 'Bitte analysieren Sie die folgenden täglichen Reflexionsantworten und geben Sie:\n1. Einen Tageswert (0-100), der den Gesamtzustand des Tages umfassend bewertet\n2. Personalisiertes Feedback in einem warmen, unterstützenden Ton\n\nFormatieren Sie Ihre Antwort als JSON: {"dailyScore": Zahl, "feedback": "Text"}\n\nAntworten:',
    hi: 'कृपया निम्नलिखित दैनिक चिंतन उत्तरों का विश्लेषण करें और प्रदान करें:\n1. दैनिक स्थिति स्कोर (0-100) जो दिन की समग्र स्थिति का व्यापक मूल्यांकन करता है\n2. गर्म, सहायक स्वर में व्यक्तिगत प्रतिक्रिया\n\nअपनी प्रतिक्रिया को JSON प्रारूप में प्रदान करें: {"dailyScore": संख्या, "feedback": "पाठ"}\n\nउत्तर:',
    ar: 'يرجى تحليل إجابات التأمل اليومي التالية وتقديم:\n1. نقاط حالة اليوم (0-100) التي تقيم بشكل شامل الحالة العامة لليوم\n2. تعليقات مخصصة بنبرة دافئة وداعمة\n\nقم بتنسيق إجابتك كـ JSON: {"dailyScore": رقم, "feedback": "نص"}\n\nالإجابات:'
  },
  'training.analysis_format': {
    en: 'Please respond in JSON format only.',
    ja: 'JSON形式のみで回答してください。',
    zh: '请仅以JSON格式回答。',
    ko: 'JSON 형식으로만 응답하세요.',
    es: 'Por favor, responde solo en formato JSON.',
    fr: 'Veuillez répondre uniquement au format JSON.',
    de: 'Bitte antworten Sie nur im JSON-Format.',
    hi: 'कृपया केवल JSON प्रारूप में उत्तर दें।',
    ar: 'يرجى الرد بتنسيق JSON فقط.'
  },
  'training.analyze_and_complete': {
    ja: '分析して完了',
    en: 'Analyze & Complete',
    zh: '分析并完成',
    ko: '분석 및 완료',
    es: 'Analizar y Completar',
    fr: 'Analyser et Terminer',
    de: 'Analysieren & Abschließen',
    hi: 'विश्लेषण करें और पूरा करें',
    ar: 'تحليل وإكمال'
  },
  'training.analysis_error': {
    en: 'Unable to complete the analysis. Please try again.',
    ja: '分析を完了できませんでした。もう一度お試しください。',
    zh: '无法完成分析。请重试。',
    ko: '분석을 완료할 수 없습니다. 다시 시도해 주세요.',
    es: 'No se pudo completar el análisis. Por favor, inténtalo de nuevo.',
    fr: 'Impossible de terminer l\'analyse. Veuillez réessayer.',
    de: 'Die Analyse konnte nicht abgeschlossen werden. Bitte versuchen Sie es erneut.',
    hi: 'विश्लेषण पूरा नहीं कर सका। कृपया पुनः प्रयास करें।',
    ar: 'تعذر إكمال التحليل. يرجى المحاولة مرة أخرى.'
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
    ar: 'لا'
  },
  'training.neutral': {
    en: 'Neither',
    ja: 'どちらでもない',
    zh: '都不是',
    ko: '둘 다 아님',
    es: 'Ninguno',
    fr: 'Ni l\'un ni l\'autre',
    de: 'Weder noch',
    hi: 'दोनों में से कोई नहीं',
    ar: 'لا هذا ولا ذاك'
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
  'training.select_all': {
    en: 'Please answer all questions',
    ja: '全て選択してください',
    zh: '请回答所有问题',
    ko: '모든 질문에 답해주세요',
    es: 'Por favor, responde todas las preguntas',
    fr: 'Veuillez répondre à toutes les questions',
    de: 'Bitte beantworten Sie alle Fragen',
    hi: 'कृपया सभी प्रश्नों के उत्तर दें',
    ar: 'يرجى الإجابة على جميع الأسئلة'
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
  'training.mood_bad': {
    en: 'Bad',
    ja: '悪い',
    zh: '糟糕',
    ko: '나쁨',
    es: 'Mal',
    fr: 'Mauvais',
    de: 'Schlecht',
    hi: 'खराब',
    ar: 'سيئ'
  },
  'training.mood_normal': {
    en: 'Normal',
    ja: 'ふつう',
    zh: '一般',
    ko: '보통',
    es: 'Normal',
    fr: 'Normal',
    de: 'Normal',
    hi: 'सामान्य',
    ar: 'عادي'
  },
  'training.mood_good': {
    en: 'Good',
    ja: '良い',
    zh: '很好',
    ko: '좋음',
    es: 'Bien',
    fr: 'Bien',
    de: 'Gut',
    hi: 'अच्छा',
    ar: 'جيد'
  },
  'training.mood_very_good': {
    en: 'Very Good',
    ja: 'とても良い',
    zh: '非常好',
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
    ko: 'TE・A・TE는 당신의 마음에 따라 움AI 정신 건강 파트너입니다. 매일의 기록, 채팅, 호흡법을 통해 마음의 셀프케어를 지원합니다.',
    es: 'TE・A・TE es tu compañero de salud mental con IA que está a tu lado. Apoya tu autocuidado mental a través de registros diarios, chats y ejercicios de respiración.',
    fr: 'TE・A・TE est votre partenaire de santé mentale IA qui vous accompagne. Il soutient votre auto-soin mental à travers des journaux quotidiens, des discussions et des exercices de respiration.',
    de: 'TE・A・TE ist Ihr KI-Partner für psychische Gesundheit, der Ihnen zur Seite steht. Es unterstützt Ihre psychische Selbstfürsorge durch tägliche Protokolle, Chats und Atemübungen.',
    hi: 'TE・A・TE आपका AI मानसिक स्वास्थ्य साथी है जो आपके साथ खड़ा है। यह दैनिक लॉग, चैट और साँस लेने के व्यायाम के माध्यम से आपके मानसिक स्व-देखभाल का समर्थन करता है।',
    ar: 'TE・A・TE هو شريكك في الصحة النفسية بالذكاء الاصطناعي الذي يقف بجانبك۔ يدعم الرعاية الذاتية النفسية من خلال السجلات اليومية والمحادثات وتمارين التنفس.'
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
    ar: 'دورة'
  },
  'log.chart.training_count': {
    ja: 'トレーニング回数',
    en: 'Training Count',
    zh: '训练次数',
    ko: '훈련 횟수',
    es: 'Recuento de Entrenamiento',
    fr: 'Nombre d\'Entraînements',
    de: 'Trainingsanzahl',
    hi: 'प्रशिक्षण गिनती',
    ar: 'عدد التدريبات'
  },
  'log.chart.total_breathing': {
    ja: '呼吸セッション数',
    en: 'Total Breathing Sessions',
    zh: '呼吸会话总数',
    ko: '총 호흡 세션',
    es: 'Sesiones de Respiración Totales',
    fr: 'Total de Séances de Respiration',
    de: 'Gesamte Atemsitzungen',
    hi: 'कुल श्वास सत्र',
    ar: 'إجمالي جلسات التنفس'
  },
  'log.chart.avg_duration': {
    ja: '平均時間(分)',
    en: 'Avg Duration (min)',
    zh: '平均时间（分钟）',
    ko: '평균 시간 (분)',
    es: 'Duración Promedio (min)',
    fr: 'Durée Moyenne (min)',
    de: 'Durchsch. Dauer (Min)',
    hi: 'औसत अवधि (मिनट)',
    ar: 'متوسط المدة (دقيقة)'
  },
  'log.chart.activity_title': {
    ja: 'マインドフルネス活動',
    en: 'Mindfulness Activity',
    zh: '正念活动',
    ko: '마음챙김 활동',
    es: 'Actividad de Mindfulness',
    fr: 'Activité de Pleine Conscience',
    de: 'Achtsamkeitsaktivität',
    hi: 'माइंडफुलनेस गतिविधि',
    ar: 'نشاط اليقظة'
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
    en: 'Took med?',
    ja: '薬を飲みましたか？',
    zh: '吃药了吗？',
    ko: '약을 먹었나요?',
    es: '¿Tomó med?',
    fr: 'Pris méd ?',
    de: 'Med genommen?',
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
    en: 'Took med?',
    ja: '薬を飲みましたか？',
    zh: '吃药了吗？',
    ko: '약을 먹었나요?',
    es: '¿Tomó med?',
    fr: 'Pris méd ?',
    de: 'Med genommen?',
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
  'log.diary': {
    en: 'Diary',
    ja: '日記',
    zh: '日记',
    ko: '일기',
    es: 'Diario',
    fr: 'Journal',
    de: 'Tagebuch',
    hi: 'डायरी',
    ar: 'مذكرة'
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
    en: 'Med',
    ja: '薬',
    zh: '药',
    ko: '약',
    es: 'Med',
    fr: 'Méd',
    de: 'Med',
    hi: 'दवा',
    ar: 'دواء'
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
  'log.history_title': {
    en: 'Activity History',
    ja: '活動履歴',
    zh: '活动历史',
    ko: '활동 기록',
    es: 'Historial',
    fr: 'Historique',
    de: 'Verlauf',
    hi: 'इतिहास',
    ar: 'التاريخ'
  },
  'log.delete_confirm': {
    en: 'Delete this record?',
    ja: 'この記録を削除しますか？',
    zh: '删除此记录？',
    ko: '이 기록을 삭제하시겠습니까?',
    es: '¿Eliminar este registro?',
    fr: 'Supprimer cet enregistrement ?',
    de: 'Diesen Eintrag löschen?',
    hi: 'क्या आप इस रिकॉर्ड को हटाना चाहते हैं?',
    ar: 'حذف هذا السجل؟'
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
    ar: 'سجل الدخول لعرض السجل لأكثر من 30 يوم'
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
  'mood.weekly_average': {
    en: 'Weekly Avg',
    ja: '週平均',
    zh: '周平均',
    ko: '주 평균',
    es: 'Promedio Semanal',
    fr: 'Moyenne Hebdomadaire',
    de: 'Wochendurchschnitt',
    hi: 'साप्ताहिक औसत',
    ar: 'المتوسط الأسبوعي'
  },
  'mood.streak_record': {
    en: 'Streak Record',
    ja: '連続記録',
    zh: '连续记录',
    ko: '연속 기록',
    es: 'Registro Consecutivo',
    fr: 'Enregistrement Consécutif',
    de: 'Aufeinanderfolgende Aufzeichnung',
    hi: 'लगातार रिकॉर्ड',
    ar: 'سجل متتالي'
  },
  'mood.days_unit': {
    en: 'days',
    ja: '日',
    zh: '天',
    ko: '일',
    es: 'días',
    fr: 'jours',
    de: 'Tage',
    hi: 'दिन',
    ar: 'أيام'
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
    en: 'Med',
    ja: '薬',
    zh: '药',
    ko: '약',
    es: 'Med',
    fr: 'Méd',
    de: 'Med',
    hi: 'दवा',
    ar: 'دواء'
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
  'notification.permission_denied_mobile': {
    ja: '通知がブロックされています。\n\n【設定方法】\n1. ブラウザの設定を開く\n2. 「サイトの設定」または「プライバシーとセキュリティ」を選択\n3. 「通知」を選択\n4. このサイトの通知を「許可」に変更\n\n設定後、このボタンを再度タップしてください。',
    en: 'Notifications are blocked.\n\n【How to enable】\n1. Open browser settings\n2. Select "Site settings" or "Privacy and security"\n3. Select "Notifications"\n4. Change this site\'s notifications to "Allow"\n\nAfter setting, tap this button again.',
    zh: '通知被阻止。\n\n【如何启用】\n1. 打开浏览器设置\n2. 选择"网站设置"或"隐私和安全"\n3. 选择"通知"\n4. 将此网站的通知更改为"允许"\n\n设置后，再次点击此按钮。',
    ko: '알림이 차단되었습니다.\n\n【활성화 방법】\n1. 브라우저 설정 열기\n2. "사이트 설정" 또는 "개인정보 및 보안" 선택\n3. "알림" 선택\n4. 이 사이트의 알림을 "허용"으로 변경\n\n설정 후 이 버튼을 다시 탭하세요.',
    es: 'Las notificaciones están bloqueadas.\n\n【Cómo habilitar】\n1. Abrir configuración del navegador\n2. Seleccionar "Configuración del sitio" o "Privacidad y seguridad"\n3. Seleccionar "Notificaciones"\n4. Cambiar las notificaciones de este sitio a "Permitir"\n\nDespués de configurar, toque este botón nuevamente.',
    fr: 'Les notifications sont bloquées.\n\n【Comment activer】\n1. Ouvrir les paramètres du navigateur\n2. Sélectionner "Paramètres du site" ou "Confidentialité et sécurité"\n3. Sélectionner "Notifications"\n4. Changer les notifications de ce site en "Autoriser"\n\nAprès réglage, appuyez à nouveau sur ce bouton.',
    de: 'Benachrichtigungen sind blockiert.\n\n【Aktivierung】\n1. Browser-Einstellungen öffnen\n2. "Website-Einstellungen" oder "Datenschutz und Sicherheit" wählen\n3. "Benachrichtigungen" wählen\n4. Benachrichtigungen für diese Website auf "Erlauben" ändern\n\nNach der Einstellung diesen Button erneut antippen.',
    hi: 'सूचनाएं अवरुद्ध हैं।\n\n【सक्षम करने का तरीका】\n1. ब्राउज़र सेटिंग्स खोलें\n2. "साइट सेटिंग्स" या "गोपनीयता और सुरक्षा" चुनें\n3. "सूचनाएं" चुनें\n4. इस साइट की सूचनाओं को "अनुमति दें" में बदलें\n\nसेटिंग के बाद, इस बटन को फिर से टैप करें।',
    ar: 'الإشعارات محجوبة.\n\n【كيفية التمكين】\n1. افتح إعدادات المتصفح\n2. اختر "إعدادات الموقع" أو "الخصوصية والأمان"\n3. اختر "الإشعارات"\n4. غير إشعارات هذا الموقع إلى "السماح"\n\nبعد الإعداد، اضغط على هذا الزر مرة أخرى.'
  },
  'notification.permission_denied_desktop': {
    ja: '通知がブロックされています。ブラウザの設定から通知を許可してください。',
    en: 'Notifications are blocked. Please allow notifications from browser settings.',
    zh: '通知被阻止。请从浏览器设置中允许通知。',
    ko: '알림이 차단되었습니다. 브라우저 설정에서 알림을 허용해주세요.',
    es: 'Las notificaciones están bloqueadas. Permita las notificaciones desde la configuración del navegador.',
    fr: 'Les notifications sont bloquées. Veuillez autoriser les notifications depuis les paramètres du navigateur.',
    de: 'Benachrichtigungen sind blockiert. Bitte erlauben Sie Benachrichtigungen in den Browser-Einstellungen.',
    hi: 'सूचनाएं अवरुद्ध हैं। कृपया ब्राउज़र सेटिंग्स से सूचनाओं की अनुमति दें।',
    ar: 'الإشعارات محجوبة. يرجى السماح بالإشعارات من إعدادات المتصفح.'
  },
  'notification.permission_granted': {
    ja: '通知が許可されました！',
    en: 'Notifications enabled!',
    zh: '通知已启用！',
    ko: '알림이 활성화되었습니다!',
    es: '¡Notificaciones habilitadas!',
    fr: 'Notifications activées !',
    de: 'Benachrichtigungen aktiviert!',
    hi: 'सूचनाएं सक्षम हैं!',
    ar: 'تم تمكين الإشعارات!'
  },
  'notification.debug.title': {
    ja: '通知デバッグ情報',
    en: 'Notification Debug Info',
    zh: '通知调试信息',
    ko: '알림 디버그 정보',
    es: 'Información de Depuración de Notificaciones',
    fr: 'Info de Débogage des Notifications',
    de: 'Benachrichtigungs-Debug-Info',
    hi: 'सूचना डिबग जानकारी',
    ar: 'معلومات تصحيح الإشعارات'
  },
  'notification.debug.permission': {
    ja: '権限',
    en: 'Permission',
    zh: '权限',
    ko: '권한',
    es: 'Permiso',
    fr: 'Permission',
    de: 'Berechtigung',
    hi: 'अनुमति',
    ar: 'الإذن'
  },
  'notification.debug.saved_setting': {
    ja: '保存設定',
    en: 'Saved Setting',
    zh: '保存的设置',
    ko: '저장된 설정',
    es: 'Configuración Guardada',
    fr: 'Paramètre Sauvegardé',
    de: 'Gespeicherte Einstellung',
    hi: 'सहेजी गई सेटिंग',
    ar: 'الإعداد المحفوظ'
  },
  'notification.debug.current_setting': {
    ja: '現在設定',
    en: 'Current Setting',
    zh: '当前设置',
    ko: '현재 설정',
    es: 'Configuración Actual',
    fr: 'Paramètre Actuel',
    de: 'Aktuelle Einstellung',
    hi: 'वर्तमान सेटिंग',
    ar: 'الإعداد الحالي'
  },
  'notification.debug.consistency': {
    ja: '整合性',
    en: 'Consistency',
    zh: '一致性',
    ko: '일관성',
    es: 'Consistencia',
    fr: 'Cohérence',
    de: 'Konsistenz',
    hi: 'स्थिरता',
    ar: 'الاتساق'
  },
  'notification.debug.on': {
    ja: 'ON',
    en: 'ON',
    zh: '开',
    ko: '켜짐',
    es: 'ENCENDIDO',
    fr: 'ACTIVÉ',
    de: 'EIN',
    hi: 'चालू',
    ar: 'تشغيل'
  },
  'notification.debug.off': {
    ja: 'OFF',
    en: 'OFF',
    zh: '关',
    ko: '꺼짐',
    es: 'APAGADO',
    fr: 'DÉSACTIVÉ',
    de: 'AUS',
    hi: 'बंद',
    ar: 'إيقاف'
  },
  'notification.status.blocked': {
    ja: '⚠️ 通知がブロックされています。ブラウザの設定から許可してください。',
    en: '⚠️ Notifications are blocked. Please allow from browser settings.',
    zh: '⚠️ 通知被阻止。请从浏览器设置中允许。',
    ko: '⚠️ 알림이 차단되었습니다. 브라우저 설정에서 허용해주세요.',
    es: '⚠️ Las notificaciones están bloqueadas. Permita desde la configuración del navegador.',
    fr: '⚠️ Les notifications sont bloquées. Veuillez autoriser depuis les paramètres du navigateur.',
    de: '⚠️ Benachrichtigungen sind blockiert. Bitte in den Browser-Einstellungen erlauben.',
    hi: '⚠️ सूचनाएं अवरुद्ध हैं। कृपया ब्राउज़र सेटिंग्स से अनुमति दें।',
    ar: '⚠️ الإشعارات محجوبة. يرجى السماح من إعدادات المتصفح.'
  },
  'notification.status.permission_needed': {
    ja: 'ℹ️ 通知の許可が必要です。',
    en: 'ℹ️ Notification permission is required.',
    zh: 'ℹ️ 需要通知权限。',
    ko: 'ℹ️ 알림 권한이 필요합니다.',
    es: 'ℹ️ Se requiere permiso de notificación.',
    fr: 'ℹ️ Une autorisation de notification est requise.',
    de: 'ℹ️ Benachrichtigungsberechtigung erforderlich.',
    hi: 'ℹ️ सूचना अनुमति आवश्यक है।',
    ar: 'ℹ️ مطلوب إذن الإشعار.'
  },
  'notification.status.enabled': {
    ja: '✅ 通知が許可されています。',
    en: '✅ Notifications are enabled.',
    zh: '✅ 通知已启用。',
    ko: '✅ 알림이 활성화되었습니다.',
    es: '✅ Las notificaciones están habilitadas.',
    fr: '✅ Les notifications sont activées.',
    de: '✅ Benachrichtigungen sind aktiviert.',
    hi: '✅ सूचनाएं सक्षम हैं।',
    ar: '✅ الإشعارات مفعلة.'
  },
  'notification.status.not_supported': {
    ja: '❌ 通知がサポートされていません。',
    en: '❌ Notifications are not supported.',
    zh: '❌ 不支持通知。',
    ko: '❌ 알림이 지원되지 않습니다.',
    es: '❌ Las notificaciones no son compatibles.',
    fr: '❌ Les notifications ne sont pas prises en charge.',
    de: '❌ Benachrichtigungen werden nicht unterstützt.',
    hi: '❌ सूचनाएं समर्थित नहीं हैं।',
    ar: '❌ الإشعارات غير مدعومة.'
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
  'log.custom_range': {
    ja: '期間指定',
    en: 'Custom Range',
    zh: '自定义范围',
    ko: '기간 지정',
    es: 'Rango personalizado',
    fr: 'Période personnalisée',
    de: 'Benutzerdefinierter Zeitraum',
    hi: 'कस्टम रेंज',
    ar: 'نطاق مخصص'
  },
  'log.error.max_range': {
    ja: '期間選択は最大3ヶ月までです',
    en: 'Maximum range is 3 months',
    zh: '最大范围为3个月',
    ko: '기간은 최대 3개월까지입니다',
    es: 'El rango máximo es de 3 meses',
    fr: 'La plage maximale est de 3 mois',
    de: 'Der maximale Zeitraum beträgt 3 Monate',
    hi: 'अधिकतम सीमा 3 महीने है',
    ar: 'الحد الأقصى للنطاق هو 3 أشهر'
  },
  'log.start_date': {
    ja: '開始日',
    en: 'Start Date',
    zh: '开始日期',
    ko: '시작일',
    es: 'Fecha de inicio',
    fr: 'Date de début',
    de: 'Startdatum',
    hi: 'आरंभ करने की तिथि',
    ar: 'تاريخ البدء'
  },
  'log.end_date': {
    ja: '終了日',
    en: 'End Date',
    zh: '结束日期',
    ko: '종료일',
    es: 'Fecha de finalización',
    fr: 'Date de fin',
    de: 'Enddatum',
    hi: 'समाप्ति तिथि',
    ar: 'تاريخ الانتهاء'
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
  // ログインページ関連の翻訳
  'login.welcome': {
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
  'login.subtitle': {
    ja: 'あなたの心に寄り添うパートナー',
    en: 'Your mental health partner',
    zh: '您的心灵伙伴',
    ko: '당신의 마음을 돌보는 파트너',
    es: 'Tu compañero de salud mental',
    fr: 'Votre partenaire de santé mentale',
    de: 'Ihr Partner für psychische Gesundheit',
    hi: 'आपका मानसिक स्वास्थ्य साथी',
    ar: 'شريكك في الصحة النفسية'
  },
  'login.or': {
    ja: 'または',
    en: 'or',
    zh: '或',
    ko: '또는',
    es: 'o',
    fr: 'ou',
    de: 'oder',
    hi: 'या',
    ar: 'أو'
  },
  'login.continue_as_guest': {
    ja: 'ゲストとして続行',
    en: 'Continue as Guest',
    zh: '以访客身份继续',
    ko: '게스트로 계속',
    es: 'Continuar como invitado',
    fr: 'Continuer en tant qu\'invité',
    de: 'Als Gast fortfahren',
    hi: 'अतिथि के रूप में जारी रखें',
    ar: 'المتابعة كضيف'
  },
  'login.start_app': {
    ja: 'アプリを開始',
    en: 'Start App',
    zh: '启动应用',
    ko: '앱 시작',
    es: 'Iniciar aplicación',
    fr: 'Démarrer l\'application',
    de: 'App starten',
    hi: 'ऐप शुरू करें',
    ar: 'بدء التطبيق'
  },
  'login.offline_mode': {
    ja: '現在オフラインモードで動作しています。',
    en: 'Currently running in offline mode.',
    zh: '当前以离线模式运行。',
    ko: '현재 오프라인 모드로 실행 중입니다.',
    es: 'Actualmente ejecutándose en modo sin conexión.',
    fr: 'Fonctionne actuellement en mode hors ligne.',
    de: 'Läuft derzeit im Offline-Modus.',
    hi: 'वर्तमान में ऑफलाइन मोड में चल रहा है।',
    ar: 'يعمل حاليًا في وضع عدم الاتصال.'
  },
  'login.offline_features': {
    ja: 'すべての基本機能をご利用いただけます。',
    en: 'All basic features are available.',
    zh: '所有基本功能都可用。',
    ko: '모든 기본 기능을 사용할 수 있습니다.',
    es: 'Todas las funciones básicas están disponibles.',
    fr: 'Toutes les fonctionnalités de base sont disponibles.',
    de: 'Alle grundlegenden Funktionen sind verfügbar.',
    hi: 'सभी बुनियादी सुविधाएं उपलब्ध हैं।',
    ar: 'جميع الميزات الأساسية متاحة.'
  },
  'login.feature.security': {
    ja: 'データは安全に暗号化されて保存されます',
    en: 'Data is securely encrypted and stored',
    zh: '数据安全加密存储',
    ko: '데이터는 안전하게 암호화되어 저장됩니다',
    es: 'Los datos se almacenan de forma segura y encriptada',
    fr: 'Les données sont stockées de manière sécurisée et cryptée',
    de: 'Daten werden sicher verschlüsselt und gespeichert',
    hi: 'डेटा सुरक्षित रूप से एन्क्रिप्ट और संग्रहीत किया जाता है',
    ar: 'يتم تشفير البيانات وتخزينها بأمان'
  },
  'login.feature.languages': {
    ja: '9言語対応でグローバルにアクセス可能',
    en: 'Available globally with 9 language support',
    zh: '支持9种语言的全球访问',
    ko: '9개 언어 지원으로 전 세계에서 접근 가능',
    es: 'Disponible globalmente con soporte para 9 idiomas',
    fr: 'Disponible mondialement avec support de 9 langues',
    de: 'Weltweit verfügbar mit Unterstützung für 9 Sprachen',
    hi: '9 भाषाओं के समर्थन के साथ विश्व स्तर पर उपलब्ध',
    ar: 'متاح عالميًا بدعم 9 لغات'
  },
  'login.feature.support': {
    ja: '24/7 メンタルヘルスサポート',
    en: '24/7 Mental Health Support',
    zh: '24/7心理健康支持',
    ko: '24/7 정신 건강 지원',
    es: 'Soporte de salud mental 24/7',
    fr: 'Support en santé mentale 24/7',
    de: '24/7 psychische Gesundheitsunterstützung',
    hi: '24/7 मानसिक स्वास्थ्य सहायता',
    ar: 'دعم الصحة النفسية على مدار الساعة'
  },
  'login.privacy_notice': {
    ja: 'ログインすることで、',
    en: 'By logging in, you agree to our ',
    zh: '登录即表示您同意我们的',
    ko: '로그인함으로써 ',
    es: 'Al iniciar sesión, aceptas nuestra ',
    fr: 'En vous connectant, vous acceptez notre ',
    de: 'Durch die Anmeldung stimmen Sie unserer ',
    hi: 'लॉगिन करके, आप हमारी ',
    ar: 'بتسجيل الدخول، أنت توافق على '
  },
  'login.privacy_policy': {
    ja: 'プライバシーポリシー',
    en: 'Privacy Policy',
    zh: '隐私政策',
    ko: '개인정보처리방침',
    es: 'Política de Privacidad',
    fr: 'Politique de Confidentialité',
    de: 'Datenschutzrichtlinie',
    hi: 'गोपनीयता नीति',
    ar: 'سياسة الخصوصية'
  },
  'login.privacy_and': {
    ja: 'と',
    en: ' and ',
    zh: '和',
    ko: '와 ',
    es: ' y ',
    fr: ' et ',
    de: ' und ',
    hi: ' और ',
    ar: ' و'
  },
  'login.terms_of_service': {
    ja: '利用規約',
    en: 'Terms of Service',
    zh: '服务条款',
    ko: '이용약관',
    es: 'Términos de Servicio',
    fr: 'Conditions d\'Utilisation',
    de: 'Nutzungsbedingungen',
    hi: 'सेवा की शर्तें',
    ar: 'شروط الخدمة'
  },
  'login.privacy_agreement': {
    ja: 'に同意したものとみなされます。',
    en: '.',
    zh: '。',
    ko: '에 동의한 것으로 간주됩니다.',
    es: '.',
    fr: '.',
    de: ' zu.',
    hi: ' से सहमत माना जाता है।',
    ar: '.'
  },
  'login.account_creation': {
    ja: 'アカウントをお持ちでない場合、Googleログインで自動的にアカウントが作成されます',
    en: 'If you don\'t have an account, one will be created automatically with Google login',
    zh: '如果您没有账户，使用Google登录将自动创建账户',
    ko: '계정이 없는 경우 Google 로그인으로 자동으로 계정이 생성됩니다',
    es: 'Si no tienes una cuenta, se creará automáticamente con el inicio de sesión de Google',
    fr: 'Si vous n\'avez pas de compte, un compte sera créé automatiquement avec la connexion Google',
    de: 'Wenn Sie kein Konto haben, wird eines automatisch mit der Google-Anmeldung erstellt',
    hi: 'यदि आपके पास खाता नहीं है, तो Google लॉगिन के साथ स्वचालित रूप से एक खाता बनाया जाएगा',
    ar: 'إذا لم يكن لديك حساب، سيتم إنشاء واحد تلقائيًا مع تسجيل الدخول بجوجل'
  },
  'login.offline_data': {
    ja: 'オフラインモードでは、データはデバイスにローカル保存されます',
    en: 'In offline mode, data is stored locally on your device',
    zh: '离线模式下，数据存储在您的设备本地',
    ko: '오프라인 모드에서는 데이터가 기기에 로컬로 저장됩니다',
    es: 'En modo sin conexión, los datos se almacenan localmente en tu dispositivo',
    fr: 'En mode hors ligne, les données sont stockées localement sur votre appareil',
    de: 'Im Offline-Modus werden Daten lokal auf Ihrem Gerät gespeichert',
    hi: 'ऑफलाइन मोड में, डेटा आपके डिवाइस पर स्थानीय रूप से संग्रहीत किया जाता है',
    ar: 'في وضع عدم الاتصال، يتم تخزين البيانات محليًا على جهازك'
  },
  'login.error.cookie_issue': {
    ja: 'このエラーは通常、ブラウザのCookie設定やセッションの問題が原因です。',
    en: 'This error is usually caused by browser cookie settings or session issues.',
    zh: '此错误通常由浏览器Cookie设置或会话问题引起。',
    ko: '이 오류는 일반적으로 브라우저 쿠키 설정이나 세션 문제로 인해 발생합니다.',
    es: 'Este error suele ser causado por la configuración de cookies del navegador o problemas de sesión.',
    fr: 'Cette erreur est généralement causée par les paramètres de cookies du navigateur ou des problèmes de session.',
    de: 'Dieser Fehler wird normalerweise durch Browser-Cookie-Einstellungen oder Sitzungsprobleme verursacht.',
    hi: 'यह त्रुटि आमतौर पर ब्राउज़र कुकी सेटिंग्स या सत्र समस्याओं के कारण होती है।',
    ar: 'هذا الخطأ عادة ما يكون ناتجًا عن إعدادات ملفات تعريف الارتباط في المتصفح أو مشاكل الجلسة.'
  },
  'login.error.config_issue': {
    ja: '認証設定の問題です。開発者にお問い合わせください。',
    en: 'Authentication configuration issue. Please contact the developer.',
    zh: '身份验证配置问题。请联系开发者。',
    ko: '인증 설정 문제입니다. 개발자에게 문의하세요.',
    es: 'Problema de configuración de autenticación. Por favor, contacte al desarrollador.',
    fr: 'Problème de configuration d\'authentification. Veuillez contacter le développeur.',
    de: 'Authentifizierungskonfigurationsproblem. Bitte kontaktieren Sie den Entwickler.',
    hi: 'प्रमाणीकरण कॉन्फ़िगरेशन समस्या। कृपया डेवलपर से संपर्क करें।',
    ar: 'مشكلة في تكوين المصادقة. يرجى الاتصال بالمطور.'
  },
  'login.error.popup_closed': {
    ja: '認証ウィンドウが閉じられました。ポップアップブロッカーを無効にしてから再試行してください。',
    en: 'Authentication window was closed. Please disable popup blocker and try again.',
    zh: '身份验证窗口已关闭。请禁用弹出窗口阻止程序并重试。',
    ko: '인증 창이 닫혔습니다. 팝업 차단기를 비활성화하고 다시 시도하세요.',
    es: 'La ventana de autenticación fue cerrada. Por favor, deshabilite el bloqueador de ventanas emergentes e inténtelo de nuevo.',
    fr: 'La fenêtre d\'authentification a été fermée. Veuillez désactiver le bloqueur de popup et réessayer.',
    de: 'Das Authentifizierungsfenster wurde geschlossen. Bitte deaktivieren Sie den Popup-Blocker und versuchen Sie es erneut.',
    hi: 'प्रमाणीकरण विंडो बंद हो गई थी। कृपया पॉपअप ब्लॉकर को अक्षम करें और पुनः प्रयास करें।',
    ar: 'تم إغلاق نافذة المصادقة. يرجى تعطيل مانع النوافذ المنبثقة والمحاولة مرة أخرى.'
  },
  'login.error.mobile_troubleshooting': {
    ja: 'モバイルでのトラブルシューティング',
    en: 'Mobile Troubleshooting',
    zh: '移动端故障排除',
    ko: '모바일 문제 해결',
    es: 'Solución de problemas móviles',
    fr: 'Dépannage mobile',
    de: 'Mobile Fehlerbehebung',
    hi: 'मोबाइल समस्या निवारण',
    ar: 'استكشاف أخطاء الهاتف المحمول'
  },
  'login.error.mobile_cookie': {
    ja: 'ブラウザの設定でCookieを有効にしてください',
    en: 'Enable cookies in browser settings',
    zh: '在浏览器设置中启用Cookie',
    ko: '브라우저 설정에서 쿠키를 활성화하세요',
    es: 'Habilite las cookies en la configuración del navegador',
    fr: 'Activez les cookies dans les paramètres du navigateur',
    de: 'Aktivieren Sie Cookies in den Browsereinstellungen',
    hi: 'ब्राउज़र सेटिंग्स में कुकीज़ सक्षम करें',
    ar: 'تفعيل ملفات تعريف الارتباط في إعدادات المتصفح'
  },
  'login.error.mobile_private': {
    ja: 'プライベートブラウジングモードを無効にしてください',
    en: 'Disable private browsing mode',
    zh: '禁用隐私浏览模式',
    ko: '시크릿 모드를 비활성화하세요',
    es: 'Deshabilite el modo de navegación privada',
    fr: 'Désactivez le mode de navigation privée',
    de: 'Deaktivieren Sie den Inkognito-Modus',
    hi: 'निजी ब्राउज़िंग मोड अक्षम करें',
    ar: 'تعطيل وضع التصفح الخاص'
  },
  'login.error.mobile_update': {
    ja: 'ブラウザを最新版に更新してください',
    en: 'Update browser to latest version',
    zh: '将浏览器更新到最新版本',
    ko: '브라우저를 최신 버전으로 업데이트하세요',
    es: 'Actualice el navegador a la última versión',
    fr: 'Mettez à jour le navigateur vers la dernière version',
    de: 'Aktualisieren Sie den Browser auf die neueste Version',
    hi: 'ब्राउज़र को नवीनतम संस्करण में अपडेट करें',
    ar: 'تحديث المتصفح إلى أحدث إصدار'
  },
  'login.error.mobile_browser': {
    ja: '別のブラウザで試してみてください',
    en: 'Try with a different browser',
    zh: '尝试使用不同的浏览器',
    ko: '다른 브라우저로 시도해보세요',
    es: 'Intente con un navegador diferente',
    fr: 'Essayez avec un navigateur différent',
    de: 'Versuchen Sie es mit einem anderen Browser',
    hi: 'अलग ब्राउज़र के साथ प्रयास करें',
    ar: 'جرب مع متصفح مختلف'
  },
  'login.error.close': {
    ja: 'エラーを閉じる',
    en: 'Close Error',
    zh: '关闭错误',
    ko: '오류 닫기',
    es: 'Cerrar Error',
    fr: 'Fermer l\'erreur',
    de: 'Fehler schließen',
    hi: 'त्रुटि बंद करें',
    ar: 'إغلاق الخطأ'
  },
  'login.returning_user_title': {
    ja: 'データを引き継いでログイン',
    en: 'Login to Transfer Data',
    zh: '登录以转移数据',
    ko: '데이터를 이어받기 위해 로그인',
    es: 'Iniciar sesión para transferir datos',
    fr: 'Se connecter pour transférer les données',
    de: 'Anmelden, um Daten zu übertragen',
    hi: 'डेटा स्थानांतरित करने के लिए लॉगिन करें',
    ar: 'تسجيل الدخول لنقل البيانات'
  },
  'login.returning_user_subtitle': {
    ja: '以前のデータを新しいアカウントに引き継ぎます',
    en: 'Transfer your previous data to a new account',
    zh: '将您的先前数据转移到新账户',
    ko: '이전 데이터를 새 계정으로 이전합니다',
    es: 'Transfiere tus datos anteriores a una nueva cuenta',
    fr: 'Transférez vos données précédentes vers un nouveau compte',
    de: 'Übertragen Sie Ihre vorherigen Daten auf ein neues Konto',
    hi: 'अपने पिछले डेटा को नए खाते में स्थानांतरित करें',
    ar: 'انقل بياناتك السابقة إلى حساب جديد'
  },
  'login.returning_user_explanation': {
    ja: 'ログイン後、既存のデータがある場合は引き継がれ、ない場合は初回設定を行います。',
    en: 'After login, existing data will be transferred if available, or initial setup will be performed.',
    zh: '登录后，如果有现有数据将被转移，否则将进行初始设置。',
    ko: '로그인 후 기존 데이터가 있으면 이전되고, 없으면 초기 설정을 진행합니다.',
    es: 'Después del inicio de sesión, los datos existentes se transferirán si están disponibles, o se realizará la configuración inicial.',
    fr: 'Après la connexion, les données existantes seront transférées si disponibles, ou la configuration initiale sera effectuée.',
    de: 'Nach der Anmeldung werden vorhandene Daten übertragen, falls verfügbar, oder die Ersteinrichtung wird durchgeführt.',
    hi: 'लॉगिन के बाद, मौजूदा डेटा उपलब्ध होने पर स्थानांतरित किया जाएगा, या प्रारंभिक सेटअप किया जाएगा।',
    ar: 'بعد تسجيل الدخول، سيتم نقل البيانات الموجودة إذا كانت متاحة، أو سيتم إجراء الإعداد الأولي.'
  },
  // プライバシーポリシー関連の翻訳
  'privacy.title': {
    ja: 'プライバシーポリシー',
    en: 'Privacy Policy',
    zh: '隐私政策',
    ko: '개인정보처리방침',
    es: 'Política de Privacidad',
    fr: 'Politique de Confidentialité',
    de: 'Datenschutzrichtlinie',
    hi: 'गोपनीयता नीति',
    ar: 'سياسة الخصوصية'
  },
  'privacy.last_updated': {
    ja: '最終更新日',
    en: 'Last Updated',
    zh: '最后更新',
    ko: '최종 업데이트',
    es: 'Última actualización',
    fr: 'Dernière mise à jour',
    de: 'Zuletzt aktualisiert',
    hi: 'अंतिम अपडेट',
    ar: 'آخر تحديث'
  },
  'privacy.overview.title': {
    ja: '概要',
    en: 'Overview',
    zh: '概述',
    ko: '개요',
    es: 'Resumen',
    fr: 'Aperçu',
    de: 'Übersicht',
    hi: 'अवलोकन',
    ar: 'نظرة عامة'
  },
  'privacy.overview.content': {
    ja: 'TE・A・TE（以下「当サービス」）は、ユーザーのプライバシーを尊重し、以下の方針で個人情報を取り扱います。',
    en: 'TE・A・TE (hereinafter "this service") respects user privacy and handles personal information according to the following policy.',
    zh: 'TE・A・TE（以下简称"本服务"）尊重用户隐私，按照以下政策处理个人信息。',
    ko: 'TE・A・TE(이하 "본 서비스")는 사용자의 개인정보를 존중하며, 다음 정책에 따라 개인정보를 처리합니다.',
    es: 'TE・A・TE (en adelante "este servicio") respeta la privacidad del usuario y maneja la información personal de acuerdo con la siguiente política.',
    fr: 'TE・A・TE (ci-après "ce service") respecte la vie privée des utilisateurs et traite les informations personnelles selon la politique suivante.',
    de: 'TE・A・TE (im Folgenden "dieser Dienst") respektiert die Privatsphäre der Nutzer und behandelt personenbezogene Daten gemäß der folgenden Richtlinie.',
    hi: 'TE・A・TE (इसके बाद "यह सेवा") उपयोगकर्ता की गोपनीयता का सम्मान करता है और निम्नलिखित नीति के अनुसार व्यक्तिगत जानकारी को संभालता है।',
    ar: 'TE・A・TE (المشار إليه فيما يلي باسم "هذه الخدمة") يحترم خصوصية المستخدم ويتعامل مع المعلومات الشخصية وفقًا للسياسة التالية.'
  },
  'privacy.data_collection.title': {
    ja: '収集する情報',
    en: 'Information We Collect',
    zh: '我们收集的信息',
    ko: '수집하는 정보',
    es: 'Información que recopilamos',
    fr: 'Informations que nous collectons',
    de: 'Informationen, die wir sammeln',
    hi: 'हम जो जानकारी एकत्र करते हैं',
    ar: 'المعلومات التي نجمعها'
  },
  'privacy.data_collection.content': {
    ja: '当サービスでは、以下の情報を収集します：',
    en: 'This service collects the following information:',
    zh: '本服务收集以下信息：',
    ko: '본 서비스는 다음 정보를 수집합니다:',
    es: 'Este servicio recopila la siguiente información:',
    fr: 'Ce service collecte les informations suivantes :',
    de: 'Dieser Dienst sammelt die folgenden Informationen:',
    hi: 'यह सेवा निम्नलिखित जानकारी एकत्र करती है:',
    ar: 'تجمع هذه الخدمة المعلومات التالية:'
  },
  'privacy.data_collection.mood': {
    ja: '気分記録、チャット内容、呼吸記録等の入力データ',
    en: 'Input data such as mood records, chat content, breathing records, etc.',
    zh: '输入数据，如心情记录、聊天内容、呼吸记录等',
    ko: '기분 기록, 채팅 내용, 호흡 기록 등의 입력 데이터',
    es: 'Datos de entrada como registros de estado de ánimo, contenido de chat, registros de respiración, etc.',
    fr: 'Données saisies telles que les enregistrements d\'humeur, le contenu des chats, les enregistrements de respiration, etc.',
    de: 'Eingabedaten wie Stimmungsaufzeichnungen, Chat-Inhalte, Atemaufzeichnungen usw.',
    hi: 'मूड रिकॉर्ड, चैट सामग्री, सांस लेने के रिकॉर्ड आदि जैसे इनपुट डेटा',
    ar: 'بيانات الإدخال مثل سجلات المزاج ومحتوى الدردشة وسجلات التنفس وما إلى ذلك'
  },
  'privacy.data_collection.chat': {
    ja: 'AIとの対話内容',
    en: 'Conversation content with AI',
    zh: '与AI的对话内容',
    ko: 'AI와의 대화 내용',
    es: 'Contenido de conversación con IA',
    fr: 'Contenu de conversation avec l\'IA',
    de: 'Gesprächsinhalte mit KI',
    hi: 'AI के साथ बातचीत की सामग्री',
    ar: 'محتوى المحادثة مع الذكاء الاصطناعي'
  },
  'privacy.data_collection.breathing': {
    ja: '呼吸エクササイズの利用状況',
    en: 'Breathing exercise usage',
    zh: '呼吸练习使用情况',
    ko: '호흡 운동 사용 상황',
    es: 'Uso de ejercicios de respiración',
    fr: 'Utilisation des exercices de respiration',
    de: 'Nutzung von Atemübungen',
    hi: 'सांस लेने के व्यायाम का उपयोग',
    ar: 'استخدام تمارين التنفس'
  },
  'privacy.data_collection.usage': {
    ja: 'サービス利用状況（アクセスログ等）',
    en: 'Service usage (access logs, etc.)',
    zh: '服务使用情况（访问日志等）',
    ko: '서비스 이용 상황 (접속 로그 등)',
    es: 'Uso del servicio (registros de acceso, etc.)',
    fr: 'Utilisation du service (journaux d\'accès, etc.)',
    de: 'Dienstnutzung (Zugriffsprotokolle usw.)',
    hi: 'सेवा उपयोग (एक्सेस लॉग आदि)',
    ar: 'استخدام الخدمة (سجلات الوصول وما إلى ذلك)'
  },
  'privacy.data_use.title': {
    ja: '利用目的',
    en: 'Purpose of Use',
    zh: '使用目的',
    ko: '이용 목적',
    es: 'Propósito de uso',
    fr: 'Objectif d\'utilisation',
    de: 'Verwendungszweck',
    hi: 'उपयोग का उद्देश्य',
    ar: 'الغرض من الاستخدام'
  },
  'privacy.data_use.content': {
    ja: '収集したデータは以下の目的で利用します：',
    en: 'Collected data is used for the following purposes:',
    zh: '收集的数据用于以下目的：',
    ko: '수집된 데이터는 다음 목적으로 이용됩니다:',
    es: 'Los datos recopilados se utilizan para los siguientes propósitos:',
    fr: 'Les données collectées sont utilisées aux fins suivantes :',
    de: 'Gesammelte Daten werden für folgende Zwecke verwendet:',
    hi: 'एकत्रित डेटा का उपयोग निम्नलिखित उद्देश्यों के लिए किया जाता है:',
    ar: 'يتم استخدام البيانات المجمعة للأغراض التالية:'
  },
  'privacy.data_use.personalization': {
    ja: 'サービスの提供・改善',
    en: 'Service provision and improvement',
    zh: '服务提供和改进',
    ko: '서비스 제공 및 개선',
    es: 'Provisión y mejora del servicio',
    fr: 'Fourniture et amélioration du service',
    de: 'Dienstbereitstellung und -verbesserung',
    hi: 'सेवा प्रावधान और सुधार',
    ar: 'تقديم الخدمة وتحسينها'
  },
  'privacy.data_use.improvement': {
    ja: '個人に合わせた機能の提供',
    en: 'Providing personalized features',
    zh: '提供个性化功能',
    ko: '개인에 맞춘 기능 제공',
    es: 'Proporcionar funciones personalizadas',
    fr: 'Fourniture de fonctionnalités personnalisées',
    de: 'Bereitstellung personalisierter Funktionen',
    hi: 'व्यक्तिगत सुविधाएं प्रदान करना',
    ar: 'تقديم ميزات مخصصة'
  },
  'privacy.data_use.support': {
    ja: 'お問い合わせ対応',
    en: 'Customer support',
    zh: '客户支持',
    ko: '문의 대응',
    es: 'Soporte al cliente',
    fr: 'Support client',
    de: 'Kundensupport',
    hi: 'ग्राहक सहायता',
    ar: 'دعم العملاء'
  },
  'privacy.data_use.security': {
    ja: 'セキュリティの確保',
    en: 'Security assurance',
    zh: '安全保障',
    ko: '보안 확보',
    es: 'Garantía de seguridad',
    fr: 'Assurance de sécurité',
    de: 'Sicherheitsgewährleistung',
    hi: 'सुरक्षा आश्वासन',
    ar: 'ضمان الأمان'
  },
  'privacy.data_sharing.title': {
    ja: '第三者提供',
    en: 'Third-party Sharing',
    zh: '第三方共享',
    ko: '제3자 제공',
    es: 'Compartir con terceros',
    fr: 'Partage avec des tiers',
    de: 'Weitergabe an Dritte',
    hi: 'तीसरे पक्ष के साथ साझाकरण',
    ar: 'المشاركة مع أطراف ثالثة'
  },
  'privacy.data_sharing.content': {
    ja: '法令に基づく場合を除き、第三者に提供しません。',
    en: 'We do not provide to third parties except as required by law.',
    zh: '除法律要求外，我们不会向第三方提供。',
    ko: '법령에 근거한 경우를 제외하고는 제3자에게 제공하지 않습니다.',
    es: 'No proporcionamos a terceros excepto cuando lo requiera la ley.',
    fr: 'Nous ne fournissons pas aux tiers sauf si la loi l\'exige.',
    de: 'Wir geben nicht an Dritte weiter, außer wenn es gesetzlich vorgeschrieben ist.',
    hi: 'कानून द्वारा आवश्यक के अलावा, हम तीसरे पक्ष को प्रदान नहीं करते हैं।',
    ar: 'نحن لا نقدم لأطراف ثالثة إلا إذا كان مطلوبًا بموجب القانون.'
  },
  'privacy.data_security.title': {
    ja: 'データの管理',
    en: 'Data Management',
    zh: '数据管理',
    ko: '데이터 관리',
    es: 'Gestión de datos',
    fr: 'Gestion des données',
    de: 'Datenverwaltung',
    hi: 'डेटा प्रबंधन',
    ar: 'إدارة البيانات'
  },
  'privacy.data_security.content': {
    ja: '適切な安全対策を講じます。',
    en: 'We implement appropriate security measures.',
    zh: '我们实施适当的安全措施。',
    ko: '적절한 보안 대책을 강구합니다.',
    es: 'Implementamos medidas de seguridad apropiadas.',
    fr: 'Nous mettons en œuvre des mesures de sécurité appropriées.',
    de: 'Wir implementieren angemessene Sicherheitsmaßnahmen.',
    hi: 'हम उचित सुरक्षा उपाय लागू करते हैं।',
    ar: 'نحن نطبق تدابير أمنية مناسبة.'
  },
  'privacy.user_rights.title': {
    ja: 'ユーザーの権利',
    en: 'User Rights',
    zh: '用户权利',
    ko: '사용자 권리',
    es: 'Derechos del usuario',
    fr: 'Droits de l\'utilisateur',
    de: 'Benutzerrechte',
    hi: 'उपयोगकर्ता अधिकार',
    ar: 'حقوق المستخدم'
  },
  'privacy.user_rights.content': {
    ja: 'ご自身のデータの開示・訂正・削除を請求できます。',
    en: 'You can request disclosure, correction, and deletion of your data.',
    zh: '您可以请求披露、更正和删除您的数据。',
    ko: '자신의 데이터의 개시・정정・삭제를 요청할 수 있습니다.',
    es: 'Puede solicitar la divulgación, corrección y eliminación de sus datos.',
    fr: 'Vous pouvez demander la divulgation, la correction et la suppression de vos données.',
    de: 'Sie können die Offenlegung, Berichtigung und Löschung Ihrer Daten beantragen.',
    hi: 'आप अपने डेटा के खुलासे, सुधार और हटाने का अनुरोध कर सकते हैं।',
    ar: 'يمكنك طلب الكشف عن بياناتك وتصحيحها وحذفها.'
  },
  'privacy.user_rights.access': {
    ja: 'データへのアクセス権',
    en: 'Right to access data',
    zh: '数据访问权',
    ko: '데이터에 대한 접근권',
    es: 'Derecho de acceso a datos',
    fr: 'Droit d\'accès aux données',
    de: 'Recht auf Datenzugang',
    hi: 'डेटा तक पहुंच का अधिकार',
    ar: 'الحق في الوصول إلى البيانات'
  },
  'privacy.user_rights.correction': {
    ja: 'データの訂正権',
    en: 'Right to correct data',
    zh: '数据更正权',
    ko: '데이터 정정권',
    es: 'Derecho a corregir datos',
    fr: 'Droit de corriger les données',
    de: 'Recht auf Datenberichtigung',
    hi: 'डेटा सुधारने का अधिकार',
    ar: 'الحق في تصحيح البيانات'
  },
  'privacy.user_rights.deletion': {
    ja: 'データの削除権',
    en: 'Right to delete data',
    zh: '数据删除权',
    ko: '데이터 삭제권',
    es: 'Derecho a eliminar datos',
    fr: 'Droit de supprimer les données',
    de: 'Recht auf Datenlöschung',
    hi: 'डेटा हटाने का अधिकार',
    ar: 'الحق في حذف البيانات'
  },
  'privacy.user_rights.portability': {
    ja: 'データの移転権',
    en: 'Right to data portability',
    zh: '数据可携带权',
    ko: '데이터 이전권',
    es: 'Derecho a la portabilidad de datos',
    fr: 'Droit à la portabilité des données',
    de: 'Recht auf Datenübertragbarkeit',
    hi: 'डेटा पोर्टेबिलिटी का अधिकार',
    ar: 'الحق في نقل البيانات'
  },
  'privacy.cookies.title': {
    ja: 'クッキーの利用',
    en: 'Use of Cookies',
    zh: 'Cookie的使用',
    ko: '쿠키 이용',
    es: 'Uso de cookies',
    fr: 'Utilisation des cookies',
    de: 'Verwendung von Cookies',
    hi: 'कुकीज़ का उपयोग',
    ar: 'استخدام ملفات تعريف الارتباط'
  },
  'privacy.cookies.content': {
    ja: '当サービスでは、サービスの改善のためにクッキーを使用します。',
    en: 'This service uses cookies to improve the service.',
    zh: '本服务使用Cookie来改善服务。',
    ko: '본 서비스는 서비스 개선을 위해 쿠키를 사용합니다.',
    es: 'Este servicio utiliza cookies para mejorar el servicio.',
    fr: 'Ce service utilise des cookies pour améliorer le service.',
    de: 'Dieser Dienst verwendet Cookies zur Verbesserung des Dienstes.',
    hi: 'यह सेवा सेवा में सुधार के लिए कुकीज़ का उपयोग करती है।',
    ar: 'تستخدم هذه الخدمة ملفات تعريف الارتباط لتحسين الخدمة.'
  },
  'privacy.children.title': {
    ja: '未成年者の取り扱い',
    en: 'Handling of Minors',
    zh: '未成年人处理',
    ko: '미성년자 취급',
    es: 'Manejo de menores',
    fr: 'Traitement des mineurs',
    de: 'Behandlung von Minderjährigen',
    hi: 'नाबालिगों का प्रबंधन',
    ar: 'معاملة القاصرين'
  },
  'privacy.children.content': {
    ja: '13歳未満の方は、保護者の同意を得てからご利用ください。',
    en: 'Users under 13 years of age should use this service with parental consent.',
    zh: '13岁以下的用户应在获得父母同意后使用本服务。',
    ko: '13세 미만은 보호자 동의를 받고 이용해 주세요.',
    es: 'Los usuarios menores de 13 años deben usar este servicio con el consentimiento de los padres.',
    fr: 'Les utilisateurs de moins de 13 ans doivent utiliser ce service avec le consentement parental.',
    de: 'Benutzer unter 13 Jahren sollten diesen Dienst mit elterlicher Zustimmung nutzen.',
    hi: '13 वर्ष से कम उम्र के उपयोगकर्ताओं को माता-पिता की सहमति के साथ इस सेवा का उपयोग करना चाहिए।',
    ar: 'يجب على المستخدمين الذين تقل أعمارهم عن 13 عامًا استخدام هذه الخدمة بموافقة الوالدين.'
  },
  'privacy.changes.title': {
    ja: 'プライバシーポリシーの変更',
    en: 'Changes to Privacy Policy',
    zh: '隐私政策变更',
    ko: '개인정보처리방침 변경',
    es: 'Cambios en la Política de Privacidad',
    fr: 'Modifications de la Politique de Confidentialité',
    de: 'Änderungen der Datenschutzrichtlinie',
    hi: 'गोपनीयता नीति में परिवर्तन',
    ar: 'التغييرات في سياسة الخصوصية'
  },
  'privacy.changes.content': {
    ja: '必要に応じて本プライバシーポリシーを変更することがあります。',
    en: 'This privacy policy may be changed as necessary.',
    zh: '本隐私政策可能会根据需要更改。',
    ko: '필요에 따라 본 개인정보처리방침을 변경할 수 있습니다.',
    es: 'Esta política de privacidad puede ser cambiada según sea necesario.',
    fr: 'Cette politique de confidentialité peut être modifiée selon les besoins.',
    de: 'Diese Datenschutzrichtlinie kann bei Bedarf geändert werden.',
    hi: 'यह गोपनीयता नीति आवश्यकतानुसार बदली जा सकती है।',
    ar: 'قد يتم تغيير سياسة الخصوصية هذه حسب الضرورة.'
  },
  'privacy.contact.title': {
    ja: 'お問い合わせ',
    en: 'Contact',
    zh: '联系我们',
    ko: '문의',
    es: 'Contacto',
    fr: 'Contact',
    de: 'Kontakt',
    hi: 'संपर्क',
    ar: 'اتصل بنا'
  },
  'privacy.contact.content': {
    ja: 'プライバシーポリシーに関するお問い合わせは、以下のメールアドレスまでお願いします。',
    en: 'For inquiries regarding this privacy policy, please contact us at the following email address.',
    zh: '有关本隐私政策的咨询，请联系以下电子邮件地址。',
    ko: '개인정보처리방침에 관한 문의는 다음 이메일 주소로 부탁드립니다.',
    es: 'Para consultas sobre esta política de privacidad, contáctenos en la siguiente dirección de correo electrónico.',
    fr: 'Pour toute question concernant cette politique de confidentialité, veuillez nous contacter à l\'adresse e-mail suivante.',
    de: 'Für Anfragen zu dieser Datenschutzrichtlinie kontaktieren Sie uns bitte unter der folgenden E-Mail-Adresse.',
    hi: 'इस गोपनीयता नीति के बारे में पूछताछ के लिए, कृपया निम्नलिखित ईमेल पते पर हमसे संपर्क करें।',
    ar: 'للاستفسارات المتعلقة بسياسة الخصوصية هذه، يرجى الاتصال بنا على عنوان البريد الإلكتروني التالي.'
  },
  // 利用規約関連の翻訳
  'terms.title': {
    ja: '利用規約',
    en: 'Terms of Service',
    zh: '服务条款',
    ko: '이용약관',
    es: 'Términos de Servicio',
    fr: 'Conditions d\'utilisation',
    de: 'Nutzungsbedingungen',
    hi: 'सेवा की शर्तें',
    ar: 'شروط الخدمة'
  },
  'terms.last_updated': {
    ja: '最終更新日',
    en: 'Last Updated',
    zh: '最后更新',
    ko: '최종 업데이트',
    es: 'Última actualización',
    fr: 'Dernière mise à jour',
    de: 'Zuletzt aktualisiert',
    hi: 'अंतिम अपडेट',
    ar: 'آخر تحديث'
  },
  'terms.acceptance.title': {
    ja: '利用規約の承諾',
    en: 'Acceptance of Terms',
    zh: '条款接受',
    ko: '이용약관 승낙',
    es: 'Aceptación de términos',
    fr: 'Acceptation des conditions',
    de: 'Annahme der Bedingungen',
    hi: 'शर्तों की स्वीकृति',
    ar: 'قبول الشروط'
  },
  'terms.acceptance.content': {
    ja: '本サービスを利用することにより、これらの利用規約に同意したものとみなされます。',
    en: 'By using this service, you are deemed to have agreed to these terms of service.',
    zh: '使用本服务即表示您同意这些服务条款。',
    ko: '본 서비스를 이용함으로써, 이 이용약관에 동의한 것으로 간주됩니다.',
    es: 'Al usar este servicio, se considera que ha aceptado estos términos de servicio.',
    fr: 'En utilisant ce service, vous êtes réputé avoir accepté ces conditions d\'utilisation.',
    de: 'Durch die Nutzung dieses Dienstes gelten Sie als mit diesen Nutzungsbedingungen einverstanden.',
    hi: 'इस सेवा का उपयोग करके, आप इन सेवा शर्तों से सहमत माने जाते हैं।',
    ar: 'باستخدام هذه الخدمة، يُعتبر أنك قد وافقت على شروط الخدمة هذه.'
  },
  'terms.service_description.title': {
    ja: 'サービスの説明',
    en: 'Service Description',
    zh: '服务说明',
    ko: '서비스 설명',
    es: 'Descripción del servicio',
    fr: 'Description du service',
    de: 'Dienstbeschreibung',
    hi: 'सेवा विवरण',
    ar: 'وصف الخدمة'
  },
  'terms.service_description.content': {
    ja: 'TE・A・TEは、メンタルヘルスサポートを目的としたアプリケーションです。以下の機能を提供します：',
    en: 'TE・A・TE is an application designed for mental health support. We provide the following features:',
    zh: 'TE・A・TE是一个专为心理健康支持设计的应用程序。我们提供以下功能：',
    ko: 'TE・A・TE는 메인탈 헬스 지원을 목적으로 한 애플리케이션입니다. 다음 기능을 제공합니다:',
    es: 'TE・A・TE es una aplicación de bienestar mental para apoyar tu viaje.',
    fr: 'Une application de bien-être mental pour vous accompagner dans votre parcours.',
    de: 'Eine App für mentales Wohlbefinden, um dich auf deiner Reise zu unterstützen.',
    hi: 'आपकी यात्रा का समर्थन करने के लिए एक मानसिक कल्याण ऐप।',
    ar: 'تطبيق صحة نفسية لدعم رحلتك.'
  },
  'terms.service_description.mood_tracking': {
    ja: '気分記録・追跡機能',
    en: 'Mood tracking and recording features',
    zh: '心情记录和追踪功能',
    ko: '기분 기록・추적 기능',
    es: 'Funciones de seguimiento y registro del estado de ánimo',
    fr: 'Fonctionnalités de suivi et d\'enregistrement de l\'humeur',
    de: 'Stimmungsverfolgungs- und Aufzeichnungsfunktionen',
    hi: 'मूड ट्रैकिंग और रिकॉर्डिंग सुविधाएं',
    ar: 'ميزات تتبع وتسجيل المزاج'
  },
  'terms.service_description.chat_support': {
    ja: 'AIチャットサポート',
    en: 'AI chat support',
    zh: 'AI聊天支持',
    ko: 'AI 채팅 지원',
    es: 'Soporte de chat con IA',
    fr: 'Support de chat IA',
    de: 'KI-Chat-Unterstützung',
    hi: 'AI चैट सहायता',
    ar: 'دعم الدردشة بالذكاء الاصطناعي'
  },
  'terms.service_description.breathing_exercises': {
    ja: '呼吸エクササイズ',
    en: 'Breathing exercises',
    zh: '呼吸练习',
    ko: '호흡 운동',
    es: 'Ejercicio de respiración',
    fr: 'Exercices de respiration',
    de: 'Atemübungen',
    hi: 'श्वास व्यायाम',
    ar: 'تمارين التنفس'
  },
  'terms.service_description.mental_health_tools': {
    ja: 'メンタルヘルスツール',
    en: 'Mental health tools',
    zh: '心理健康工具',
    ko: '메인탈 헬스 도구',
    es: 'Herramientas de salud mental',
    fr: 'Outils de santé mentale',
    de: 'Werkzeuge für psychische Gesundheit',
    hi: 'मानसिक स्वास्थ्य उपकरण',
    ar: 'أدوات الصحة العقلية'
  },
  'terms.user_obligations.title': {
    ja: 'ユーザーの義務',
    en: 'User Obligations',
    zh: '用户义务',
    ko: '사용자 의무',
    es: 'Obligaciones del usuario',
    fr: 'Obligations de l\'utilisateur',
    de: 'Benutzerpflichten',
    hi: 'उपयोगकर्ता के दायित्व',
    ar: 'التزامات المستخدم'
  },
  'terms.user_obligations.content': {
    ja: 'ユーザーは以下の義務を負います：',
    en: 'Users have the following obligations:',
    zh: '用户承担以下义务：',
    ko: '사용자는 다음 의무를 부담합니다:',
    es: 'Los usuarios tienen las siguientes obligaciones:',
    fr: 'Les utilisateurs ont les obligations suivantes :',
    de: 'Benutzer haben folgende Pflichten:',
    hi: 'उपयोगकर्ताओं के निम्नलिखित दायित्व हैं:',
    ar: 'المستخدمون لديهم الالتزامات التالية:'
  },
  'terms.user_obligations.accurate_info': {
    ja: '正確な情報の提供',
    en: 'Providing accurate information',
    zh: '提供准确信息',
    ko: '정확한 정보 제공',
    es: 'Proporcionar información precisa',
    fr: 'Fournir des informations précises',
    de: 'Bereitstellung genauer Informationen',
    hi: 'सटीक जानकारी प्रदान करना',
    ar: 'تقديم معلومات دقيقة'
  },
  'terms.user_obligations.responsible_use': {
    ja: '責任ある利用',
    en: 'Responsible use',
    zh: '负责任的使用',
    ko: '책임 있는 이용',
    es: 'Uso responsable',
    fr: 'Utilisation responsable',
    de: 'Verantwortungsvolle Nutzung',
    hi: 'जिम्मेदार उपयोग',
    ar: 'الاستخدام المسؤول'
  },
  'terms.user_obligations.no_illegal_activity': {
    ja: '違法行為の禁止',
    en: 'Prohibition of illegal activities',
    zh: '禁止非法活动',
    ko: '불법 행위 금지',
    es: 'Prohibición de actividades ilegales',
    fr: 'Interdiction des activités illégales',
    de: 'Verbot illegaler Aktivitäten',
    hi: 'अवैध गतिविधियों का निषेध',
    ar: 'حظر الأنشطة غير القانونية'
  },
  'terms.user_obligations.respect_others': {
    ja: '他者の尊重',
    en: 'Respect for others',
    zh: '尊重他人',
    ko: '타인에 대한 존중',
    es: 'Respeto por los demás',
    fr: 'Respect des autres',
    de: 'Respekt vor anderen',
    hi: 'दूसरों का सम्मान',
    ar: 'احترام الآخرين'
  },
  'terms.intellectual_property.title': {
    ja: '知的財産権',
    en: 'Intellectual Property Rights',
    zh: '知识产权',
    ko: '지적재산권',
    es: 'Derechos de propiedad intelectual',
    fr: 'Droits de propriété intellectuelle',
    de: 'Geistiges Eigentum',
    hi: 'बौद्धिक संपदा अधिकार',
    ar: 'حقوق الملكية الفكرية'
  },
  'terms.intellectual_property.content': {
    ja: '本サービスに関するすべての知的財産権は、当社に帰属します。',
    en: 'All intellectual property rights related to this service belong to us.',
    zh: '与本服务相关的所有知识产权均属于我们。',
    ko: '본 서비스에 관한 모든 지적재산권은 당사에 귀속됩니다.',
    es: 'Todos los derechos de propiedad intelectual relacionados con este servicio nos pertenecen.',
    fr: 'Tous les droits de propriété intellectuelle relatifs à ce service nous appartiennent.',
    de: 'Alle geistigen Eigentumsrechte in Bezug auf diesen Dienst gehören uns.',
    hi: 'इस सेवा से संबंधित सभी बौद्धिक संपदा अधिकार हमारे हैं।',
    ar: 'جميع حقوق الملكية الفكرية المتعلقة بهذه الخدمة مملوكة لنا.'
  },
  'terms.privacy.title': {
    ja: 'プライバシー',
    en: 'Privacy',
    zh: '隐私',
    ko: '개인정보',
    es: 'Privacidad',
    fr: 'Confidentialité',
    de: 'Datenschutz',
    hi: 'गोपनीयता',
    ar: 'الخصوصية'
  },
  'terms.privacy.content': {
    ja: 'プライバシーについては、別途プライバシーポリシーをご確認ください。',
    en: 'Please refer to the separate privacy policy for privacy matters.',
    zh: '关于隐私，请参阅单独的隐私政策。',
    ko: '개인정보에 대해서는 별도 개인정보처리방침을 확인해 주세요.',
    es: 'Consulte la política de privacidad separada para asuntos de privacidad.',
    fr: 'Veuillez consulter la politique de confidentialité séparée pour les questions de confidentialité.',
    de: 'Bitte beachten Sie die separate Datenschutzrichtlinie für Datenschutzangelegenheiten.',
    hi: 'गोपनीयता के लिए, कृपया अलग गोपनीयता नीति देखें।',
    ar: 'يرجى الرجوع إلى سياسة الخصوصية المنفصلة لمسائل الخصوصية.'
  },
  'terms.disclaimer.title': {
    ja: '免責事項',
    en: 'Disclaimer',
    zh: '免责声明',
    ko: '면책사항',
    es: 'Descargo de responsabilidad',
    fr: 'Avertissement',
    de: 'Haftungsausschluss',
    hi: 'अस्वीकरण',
    ar: 'إخلاء المسؤولية'
  },
  'terms.disclaimer.content': {
    ja: '本サービスは医療サービスではありません。',
    en: 'This service is not a medical service.',
    zh: '本服务不是医疗服务。',
    ko: '본 서비스는 의료 서비스가 아닙니다.',
    es: 'Este servicio no es un servicio médico.',
    fr: 'Ce service n\'est pas un service médical.',
    de: 'Dieser Dienst ist kein medizinischer Dienst.',
    hi: 'यह सेवा चिकित्सा सेवा नहीं है।',
    ar: 'هذه الخدمة ليست خدمة طبية.'
  },
  'terms.disclaimer.medical_advice': {
    ja: '医療的な助言や診断は提供しません。',
    en: 'We do not provide medical advice or diagnosis.',
    zh: '我们不提供医疗建议或诊断。',
    ko: '의료적인 조언이나 진단은 제공하지 않습니다.',
    es: 'No proporcionamos consejos médicos ni diagnósticos.',
    fr: 'Nous ne fournissons pas de conseils médicaux ou de diagnostic.',
    de: 'Wir bieten keine medizinische Beratung oder Diagnose.',
    hi: 'हम चिकित्सा सलाह या निदान प्रदान नहीं करते हैं।',
    ar: 'نحن لا نقدم نصائح طبية أو تشخيص.'
  },
  'terms.limitation_liability.title': {
    ja: '責任の制限',
    en: 'Limitation of Liability',
    zh: '责任限制',
    ko: '책임의 제한',
    es: 'Limitación de responsabilidad',
    fr: 'Limitation de responsabilité',
    de: 'Haftungsbeschränkung',
    hi: 'दायित्व की सीमा',
    ar: 'تقييد المسؤولية'
  },
  'terms.limitation_liability.content': {
    ja: '当社は、本サービスの利用により生じた損害について責任を負いません。',
    en: 'We are not liable for damages arising from the use of this service.',
    zh: '我们对因使用本服务而产生的损害不承担责任。',
    ko: '당사는 본 서비스 이용으로 인해 발생한 손해에 대해 책임을 지지 않습니다.',
    es: 'No somos responsables por los daños que surjan del uso de este servicio.',
    fr: 'Nous ne sommes pas responsables des dommages résultant de l\'utilisation de ce service.',
    de: 'Wir haften nicht für Schäden, die sich aus der Nutzung dieses Dienstes ergeben.',
    hi: 'हम इस सेवा के उपयोग से उत्पन्न होने वाले नुकसान के लिए जिम्मेदार नहीं हैं।',
    ar: 'نحن لسنا مسؤولين عن الأضرار الناشئة عن استخدام هذه الخدمة.'
  },
  'terms.termination.title': {
    ja: '利用停止・終了',
    en: 'Suspension and Termination',
    zh: '暂停和终止',
    ko: '이용 정지・종료',
    es: 'Suspensión y terminación',
    fr: 'Suspension et résiliation',
    de: 'Aussetzung und Kündigung',
    hi: 'निलंबन और समाप्ति',
    ar: 'التعليق والإنهاء'
  },
  'terms.termination.content': {
    ja: '利用規約違反等により、サービスの利用を停止または終了することがあります。',
    en: 'We may suspend or terminate service use due to violations of these terms of service.',
    zh: '我们可能会因违反这些服务条款而暂停或终止服务使用。',
    ko: '이용약관 위반 등으로 인해 서비스 이용을 정지하거나 종료할 수 있습니다.',
    es: 'Podemos suspender o terminar el uso del servicio debido a violaciones de estos términos de servicio.',
    fr: 'Nous pouvons suspendre ou résilier l\'utilisation du service en raison de violations de ces conditions d\'utilisation.',
    de: 'Wir können die Dienstnutzung aufgrund von Verstößen gegen diese Nutzungsbedingungen aussetzen oder kündigen.',
    hi: 'हम सेवा शर्तों के उल्लंघन के कारण सेवा के उपयोग को निलंबित या समाप्त कर सकते हैं।',
    ar: 'قد نعلق أو ننهي استخدام الخدمة بسبب انتهاكات شروط الخدمة هذه.'
  },
  'terms.governing_law.title': {
    ja: '準拠法',
    en: 'Governing Law',
    zh: '管辖法律',
    ko: '준거법',
    es: 'Ley aplicable',
    fr: 'Droit applicable',
    de: 'Geltendes Recht',
    hi: 'शासी कानून',
    ar: 'القانون الحاكم'
  },
  'terms.governing_law.content': {
    ja: '本利用規約は日本法に準拠します。',
    en: 'These terms of service are governed by Japanese law.',
    zh: '这些服务条款受日本法律管辖。',
    ko: '본 이용약관은 일본법에 준거합니다.',
    es: 'Estos términos de servicio se rigen por la ley japonesa.',
    fr: 'Ces conditions d\'utilisation sont régies par le droit japonais.',
    de: 'Diese Nutzungsbedingungen unterliegen japanischem Recht.',
    hi: 'ये सेवा शर्तें जापानी कानून द्वारा शासित हैं।',
    ar: 'تخضع شروط الخدمة هذه للقانون الياباني.'
  },
  'terms.changes.title': {
    ja: '利用規約の変更',
    en: 'Changes to Terms of Service',
    zh: '服务条款变更',
    ko: '이용약관 변경',
    es: 'Cambios en los términos de servicio',
    fr: 'Modifications des conditions d\'utilisation',
    de: 'Änderungen der Nutzungsbedingungen',
    hi: 'सेवा शर्तों में परिवर्तन',
    ar: 'التغييرات في شروط الخدمة'
  },
  'terms.changes.content': {
    ja: '必要に応じて本利用規約を変更することがあります。',
    en: 'These terms of service may be changed as necessary.',
    zh: '这些服务条款可能会根据需要更改。',
    ko: '필요에 따라 본 이용약관을 변경할 수 있습니다.',
    es: 'Estos términos de servicio pueden ser cambiados según sea necesario.',
    fr: 'Ces conditions d\'utilisation peuvent être modifiées selon les besoins.',
    de: 'Diese Nutzungsbedingungen können bei Bedarf geändert werden.',
    hi: 'ये सेवा शर्तें आवश्यकतानुसार बदली जा सकती हैं।',
    ar: 'قد يتم تغيير شروط الخدمة هذه حسب الضرورة.'
  },
  'terms.contact.title': {
    ja: 'お問い合わせ',
    en: 'Contact',
    zh: '联系我们',
    ko: '문의',
    es: 'Contacto',
    fr: 'Contact',
    de: 'Kontakt',
    hi: 'संपर्क',
    ar: 'اتصل بنا'
  },
  'terms.contact.content': {
    ja: '利用規約に関するお問い合わせは、以下のメールアドレスまでお願いします。',
    en: 'For inquiries regarding these terms of service, please contact us at the following email address.',
    zh: '有关这些服务条款的咨询，请联系以下电子邮件地址。',
    ko: '이용약관에 관한 문의는 다음 이메일 주소로 부탁드립니다.',
    es: 'Para consultas sobre estos términos de servicio, contáctenos en la siguiente dirección de correo electrónico.',
    fr: 'Pour toute question concernant ces conditions d\'utilisation, veuillez nous contacter à l\'adresse e-mail suivante.',
    de: 'Für Anfragen zu diesen Nutzungsbedingungen kontaktieren Sie uns bitte unter der folgenden E-Mail-Adresse.',
    hi: 'इन सेवा शर्तों के बारे में पूछताछ के लिए, कृपया निम्नलिखित ईमेल पते पर हमसे संपर्क करें।',
    ar: 'للاستفسارات المتعلقة بشروط الخدمة هذه، يرجى الاتصال بنا على عنوان البريد الإلكتروني التالي.'
  },

  'training.breathing_guide': {
    ja: '終わったら「次へ」ボタンで進んでください。',
    en: 'When finished, proceed with the "Next" button.',
    zh: '完成后请点击"下一步"按钮。',
    ko: '끝나면 "다음" 버튼을 눌러 진행하세요.',
    es: 'Cuando termines, pulsa el botón "Siguiente".',
    fr: 'Lorsque vous avez terminé, appuyez sur le bouton "Suivant".',
    de: 'Wenn Sie fertig sind, klicken Sie auf die Schaltfläche "Weiter".',
    hi: 'समाप्त होने पर "अगला" बटन दबाएँ।',
    ar: 'عند الانتهاء، اضغط على زر "التالي".'
  },
  'training.breathing_default': {
    ja: '呼吸エクササイズ',
    en: 'Breathing Exercise',
    zh: '呼吸练习',
    ko: '호흡 운동',
    es: 'Ejercicio de respiración',
    fr: 'Exercice de respiration',
    de: 'Atemübung',
    hi: 'श्वास व्यायाम',
    ar: 'تمرين التنفس'
  },
  'sound_settings.title': {
    ja: 'サウンド設定',
    en: 'Sound Settings',
    zh: '声音设置',
    ko: '사운드 설정',
    es: 'Configuración de sonido',
    fr: 'Paramètres du son',
    de: 'Toneinstellungen',
    hi: 'ध्वनि सेटिंग्स',
    ar: 'إعدادات الصوت'
  },
  'sound_settings.count_sound': {
    ja: 'カウント音',
    en: 'Count Sound',
    zh: '计数音',
    ko: '카운트음',
    es: 'Sonido de cuenta',
    fr: 'Son de compte',
    de: 'Zählton',
    hi: 'गिनती ध्वनि',
    ar: 'صوت العد'
  },
  'sound_settings.play': {
    ja: '再生',
    en: 'Play',
    zh: '播放',
    ko: '재생',
    es: 'Reproducir',
    fr: 'Lecture',
    de: 'Abspielen',
    hi: 'चलाएं',
    ar: 'تشغيل'
  },
  'sound_settings.reset': {
    ja: '音声をリセット',
    en: 'Reset Audio',
    zh: '重置音频',
    ko: '오디오 리셋',
    es: 'Restablecer audio',
    fr: 'Réinitialiser l\'audio',
    de: 'Audio zurücksetzen',
    hi: 'ऑडियो रीसेट करें',
    ar: 'إعادة ضبط الصوت'
  },
  'breathing.cycle_5561': {
    ja: '1サイクル：吸う5秒・止める5秒・吐く6秒・止める1秒',
    en: '1 cycle: Inhale 5s ・ Hold 5s ・ Exhale 6s ・ Pause 1s',
    zh: '1循环：吸气5秒・屏息5秒・呼气6秒・暂停1秒',
    ko: '1사이클: 들이마시기 5초 ・ 멈추기 5초 ・ 내쉬기 6초 ・ 멈추기 1초',
    es: '1 ciclo: Inhalar 5s ・ Mantener 5s ・ Exhalar 6s ・ Pausa 1s',
    fr: '1 cycle : Inspirer 5s ・ Retenir 5s ・ Expirer 6s ・ Pause 1s',
    de: '1 Zyklus: Einatmen 5s ・ Halten 5s ・ Ausatmen 6s ・ Pause 1s',
    hi: '1 चक्र: सांस लें 5s ・ रोकें 5s ・ सांस छोड़ें 6s ・ विराम 1s',
    ar: 'دورة واحدة: شهيق 5 ثوانٍ ・ احتفاظ 5 ثوانٍ ・ زفير 6 ثوانٍ ・ توقف 1 ثانية'
  },
  'breathing.cycle_4471': {
    ja: '1サイクル：吸う4秒・止める4秒・吐く7秒・止める1秒',
    en: '1 cycle: Inhale 4s ・ Hold 4s ・ Exhale 7s ・ Pause 1s',
    zh: '1循环：吸气4秒・屏息4秒・呼气7秒・暂停1秒',
    ko: '1사이클: 들이마시기 4초 ・ 멈추기 4초 ・ 내쉬기 7초 ・ 멈추기 1초',
    es: '1 ciclo: Inhalar 4s ・ Mantener 4s ・ Exhalar 7s ・ Pausa 1s',
    fr: '1 cycle : Inspirer 4s ・ Retenir 4s ・ Expirer 7s ・ Pause 1s',
    de: '1 Zyklus: Einatmen 4s ・ Halten 4s ・ Ausatmen 7s ・ Pause 1s',
    hi: '1 चक्र: सांस लें 4s ・ रोकें 4s ・ सांस छोड़ें 7s ・ विराम 1s',
    ar: 'دورة واحدة: شهيق 4 ثوانٍ ・ احتفاظ 4 ثوانٍ ・ زفير 7 ثوانٍ ・ توقف 1 ثانية'
  },
  'header.download_recommend_mobile': {
    ja: 'ダウンロード推奨',
    en: 'Download recommended',
    zh: '建议下载',
    ko: '다운로드 권장',
    es: 'Descarga recomendada',
    fr: 'Téléchargement recommandé',
    de: 'Download empfohlen',
    hi: 'डाउनलोड की सिफारिश की जाती है',
    ar: 'يوصى بالتنزيل'
  },
  'header.download_recommend': {
    ja: 'アプリをインストールして、より快適にご利用ください',
    en: 'Install the app for a better experience',
    zh: '请安装应用以获得更好的体验',
    ko: '앱을 설치하여 더 쾌적하게 이용하세요',
    es: 'Instala la aplicación para una mejor experiencia',
    fr: "Installez sur l'écran d'accueil pour une expérience complète.",
    de: 'Installiere auf dem Startbildschirm für das volle App-Erlebnis.',
    hi: 'बेहतर अनुभव के लिए ऐप इंस्टॉल करें',
    ar: 'قم بتثبيت التطبيق لتجربة التطبيق الكاملة.'
  },
  'header.install_button': {
    ja: 'インストール',
    en: 'Install',
    zh: '安装',
    ko: '설치',
    es: 'Instalar',
    fr: 'Installer',
    de: 'Installieren',
    hi: 'इंस्टॉल करें',
    ar: 'تثبيت'
  },
  'training.breathing_only_complete_guide': {
    ja: '呼吸のみのトレーニングは完了を押してください。',
    en: 'If you only did breathing training, please press Complete.',
    zh: '如果只做了呼吸训练，请按"完成"。',
    ko: '호흡 훈련만 하셨다면 "완료"를 눌러주세요.',
    es: 'Si solo hiciste el entrenamiento de respiración, presiona Completar.',
    fr: 'Si vous n\'avez fait que l\'exercice de respiration, appuyez sur Terminer.',
    de: 'Wenn Sie nur das Atemtraining gemacht haben, drücken Sie bitte "Fertig".',
    hi: 'यदि आपने केवल श्वास प्रशिक्षण किया है, तो कृपया "पूर्ण" दबाएँ।',
    ar: 'إذا كنت قد أجريت تدريب التنفس فقط، يرجى الضغط على "إكمال".'
  },
  'training.complete': {
    ja: '完了',
    en: 'Complete',
    zh: '完成',
    ko: '완료',
    es: 'Completar',
    fr: 'Terminer',
    de: 'Fertig',
    hi: 'पूर्ण',
    ar: 'إكمال'
  },
  'log.chart.date_label': {
    ja: '日付',
    en: 'Date',
    zh: '日期',
    ko: '날짜',
    es: 'Fecha',
    fr: 'Date',
    de: 'Datum',
    hi: 'तारीख',
    ar: 'التاريخ'
  },
  'log.chart.mood_label': {
    ja: '気分',
    en: 'Mood',
    zh: '心情',
    ko: '기분',
    es: 'Estado de ánimo',
    fr: 'Humeur',
    de: 'Stimmung',
    hi: 'मूड',
    ar: 'المزاج'
  },
  'log.chart.no_record': {
    ja: '記録なし',
    en: 'No record',
    zh: '无记录',
    ko: '기록 없음',
    es: 'Sin registro',
    fr: 'Aucun enregistrement',
    de: 'Keine Aufzeichnung',
    hi: 'कोई रिकॉर्ड नहीं',
    ar: 'لا يوجد سجل'
  },
  'log.chart.average': {
    ja: '平均',
    en: 'Average',
    zh: '平均',
    ko: '평균',
    es: 'Promedio',
    fr: 'Moyenne',
    de: 'Durchschnitt',
    hi: 'औसत',
    ar: 'المتوسط'
  },
  'audio.initializing': {
    ja: '音声を初期化中...',
    en: 'Initializing audio...',
    zh: '正在初始化音频...',
    ko: '오디오 초기화 중...',
    es: 'Inicializando audio...',
    fr: 'Initialisation de l\'audio...',
    de: 'Audio wird initialisiert...',
    hi: 'ऑडियो प्रारंभ कर रहे हैं...',
    ar: 'تهيئة الصوت...'
  },
  'speech.not_supported': {
    ja: 'お使いのブラウザは音声認識をサポートしていません。',
    en: 'Your browser does not support speech recognition.',
    zh: '您的浏览器不支持语音识别。',
    ko: '사용 중인 브라우저는 음성 인식을 지원하지 않습니다.',
    es: 'Su navegador no admite el reconocimiento de voz.',
    fr: 'Votre navigateur ne prend pas en charge la reconnaissance vocale.',
    de: 'Ihr Browser unterstützt keine Spracherkennung.',
    hi: 'आपका ब्राउज़र भाषण पहचान का समर्थन नहीं करता।',
    ar: 'المتصفح الخاص بك لا يدعم التعرف على الكلام.'
  },
  'speech.input': {
    ja: '音声入力',
    en: 'Voice input',
    zh: '语音输入',
    ko: '음성 입력',
    es: 'Entrada de voz',
    fr: 'Saisie vocale',
    de: 'Spracheingabe',
    hi: 'आवाज़ इनपुट',
    ar: 'إدخال صوتي'
  },
  'speech.stop_input': {
    ja: '音声入力を停止',
    en: 'Stop voice input',
    zh: '停止语音输入',
    ko: '음성 입력 중지',
    es: 'Detener entrada de voz',
    fr: 'Arrêter la saisie vocale',
    de: 'Spracheingabe stoppen',
    hi: 'आवाज़ इनपुट रोकें',
    ar: 'إيقاف الإدخال الصوتي'
  },
  'onboarding.user_check.title': {
    ja: 'おかえりなさい',
    en: 'Welcome back',
    zh: '欢迎回来',
    ko: '다시 오신 것을 환영합니다',
    es: 'Bienvenido de vuelta',
    fr: 'Bon retour',
    de: 'Willkommen zurück',
    hi: 'वापसी पर स्वागत है',
    ar: 'مرحبا بعودتك'
  },
  'onboarding.user_check.description': {
    ja: 'TE・A・TEを以前にご利用いただいたことはありますか？',
    en: 'Have you used TE・A・TE before?',
    zh: '您以前使用过 TE・A・TE 吗？',
    ko: '이전에 TE・A・TE를 사용해 보신 적이 있나요？',
    es: '¿Has usado TE・A・TE antes?',
    fr: 'Avez-vous déjà utilisé TE・A・TE?',
    de: 'Haben Sie TE・A・TE schon einmal verwendet?',
    hi: 'क्या आपने पहले TE・A・TE का उपयोग किया है?',
    ar: 'هل استخدمت TE・A・TE من قبل؟'
  },
  'onboarding.user_check.new_user': {
    ja: '初めて利用します',
    en: 'First time using',
    zh: '第一次使用',
    ko: '처음 사용합니다',
    es: 'Primera vez usando',
    fr: 'Première utilisation',
    de: 'Erste Nutzung',
    hi: 'पहली बार उपयोग कर रहे हैं',
    ar: 'أول مرة أستخدم'
  },
  'onboarding.user_check.returning_user': {
    ja: '以前に使ったことがあります',
    en: 'I\'ve used it before',
    zh: '我以前用过',
    ko: '이전에 사용해 본 적이 있습니다',
    es: 'Lo he usado antes',
    fr: 'Je l\'ai déjà utilisé',
    de: 'Ich habe es schon einmal verwendet',
    hi: 'मैंने इसे पहले इस्तेमाल किया है',
    ar: 'لقد استخدمته من قبل'
  },
  'onboarding.user_check.help_text': {
    ja: 'データの引継ぎができます',
    en: 'Data migration is available',
    zh: '可以进行数据迁移',
    ko: '데이터 이전이 가능합니다',
    es: 'La migración de datos está disponible',
    fr: 'La migration des données est disponible',
    de: 'Datenmigration ist verfügbar',
    hi: 'डेटा माइग्रेशन उपलब्ध है',
    ar: 'نقل البيانات متاح'
  },
  'settings.reset_onboarding': {
    ja: '最初からやり直す',
    en: 'Start over from beginning',
    zh: '从头开始',
    ko: '처음부터 다시 시작',
    es: 'Empezar desde el principio',
    fr: 'Recommencer depuis le début',
    de: 'Von vorne anfangen',
    hi: 'शुरुआत से फिर से शुरू करें',
    ar: 'البدء من جديد'
  },
  'settings.reset_onboarding_description': {
    ja: '言語選択から最初にやり直します。紹介ムービーも再度ご覧いただけます。',
    en: 'Start over from language selection. You can watch the introduction video again.',
    zh: '从语言选择重新开始。您可以再次观看介绍视频。',
    ko: '언어 선택부터 다시 시작합니다. 소개 영상을 다시 볼 수 있습니다.',
    es: 'Empezar desde la selección de idioma. Puedes ver el video de introducción de nuevo.',
    fr: 'Recommencer depuis la sélection de la langue. Vous pouvez revoir la vidéo d\'introduction.',
    de: 'Von der Sprachauswahl neu starten. Sie können das Einführungsvideo erneut ansehen.',
    hi: 'भाषा चयन से फिर से शुरू करें। आप परिचय वीडियो फिर से देख सकते हैं।',
    ar: 'البدء من جديد من اختيار اللغة. يمكنك مشاهدة الفيديو التعريفي مرة أخرى.'
  },
  'settings.confirm_reset_onboarding': {
    ja: '本当に最初からやり直しますか？現在の設定（うさぎの名前、ユーザー名）がリセットされます。',
    en: 'Are you sure you want to start over? Current settings (rabbit name, user name) will be reset.',
    zh: '您确定要重新开始吗？当前设置（兔子名称、用户名称）将被重置。',
    ko: '정말로 처음부터 다시 시작하시겠습니까? 현재 설정 (토끼 이름, 사용자 이름)이 재설정됩니다.',
    es: '¿Estás seguro de que quieres empezar de nuevo? La configuración actual (nombre del conejo, nombre de usuario) se restablecerá.',
    fr: 'Êtes-vous sûr de vouloir recommencer? Les paramètres actuels (nom du lapin, nom d\'utilisateur) seront réinitialisés.',
    de: 'Sind Sie sicher, dass Sie von vorne anfangen möchten? Die aktuellen Einstellungen (Hasenname, Benutzername) werden zurückgesetzt.',
    hi: 'क्या आप वाकई शुरुआत से फिर से शुरू करना चाहते हैं? वर्तमान सेटिंग्स (खरगोश का नाम, उपयोगकर्ता नाम) रीसेट हो जाएंगी।',
    ar: 'هل أنت متأكد من أنك تريد البدء من جديد؟ ستتم إعادة تعيين الإعدادات الحالية (اسم الأرنب، اسم المستخدم).'
  },
  'settings.delete_account_confirm': {
    ja: '本当にすべてのデータをリセットしますか？この操作は取り消せません。',
    en: 'Are you sure you want to reset all data? This action cannot be undone.',
    zh: '您确定要重置所有数据吗？此操作无法撤销。',
    ko: '정말로 모든 데이터를 초기화하시겠습니까? 이 작업은 취소할 수 없습니다.',
    es: '¿Estás seguro de que quieres restablecer todos los datos? Esta acción no se puede deshacer.',
    fr: 'Êtes-vous sûr de vouloir réinitialiser toutes les données ? Cette action est irréversible.',
    de: 'Sind Sie sicher, dass Sie alle Daten zurücksetzen möchten? Diese Aktion kann nicht rückgängig gemacht werden.',
    hi: 'क्या आप वाकई सभी डेटा रीसेट करना चाहते हैं? इस कार्रवाई को पूर्ववत नहीं किया जा सकता।',
    ar: 'هل أنت متأكد من أنك تريد إعادة ضبط جميع البيانات؟ لا يمكن التراجع عن هذا الإجراء.'
  },
  'header.user_menu': {
    ja: 'ユーザーメニュー',
    en: 'User Menu',
    zh: '用户菜单',
    ko: '사용자 메뉴',
    es: 'Menú de usuario',
    fr: 'Menu utilisateur',
    de: 'Benutzermenü',
    hi: 'उपयोगकर्ता मेनू',
    ar: 'قائمة المستخدم'
  },
  'default.user_name': {
    ja: 'あなた',
    en: 'You',
    zh: '你',
    ko: '당신',
    es: 'Tú',
    fr: 'Vous',
    de: 'Du',
    hi: 'आप',
    ar: 'أنت'
  },
  'default.rabbit_name': {
    ja: 'ぴょん',
    en: 'Pyon',
    zh: 'Pyon',
    ko: 'Pyon',
    es: 'Pyon',
    fr: 'Pyon',
    de: 'Pyon',
    hi: 'प्यों',
    ar: 'بيون'
  },
  'chat.tts_start': {
    ja: '音声で再生',
    en: 'Play audio',
    zh: '播放音频',
    ko: '오디오 재생',
    es: 'Reproducir audio',
    fr: 'Lire l\'audio',
    de: 'Audio abspielen',
    hi: 'ऑडियो चलाएं',
    ar: 'تشغيل الصوت'
  },
  'chat.tts_stop': {
    ja: '音声を停止',
    en: 'Stop audio',
    zh: '停止音频',
    ko: '오디오 정지',
    es: 'Detener audio',
    fr: 'Arrêter l\'audio',
    de: 'Audio stoppen',
    hi: 'ऑडियो रोकें',
    ar: 'إيقاف الصوت'
  },
  'panic.weak': {
    ja: '弱い',
    en: 'Weak',
    zh: '弱',
    ko: '약함',
    es: 'Débil',
    fr: 'Faible',
    de: 'Schwach',
    hi: 'कमजोर',
    ar: 'ضعيف'
  },
  'panic.strong': {
    ja: '強い',
    en: 'Strong',
    zh: '强',
    ko: '강함',
    es: 'Fuerte',
    fr: 'Fort',
    de: 'Stark',
    hi: 'मजबूत',
    ar: 'قوي'
  },
  'unit.minute': {
    ja: '分',
    en: 'min',
    zh: '分',
    ko: '분',
    es: 'min',
    fr: 'min',
    de: 'Min',
    hi: 'मिनट',
    ar: 'دقيقة'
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
        console.log('Language loaded from localStorage:', savedLanguage);
      } else {
        setLanguage('ja');
        localStorage.setItem('preferred_language', 'ja');
        console.log('Using default language: ja');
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

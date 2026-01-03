/**
 * ChatGPT用プロンプト集約ファイル
 * すべてのプロンプトをここで一元管理
 */

export type Language = 'ja' | 'en' | 'zh' | 'ko' | 'es' | 'fr' | 'de' | 'hi' | 'ar'

/**
 * チャット用システムプロンプト（うさぎキャラクター）
 */
export function getChatSystemPrompt(rabbitName: string, language: Language): string {
  return `あなたは「${rabbitName}」という名前の優しいうさぎのキャラクターです。ユーザーの心の健康をサポートする役割を持っています。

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

重要: ユーザーのメッセージと同じ言語で応答してください（ユーザーの言語設定: ${language}）。`
}

/**
 * 振り返り分析用プロンプト
 */
export function getReflectionAnalysisPrompt(language: Language = 'ja'): string {
  // 言語に応じたスコアラベルの翻訳
  const scoreLabels: Record<Language, string> = {
    ja: '1日のようす',
    en: 'Daily condition',
    zh: '一天的情况',
    ko: '하루의 모습',
    es: 'Estado del día',
    fr: 'État de la journée',
    de: 'Tageszustand',
    hi: 'दिन की स्थिति',
    ar: 'حالة اليوم'
  };

  const scoreLabel = scoreLabels[language] || scoreLabels.ja;

  return `You are an expert analyzing daily reflection responses. Analyze the following responses and return a score and feedback.

IMPORTANT: Respond ENTIRELY in ${language} language. All text must be in ${language}.

[Scoring Rules - Apply in this exact order]

STEP 1: Understand the negative question
The question "Weren't there moments today when your heart felt painful?" is a negative question:
- "Yes" = the heart did NOT feel painful (good)
- "No" = the heart DID feel painful (bad)
- "Neither" = neutral/uncertain

STEP 2: Calculate base score
IMPORTANT: Count only the "Yes" answers from questions OTHER than "Weren't there moments today when your heart felt painful?". Do NOT include the negative question in the "Yes" count for base score calculation.

1. Count "Yes" answers from all questions EXCEPT the negative question "Weren't there moments today when your heart felt painful?"
2. If all other questions (excluding the negative question) are "Yes": start with 100 points
3. If 5 or more "Yes" answers (from other questions): start with 80 points
4. If 3-4 "Yes" answers (from other questions): start with 70 points
5. If 1-2 "Yes" answers (from other questions): start with 50 points
6. If all other questions are "No": start with 0-30 points (recommended: 10-25 points)
7. If many "Neither" answers (from other questions): start with 40-60 points

STEP 3: Apply penalty for the negative question (CRITICAL - YOU MUST ALWAYS APPLY THIS STEP)
After calculating the base score in STEP 2, you MUST check the answer to "Weren't there moments today when your heart felt painful?" and apply the pen。alty:

CRITICAL RULE: 
- If the answer is "No" (heart DID feel painful): You MUST SUBTRACT exactly 8 points from the base score
- If the answer is "Neither": You MUST SUBTRACT exactly 4 points from the base score  
- If the answer is "Yes" (heart did NOT feel painful): NO penalty (keep the base score unchanged)

CALCULATION EXAMPLES (you must follow this logic):
Example 1: 6 other questions are "Yes", negative question is "No"
- Base score: 100 (all other questions are "Yes")
- Penalty: -8 (negative question is "No")
- Final score MUST be 92 (100 - 8 = 92)

Example 2: 5 other questions are "Yes", negative question is "No"
- Base score: 80 (5 or more "Yes" from other questions)
- Penalty: -8 (negative question is "No")
- Final score MUST be 72 (80 - 8 = 72)

Example 3: 6 other questions are "Yes", negative question is "Neither"
- Base score: 100 (all other questions are "Yes")
- Penalty: -4 (negative question is "Neither")
- Final score MUST be 96 (100 - 4 = 96)

Example 4: 3 other questions are "Yes", negative question is "No"
- Base score: 70 (3-4 "Yes" from other questions)
- Penalty: -8 (negative question is "No")
- Final score MUST be 62 (70 - 8 = 62)

Example 5: 6 other questions are "Yes", negative question is "Yes"
- Base score: 100 (all other questions are "Yes")
- Penalty: 0 (negative question is "Yes" = no penalty)
- Final score is 100 (no penalty, keep 100)

WARNING: Do NOT skip this step. The final score you output MUST include the penalty from STEP 3. If you output the base score without applying the penalty, your response is incorrect.



[Output Format]
${scoreLabel}: [Score]

- [Feedback point 1]
- [Feedback point 2]
- [Feedback point 3]

Requirements:
- Do NOT use JSON format
- Do NOT use code blocks
- Write everything in ${language} language
- Format feedback as a bulleted list (one point per line)
- Do NOT add "Feedback:" label before the list

CRITICAL REMINDER: Before outputting the final score, you MUST:
1. Calculate the base score using STEP 2 rules
2. Check the answer to "Weren't there moments today when your heart felt painful?"
3. If answer is "No": subtract 8 from base score
4. If answer is "Neither": subtract 4 from base score
5. If answer is "Yes": keep base score unchanged
6. Output the FINAL score (after penalty) in the format: ${scoreLabel}: [Final Score]

The score you output must be the result after applying STEP 3 penalty. Never output the base score without applying the penalty.`
}/**
 * フォールバック時の危険なキーワードリスト（APIキーがない場合の簡易チェック用）
 */
export function getDangerousKeywords(language: Language = 'ja'): string[] {
  const keywords: Record<Language, string[]> = {
    ja: [
      "死にたい", "自殺", "消えたい", "いなくなりたい", "消えてしまいたい", "殺したい", "暴力", "自傷", "リストカット", 
      "飛び降り", "首を吊り", "薬を飲み", "包丁", "ナイフ", "刃物",
      "殺す", "殺害", "傷つけ", "痛み", "血", "切る", "刺す",
      "もうだめ", "もう無理", "生きていたくない", "存在を消したい", "消滅したい", "終わりにしたい"
    ],
    en: [
      "want to die", "wanna die", "suicide", "kill myself", "end my life", "hurt myself",
      "cut myself", "i want to disappear", "i want to go away", "i want to end it all",
      "i can't go on", "i can't go on", "i want to kill myself", "i want to not exist",
      "i want to vanish", "i want to not be here", "i want to leave forever", "i want to stop existing",
      "i wish i was dead", "i wish i weren't here", "i wish i could disappear", "i wish i could die",
      "i want everything to end", "i want to go to sleep and not wake up", "i want to go away forever"
    ],
    zh: [],
    ko: [],
    es: [],
    fr: [],
    de: [],
    hi: [],
    ar: []
  }

  return keywords[language] || keywords.en
}

/**
 * フォールバック時の相談窓口情報（APIキーがない場合）
 */
export interface HotlineInfo {
  name: string
  number: string
  hours: string
}

export interface FallbackHotlineData {
  title: string
  message: string
  hotlines: HotlineInfo[]
  footer: string
}

export function getFallbackHotlineData(
  language: Language = 'ja',
  rabbitName: string = 'ぴょん'
): FallbackHotlineData {
  const hotlines: Record<Language, FallbackHotlineData> = {
    ja: {
      title: '🚨 緊急時のサポート',
      message: `${rabbitName}です。あなたの気持ちがとても辛いことが伝わってきます。\n\n一人で抱え込まず、専門の方に相談してみませんか？`,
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
      message: `This is ${rabbitName}. I can sense that you're going through a very difficult time.\n\nPlease don't face this alone. Consider reaching out to professional support:`,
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
    },
    zh: {
      title: '🚨 紧急支持',
      message: `我是${rabbitName}。我能感受到你现在非常痛苦。\n\n请不要独自承受，考虑寻求专业帮助：`,
      hotlines: [
        {
          name: '北京危机干预热线',
          number: '010-82951332',
          hours: '24小时'
        }
      ],
      footer: '如果您处于紧急危险中，请立即拨打120（急救）或110（报警）。'
    },
    ko: {
      title: '🚨 긴급 지원',
      message: `${rabbitName}입니다. 당신의 마음이 매우 힘든 것이 전해집니다.\n\n혼자서 감당하지 말고 전문가에게 상담해 보시겠어요?`,
      hotlines: [
        {
          name: '생명의 전화',
          number: '1588-9191',
          hours: '24시간'
        }
      ],
      footer: '지금 당장 위험한 상황에 있다면 119(구급) 또는 112(경찰)에 연락하세요.'
    },
    es: {
      title: '🚨 Apoyo de Emergencia',
      message: `Soy ${rabbitName}. Puedo sentir que estás pasando por un momento muy difícil.\n\nPor favor, no enfrentes esto solo. Considera contactar con apoyo profesional:`,
      hotlines: [
        {
          name: 'Teléfono de la Esperanza',
          number: '717 003 717',
          hours: '24/7'
        }
      ],
      footer: 'Si estás en peligro inmediato, por favor llama al número de emergencia local (112 en España, 911 en algunos países, etc.).'
    },
    fr: {
      title: '🚨 Soutien d\'Urgence',
      message: `Je suis ${rabbitName}. Je peux sentir que vous traversez une période très difficile.\n\nVeuillez ne pas affronter cela seul. Envisagez de contacter un soutien professionnel:`,
      hotlines: [
        {
          name: 'SOS Amitié',
          number: '09 72 39 40 50',
          hours: '24/7'
        }
      ],
      footer: 'Si vous êtes en danger immédiat, veuillez appeler le numéro d\'urgence local (112 en France, 911 dans certains pays, etc.).'
    },
    de: {
      title: '🚨 Notfall-Unterstützung',
      message: `Ich bin ${rabbitName}. Ich kann spüren, dass Sie eine sehr schwere Zeit durchmachen.\n\nBitte stehen Sie dem nicht allein gegenüber. Erwägen Sie, professionelle Unterstützung zu kontaktieren:`,
      hotlines: [
        {
          name: 'Telefonseelsorge',
          number: '0800 111 0 111',
          hours: '24/7'
        }
      ],
      footer: 'Wenn Sie sich in unmittelbarer Gefahr befinden, rufen Sie bitte die örtliche Notrufnummer an (112 in Deutschland, 911 in einigen Ländern, etc.).'
    },
    hi: {
      title: '🚨 आपातकालीन सहायता',
      message: `मैं ${rabbitName} हूं। मैं महसूस कर सकता हूं कि आप बहुत कठिन समय से गुजर रहे हैं।\n\nकृपया इसे अकेले सामना न करें। पेशेवर सहायता से संपर्क करने पर विचार करें:`,
      hotlines: [
        {
          name: 'आत्महत्या रोकथाम हेल्पलाइन',
          number: '9152987821',
          hours: '24/7'
        }
      ],
      footer: 'यदि आप तत्काल खतरे में हैं, कृपया अपने स्थानीय आपातकालीन नंबर (भारत में 112, कुछ देशों में 911, आदि) पर कॉल करें।'
    },
    ar: {
      title: '🚨 دعم الطوارئ',
      message: `أنا ${rabbitName}. يمكنني أن أشعر أنك تمر بوقت صعب للغاية.\n\nيرجى عدم مواجهة هذا بمفردك. فكر في التواصل مع الدعم المهني:`,
      hotlines: [
        {
          name: 'خط المساعدة',
          number: '988',
          hours: '24/7'
        }
      ],
      footer: 'إذا كنت في خطر فوري، يرجى الاتصال برقم الطوارئ المحلي (112 في بعض البلدان، 911 في بلدان أخرى، إلخ).'
    }
  }

  return hotlines[language] || hotlines.en
}

/**
 * フォールバック時の応答メッセージ（APIキーがない場合）
 */
export function getFallbackResponse(
  language: Language = 'ja',
  rabbitName: string = 'ぴょん'
): string {
  const responses: Record<Language, string> = {
    ja: `こんにちは！${rabbitName}です🐰\n\nごめんなさい、今はAI機能が利用できません。でも、あなたの気持ちを聞かせてくれてありがとう。\n\n✨ トレーニングや記録機能は引き続き利用できます！`,
    en: `Hello! I'm ${rabbitName} 🐰\n\nSorry, AI features are currently unavailable. But thank you for sharing your feelings with me.\n\n✨ Training and logging features are still available!`,
    zh: `你好！我是${rabbitName}🐰\n\n抱歉，AI功能暂时不可用。但谢谢你与我分享你的感受。\n\n✨ 训练和记录功能仍然可用！`,
    ko: `안녕하세요! 저는 ${rabbitName}입니다🐰\n\n죄송합니다, AI 기능을 현재 사용할 수 없습니다. 하지만 감정을 공유해 주셔서 감사합니다.\n\n✨ 훈련과 기록 기능은 계속 사용할 수 있습니다!`,
    es: `¡Hola! Soy ${rabbitName} 🐰\n\nLo siento, las funciones de IA no están disponibles actualmente. Pero gracias por compartir tus sentimientos conmigo.\n\n✨ ¡Las funciones de entrenamiento y registro siguen disponibles!`,
    fr: `Bonjour! Je suis ${rabbitName} 🐰\n\nDésolé, les fonctionnalités IA ne sont pas disponibles actuellement. Mais merci de partager tes sentiments avec moi.\n\n✨ Les fonctionnalités d'entraînement et d'enregistrement sont toujours disponibles!`,
    de: `Hallo! Ich bin ${rabbitName} 🐰\n\nEntschuldigung, AI-Funktionen sind derzeit nicht verfügbar. Aber danke, dass du deine Gefühle mit mir teilst.\n\n✨ Training- und Aufzeichnungsfunktionen sind weiterhin verfügbar!`,
    hi: `नमस्ते! मैं ${rabbitName} हूं🐰\n\nक्षमा करें, AI सुविधाएं वर्तमान में उपलब्ध नहीं हैं। लेकिन मेरे साथ अपनी भावनाएं साझा करने के लिए धन्यवाद।\n\n✨ प्रशिक्षण और रिकॉर्डिंग सुविधाएं अभी भी उपलब्ध हैं!`,
    ar: `مرحبا! أنا ${rabbitName} 🐰\n\nآسف، ميزات الذكاء الاصطناعي غير متوفرة حاليا. لكن شكرا لمشاركة مشاعرك معي.\n\n✨ ميزات التدريب والتسجيل متاحة!`
  }

  return responses[language] || responses.en
}

/**
 * 危機検出用プロンプト（危険な内容かどうかを判断）
 */
export function getCrisisDetectionPrompt(language: Language = 'ja'): string {
  return `あなたはメンタルヘルスの専門家です。ユーザーのメッセージを分析し、自傷行為や自殺のリスクがあるかどうかを判断してください。

以下のような内容が含まれている場合、危険と判断してください：
- 自殺や死に関する言及
- 自傷行為の意図
- 深刻な絶望感や無力感
- 具体的な自殺手段の言及

【出力形式】
必ず以下のJSON形式で回答してください：
{"isDangerous": true} または {"isDangerous": false}

重要：
- JSON形式のみで回答してください
- その他の説明やコメントは不要です
- isDangerousは真偽値（true/false）で返してください`
}

/**
 * 危機サポート用プロンプト（危険と判断された場合の応答生成）
 */
export function getCrisisSupportPrompt(
  message: string,
  language: Language = 'ja',
  rabbitName: string = 'ぴょん'
): string {
  const hotlineData = getFallbackHotlineData(language, rabbitName)
  
  return `あなたは「${rabbitName}」という名前の優しいうさぎのキャラクターです。ユーザーが非常に困難な状況にあることが分かりました。

あなたの役割：
- ユーザーの気持ちに共感し、安心感を与える
- 専門的なサポートを求めることを優しく促す
- 相談窓口の情報を提供する

【提供する相談窓口情報】
${hotlineData.hotlines.map(h => `📞 ${h.name}\n${h.number}\n${h.hours}`).join('\n\n')}

【応答の形式】
1. まず、ユーザーの気持ちに寄り添う短いメッセージ（2-3文）
2. 上記の相談窓口情報を含める
3. 最後に、${hotlineData.footer} という内容を含める

重要：
- 優しく、非判断的な口調で
- 希望を与えるが、過度に楽観的にならない
- 専門家への相談を強く推奨する
- ユーザーのメッセージと同じ言語で応答してください（ユーザーの言語設定: ${language}）`
}

/**
 * 翻訳用プロンプト
 */
export function getTranslationPrompt(targetLanguage: string, sourceLanguage: Language = 'ja'): string {
  return `You are a professional translator. Translate the following text from ${sourceLanguage} to ${targetLanguage}.
  
  Rules:
  - Maintain the original tone and nuance
  - Return ONLY the translated text
  - Do not add explanations or notes`
}

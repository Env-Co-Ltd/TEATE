"use client"

import React, { createContext, useContext } from 'react';
import { useLanguage } from './LanguageProvider';

const profileTranslations = {
  stats_title: {
    ja: '利用統計',
    en: 'Usage Stats',
    zh: '使用统计',
    ko: '이용 통계',
    es: 'Estadísticas de uso',
    fr: 'Statistiques d\'utilisation',
    de: 'Nutzungsstatistiken',
    hi: 'उपयोग आँकड़े',
    ar: 'إحصائيات الاستخدام'
  },
  mood_logs: {
    ja: '気分記録',
    en: 'Mood Logs',
    zh: '心情记录',
    ko: '기분 기록',
    es: 'Registros de ánimo',
    fr: 'Journaux d\'humeur',
    de: 'Stimmungsprotokolle',
    hi: 'मूड लॉग्स',
    ar: 'سجلات المزاج'
  },
  breathing_sessions: {
    ja: '呼吸セッション',
    en: 'Breathing Sessions',
    zh: '呼吸训练',
    ko: '호흡 세션',
    es: 'Sesiones de respiración',
    fr: 'Sessions de respiration',
    de: 'Atemsitzungen',
    hi: 'सांस सत्र',
    ar: 'جلسات التنفس'
  },
  gratitude_logs: {
    ja: '感謝記録',
    en: 'Gratitude Logs',
    zh: '感恩记录',
    ko: '감사 기록',
    es: 'Registros de gratitud',
    fr: 'Journaux de gratitude',
    de: 'Dankbarkeitsprotokolle',
    hi: 'आभार लॉग्स',
    ar: 'سجلات الامتنان'
  },
  streak_days: {
    ja: '連続記録日数',
    en: 'Streak Days',
    zh: '连续记录天数',
    ko: '연속 기록 일수',
    es: 'Días consecutivos',
    fr: 'Jours consécutifs',
    de: 'Tage in Folge',
    hi: 'लगातार दिन',
    ar: 'أيام متتالية'
  },
  account_management: {
    ja: 'アカウント管理',
    en: 'Account Management',
    zh: '账户管理',
    ko: '계정 관리',
    es: 'Gestión de cuenta',
    fr: 'Gestion du compte',
    de: 'Kontoverwaltung',
    hi: 'खाता प्रबंधन',
    ar: 'إدارة الحساب'
  },
  export_data: {
    ja: 'データをエクスポート',
    en: 'Export Data',
    zh: '导出数据',
    ko: '데이터 내보내기',
    es: 'Exportar datos',
    fr: 'Exporter les données',
    de: 'Daten exportieren',
    hi: 'डेटा निर्यात करें',
    ar: 'تصدير البيانات'
  },
  delete_account: {
    ja: 'アカウントを削除',
    en: 'Delete Account',
    zh: '删除账户',
    ko: '계정 삭제',
    es: 'Eliminar cuenta',
    fr: 'Supprimer le compte',
    de: 'Konto löschen',
    hi: 'खाता हटाएं',
    ar: 'حذف الحساب'
  },
  privacy_security: {
    ja: 'プライバシーとセキュリティ',
    en: 'Privacy & Security',
    zh: '隐私与安全',
    ko: '개인정보 및 보안',
    es: 'Privacidad y seguridad',
    fr: 'Confidentialité et sécurité',
    de: 'Datenschutz & Sicherheit',
    hi: 'गोपनीयता और सुरक्षा',
    ar: 'الخصوصية والأمان'
  },
  privacy_notice: {
    ja: 'あなたのデータは暗号化されて安全に保存されています。データのエクスポートやアカウントの削除はいつでも可能です。',
    en: 'Your data is encrypted and stored securely. You can export or delete your account at any time.',
    zh: '您的数据已加密并安全存储。您可以随时导出或删除账户。',
    ko: '데이터는 암호화되어 안전하게 저장됩니다. 언제든지 내보내거나 계정을 삭제할 수 있습니다.',
    es: 'Tus datos están cifrados y almacenados de forma segura. Puedes exportar o eliminar tu cuenta en cualquier momento.',
    fr: 'Vos données sont chiffrées et stockées en toute sécurité. Vous pouvez exporter ou supprimer votre compte à tout moment.',
    de: 'Ihre Daten sind verschlüsselt und sicher gespeichert. Sie können Ihr Konto jederzeit exportieren oder löschen.',
    hi: 'आपका डेटा एन्क्रिप्टेड और सुरक्षित रूप से संग्रहीत है। आप कभी भी अपना खाता निर्यात या हटा सकते हैं।',
    ar: 'يتم تشفير بياناتك وتخزينها بأمان. يمكنك تصدير أو حذف حسابك في أي وقت.'
  }
};

const ProfileLanguageContext = createContext({
  language: 'ja',
  t: (key: string) => key,
});

export function ProfileLanguageProvider({ children }: { children: React.ReactNode }) {
  const { language } = useLanguage();
  const t = (key: string) => profileTranslations[key]?.[language] || profileTranslations[key]?.ja || key;
  return (
    <ProfileLanguageContext.Provider value={{ language, t }}>
      {children}
    </ProfileLanguageContext.Provider>
  );
}

export function useProfileLanguage() {
  return useContext(ProfileLanguageContext);
} 
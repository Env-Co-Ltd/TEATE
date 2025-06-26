"use client"

import React, { createContext, useContext } from 'react';
import { useLanguage } from './LanguageProvider';

const profileTranslations: any = {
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
    ja: '記録',
    en: 'Records',
    zh: '记录',
    ko: '기록',
    es: 'Registros',
    fr: 'Enregistrements',
    de: 'Aufzeichnungen',
    hi: 'रिकॉर्ड',
    ar: 'السجلات'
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
  },
  member_since: {
    ja: 'から利用',
    en: 'Member since',
    zh: '注册于',
    ko: '가입일',
    es: 'Miembro desde',
    fr: 'Membre depuis',
    de: 'Mitglied seit',
    hi: 'सदस्य बनने की तारीख',
    ar: 'عضو منذ'
  },
  confirm_delete_account: {
    ja: '本当にアカウントを削除しますか？この操作は取り消せません。',
    en: 'Are you sure you want to delete your account? This action cannot be undone.',
    zh: '您确定要删除账户吗？此操作无法撤销。',
    ko: '정말로 계정을 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.',
    es: '¿Estás seguro de que quieres eliminar tu cuenta? Esta acción no se puede deshacer.',
    fr: 'Êtes-vous sûr de vouloir supprimer votre compte ? Cette action ne peut pas être annulée.',
    de: 'Sind Sie sicher, dass Sie Ihr Konto löschen möchten? Diese Aktion kann nicht rückgängig gemacht werden.',
    hi: 'क्या आप वाकई अपना खाता हटाना चाहते हैं? यह क्रिया पूर्ववत नहीं की जा सकती।',
    ar: 'هل أنت متأكد من أنك تريد حذف حسابك؟ لا يمكن التراجع عن هذا الإجراء.'
  },
  delete_account_failed: {
    ja: 'アカウントの削除に失敗しました。',
    en: 'Failed to delete account.',
    zh: '删除账户失败。',
    ko: '계정 삭제에 실패했습니다.',
    es: 'Error al eliminar la cuenta.',
    fr: 'Échec de la suppression du compte.',
    de: 'Konto konnte nicht gelöscht werden.',
    hi: 'खाता हटाने में विफल।',
    ar: 'فشل في حذف الحساب.'
  },
  export_data_failed: {
    ja: 'データのエクスポートに失敗しました。',
    en: 'Failed to export data.',
    zh: '导出数据失败。',
    ko: '데이터 내보내기에 실패했습니다.',
    es: 'Error al exportar datos.',
    fr: 'Échec de l\'exportation des données.',
    de: 'Datenexport fehlgeschlagen.',
    hi: 'डेटा निर्यात करने में विफल।',
    ar: 'فشل في تصدير البيانات.'
  },
  final_delete_confirmation: {
    ja: '本当にアカウントを削除しますか？この操作は取り消せません。',
    en: 'Are you really sure you want to delete your account? This action cannot be undone.',
    zh: '您真的确定要删除账户吗？此操作无法撤销。',
    ko: '정말로 계정을 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.',
    es: '¿Realmente estás seguro de que quieres eliminar tu cuenta? Esta acción no se puede deshacer.',
    fr: 'Êtes-vous vraiment sûr de vouloir supprimer votre compte ? Cette action ne peut pas être annulée.',
    de: 'Sind Sie wirklich sicher, dass Sie Ihr Konto löschen möchten? Diese Aktion kann nicht rückgängig gemacht werden.',
    hi: 'क्या आप वास्तव में अपना खाता हटाना चाहते हैं? यह क्रिया पूर्ववत नहीं की जा सकती।',
    ar: 'هل أنت متأكد حقًا من أنك تريد حذف حسابك؟ لا يمكن التراجع عن هذا الإجراء.'
  },
  account_deleted_success: {
    ja: 'アカウントが正常に削除されました。ご利用いただきありがとうございました。',
    en: 'Account deleted successfully. Thank you for using our service.',
    zh: '账户已成功删除。感谢您使用我们的服务。',
    ko: '계정이 성공적으로 삭제되었습니다. 서비스를 이용해 주셔서 감사합니다.',
    es: 'Cuenta eliminada exitosamente. Gracias por usar nuestro servicio.',
    fr: 'Compte supprimé avec succès. Merci d\'avoir utilisé notre service.',
    de: 'Konto erfolgreich gelöscht. Vielen Dank, dass Sie unseren Service genutzt haben.',
    hi: 'खाता सफलतापूर्वक हटा दिया गया। हमारी सेवा का उपयोग करने के लिए धन्यवाद।',
    ar: 'تم حذف الحساب بنجاح. شكرًا لاستخدام خدمتنا.'
  },
  exporting: {
    ja: 'エクスポート中...',
    en: 'Exporting...',
    zh: '导出中...',
    ko: '내보내는 중...',
    es: 'Exportando...',
    fr: 'Exportation...',
    de: 'Exportiere...',
    hi: 'निर्यात कर रहे हैं...',
    ar: 'جاري التصدير...'
  },
  logging_out: {
    ja: 'ログアウト中...',
    en: 'Logging out...',
    zh: '退出中...',
    ko: '로그아웃 중...',
    es: 'Cerrando sesión...',
    fr: 'Déconnexion...',
    de: 'Abmelden...',
    hi: 'लॉग आउट कर रहे हैं...',
    ar: 'جاري تسجيل الخروج...'
  },
  deleting: {
    ja: '削除中...',
    en: 'Deleting...',
    zh: '删除中...',
    ko: '삭제 중...',
    es: 'Eliminando...',
    fr: 'Suppression...',
    de: 'Löschen...',
    hi: 'हटा रहे हैं...',
    ar: 'جاري الحذف...'
  }
};

const ProfileLanguageContext = createContext<any>({
  language: 'ja',
  t: (key: string) => key,
});

export function ProfileLanguageProvider({ children }: { children: React.ReactNode }) {
  const { language } = useLanguage();
  
  console.log('ProfileLanguageProvider - Current language:', language);
  
  const t = (key: string): string => {
    console.log(`ProfileLanguageProvider - Translating key: ${key} for language: ${language}`);
    const translation = profileTranslations[key];
    console.log('ProfileLanguageProvider - Translation object:', translation);
    
    if (!translation) {
      console.log(`ProfileLanguageProvider - No translation found for key: ${key}`);
      return key;
    }
    
    const result = translation[language] || translation['ja'] || key;
    console.log(`ProfileLanguageProvider - Translation result: ${result}`);
    return result;
  };

  return (
    <ProfileLanguageContext.Provider value={{ language, t }}>
      {children}
    </ProfileLanguageContext.Provider>
  );
}

export function useProfileLanguage() {
  return useContext(ProfileLanguageContext);
} 
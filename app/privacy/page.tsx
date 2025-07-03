'use client'

import { useLanguage } from '../providers/LanguageProvider'
import { Header } from '../components/Header'
import { motion } from 'framer-motion'

export default function PrivacyPage() {
  const { t } = useLanguage()

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/20 via-background to-secondary/20">
      <Header />
      
      <div className="container mx-auto px-4 py-8 pt-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-4xl mx-auto bg-white rounded-2xl shadow-xl p-8"
        >
          <h1 className="text-3xl font-bold text-text mb-6">
            {t('privacy.title')}
          </h1>
          
          <div className="prose prose-lg max-w-none text-text">
            <p className="text-sm text-gray-600 mb-6">
              {t('privacy.last_updated')}: 2025年6月30日
            </p>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">{t('privacy.overview.title')}</h2>
              <p className="mb-4">{t('privacy.overview.content')}</p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">{t('privacy.data_collection.title')}</h2>
              <p className="mb-4">{t('privacy.data_collection.content')}</p>
              <ul className="list-disc pl-6 mb-4">
                <li>{t('privacy.data_collection.mood')}</li>
                <li>{t('privacy.data_collection.chat')}</li>
                <li>{t('privacy.data_collection.breathing')}</li>
                <li>{t('privacy.data_collection.usage')}</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">{t('privacy.data_use.title')}</h2>
              <p className="mb-4">{t('privacy.data_use.content')}</p>
              <ul className="list-disc pl-6 mb-4">
                <li>{t('privacy.data_use.personalization')}</li>
                <li>{t('privacy.data_use.improvement')}</li>
                <li>{t('privacy.data_use.support')}</li>
                <li>{t('privacy.data_use.security')}</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">{t('privacy.data_sharing.title')}</h2>
              <p className="mb-4">{t('privacy.data_sharing.content')}</p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">{t('privacy.data_security.title')}</h2>
              <p className="mb-4">{t('privacy.data_security.content')}</p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">{t('privacy.user_rights.title')}</h2>
              <p className="mb-4">{t('privacy.user_rights.content')}</p>
              <ul className="list-disc pl-6 mb-4">
                <li>{t('privacy.user_rights.access')}</li>
                <li>{t('privacy.user_rights.correction')}</li>
                <li>{t('privacy.user_rights.deletion')}</li>
                <li>{t('privacy.user_rights.portability')}</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">{t('privacy.cookies.title')}</h2>
              <p className="mb-4">{t('privacy.cookies.content')}</p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">{t('privacy.children.title')}</h2>
              <p className="mb-4">{t('privacy.children.content')}</p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">{t('privacy.changes.title')}</h2>
              <p className="mb-4">{t('privacy.changes.content')}</p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">{t('privacy.contact.title')}</h2>
              <p className="mb-4">{t('privacy.contact.content')}</p>
              <p className="text-sm text-gray-600">
                Email: dev-supuport@teate.help
              </p>
            </section>
          </div>
        </motion.div>
      </div>
    </div>
  )
} 
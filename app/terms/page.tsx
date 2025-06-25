'use client'

import { useLanguage } from '../providers/LanguageProvider'
import { Header } from '../components/Header'
import { motion } from 'framer-motion'

export default function TermsPage() {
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
            {t('terms.title')}
          </h1>
          
          <div className="prose prose-lg max-w-none text-text">
            <p className="text-sm text-gray-600 mb-6">
              {t('terms.last_updated')}: 2024年1月17日
            </p>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">{t('terms.acceptance.title')}</h2>
              <p className="mb-4">{t('terms.acceptance.content')}</p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">{t('terms.service_description.title')}</h2>
              <p className="mb-4">{t('terms.service_description.content')}</p>
              <ul className="list-disc pl-6 mb-4">
                <li>{t('terms.service_description.mood_tracking')}</li>
                <li>{t('terms.service_description.chat_support')}</li>
                <li>{t('terms.service_description.breathing_exercises')}</li>
                <li>{t('terms.service_description.mental_health_tools')}</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">{t('terms.user_obligations.title')}</h2>
              <p className="mb-4">{t('terms.user_obligations.content')}</p>
              <ul className="list-disc pl-6 mb-4">
                <li>{t('terms.user_obligations.accurate_info')}</li>
                <li>{t('terms.user_obligations.responsible_use')}</li>
                <li>{t('terms.user_obligations.no_illegal_activity')}</li>
                <li>{t('terms.user_obligations.respect_others')}</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">{t('terms.intellectual_property.title')}</h2>
              <p className="mb-4">{t('terms.intellectual_property.content')}</p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">{t('terms.privacy.title')}</h2>
              <p className="mb-4">{t('terms.privacy.content')}</p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">{t('terms.disclaimer.title')}</h2>
              <p className="mb-4">{t('terms.disclaimer.content')}</p>
              <p className="mb-4">{t('terms.disclaimer.medical_advice')}</p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">{t('terms.limitation_liability.title')}</h2>
              <p className="mb-4">{t('terms.limitation_liability.content')}</p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">{t('terms.termination.title')}</h2>
              <p className="mb-4">{t('terms.termination.content')}</p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">{t('terms.governing_law.title')}</h2>
              <p className="mb-4">{t('terms.governing_law.content')}</p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">{t('terms.changes.title')}</h2>
              <p className="mb-4">{t('terms.changes.content')}</p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">{t('terms.contact.title')}</h2>
              <p className="mb-4">{t('terms.contact.content')}</p>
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
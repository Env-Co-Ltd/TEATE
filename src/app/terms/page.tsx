'use client'

import { useLanguage } from '../../providers/LanguageProvider'
import { Header } from '../../components/layout/Header'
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

          <p className="text-sm text-gray-600 mb-6">
            最終更新日: 2026年1月4日 (Ver 2.0.0)
          </p>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">1. はじめに</h2>
            <p className="mb-4">
              本利用規約（以下「本規約」といいます）は、TE・A・TE（以下「当アプリ」といいます）の利用条件を定めるものです。
              当アプリをご利用いただく利用者の皆様（以下「ユーザー」といいます）には、本規約に従ってサービスをご利用いただきます。
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">2. サービスの仕組み（ローカルファースト）</h2>
            <p className="mb-4">
              当アプリは「ローカルファースト」アーキテクチャを採用しており、ユーザーのデータ（気分ログ、日記、設定など）は、
              すべてユーザー自身のデバイス（ブラウザのローカルストレージおよびIndexedDB）にのみ保存されます。
            </p>
            <ul className="list-disc pl-6 mb-4">
              <li>当アプリ運営側がサーバー上でユーザーの個人データを収集・保存することはありません。</li>
              <li>アプリを削除したり、ブラウザのキャッシュをクリアすると、データは永久に失われる可能性があります。</li>
              <li>機種変更時のデータ移行は、ユーザー自身の責任においてエクスポート・インポート機能を用いて行う必要があります。</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">3. 免責事項（医療に関する注意事項）</h2>
            <p className="mb-4 font-bold text-red-500">
              当アプリは医療機器ではなく、医師による医療行為の代替となるものではありません。
            </p>
            <p className="mb-4">
              当アプリが提供する気分追跡、呼吸法、AIチャット、パニック発作ログ等の機能は、ユーザーのセルフケア支援を目的としていますが、
              その効果を医学的に保証するものではありません。心身の不調を感じる場合は、必ず専門の医療機関にご相談ください。
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">4. データの管理と責任</h2>
            <p className="mb-4">
              ユーザーは、自身のデバイスおよびデータの管理について一切の責任を負うものとします。
              デバイスの紛失、故障、誤操作によるデータの消失について、当アプリ運営側は復旧の手段を持たず、一切の責任を負いません。
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">5. 禁止事項</h2>
            <p className="mb-4">ユーザーは、当アプリの利用にあたり、以下の行為を行ってはなりません。</p>
            <ul className="list-disc pl-6 mb-4">
              <li>法令または公序良俗に違反する行為</li>
              <li>当アプリのサーバーやネットワークの機能を破壊したり、妨害したりする行為</li>
              <li>当アプリのサービスの運営を妨害するおそれのある行為</li>
              <li>他のユーザーに関する個人情報等を収集または蓄積する行為</li>
              <li>当アプリのサービスに関連して、反社会的勢力に対して直接または間接に利益を供与する行為</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">6. サービスの変更・終了</h2>
            <p className="mb-4">
              当アプリ運営側は、ユーザーに通知することなく、当アプリの内容を変更し、または当アプリの提供を中止することができるものとし、
              これによってユーザーに生じた損害について一切の責任を負いません。
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">7. 準拠法・裁判管轄</h2>
            <p className="mb-4">
              本規約の解釈にあたっては、日本法を準拠法とします。
              当アプリに関して紛争が生じた場合には、当アプリ運営者の所在地を管轄する裁判所を専属的合意管轄とします。
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">8. お問い合わせ</h2>
            <p className="mb-4">
              当アプリに関するお問い合わせは、以下の連絡先までお願いいたします。
            </p>
            <p className="text-sm text-gray-600">
              Email: dev-support@teate.help
            </p>
          </section>
        </motion.div>
      </div>
    </div>
  )
} 
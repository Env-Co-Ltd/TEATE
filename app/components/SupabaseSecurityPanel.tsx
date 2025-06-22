'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { Shield, AlertTriangle, CheckCircle, ExternalLink, Settings } from 'lucide-react'

export function SupabaseSecurityPanel() {
  const [showPanel, setShowPanel] = useState(false)

  const securityChecks = [
    {
      id: 'otp_expiry',
      title: 'OTP有効期限設定',
      status: 'warning',
      description: 'メール認証のOTP有効期限が1時間以上に設定されています',
      recommendation: '1時間以下（推奨：30分）に設定してください',
      action: 'Supabaseダッシュボードで設定'
    },
    {
      id: 'rls_enabled',
      title: 'Row Level Security',
      status: 'success',
      description: 'すべてのテーブルでRLSが有効になっています',
      recommendation: '適切に設定されています',
      action: null
    },
    {
      id: 'api_keys',
      title: 'APIキー管理',
      status: 'info',
      description: '匿名キーのみを使用しています',
      recommendation: 'サービスロールキーは使用していません',
      action: null
    }
  ]

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="w-5 h-5 text-green-500" />
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-yellow-500" />
      case 'error':
        return <AlertTriangle className="w-5 h-5 text-red-500" />
      default:
        return <Shield className="w-5 h-5 text-blue-500" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'success':
        return 'bg-green-50 border-green-200'
      case 'warning':
        return 'bg-yellow-50 border-yellow-200'
      case 'error':
        return 'bg-red-50 border-red-200'
      default:
        return 'bg-blue-50 border-blue-200'
    }
  }

  if (!showPanel) {
    return (
      <motion.button
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        onClick={() => setShowPanel(true)}
        className="text-xs text-primary hover:text-primary/80 underline flex items-center space-x-1"
      >
        <Shield className="w-3 h-3" />
        <span>セキュリティ設定を確認</span>
      </motion.button>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-effect rounded-2xl p-6 mb-6"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <Shield className="w-6 h-6 text-primary" />
          <h3 className="text-lg font-medium text-text">セキュリティ設定</h3>
        </div>
        <button
          onClick={() => setShowPanel(false)}
          className="text-gray-400 hover:text-gray-600"
        >
          ×
        </button>
      </div>

      <div className="space-y-4">
        {securityChecks.map((check) => (
          <div
            key={check.id}
            className={`p-4 rounded-lg border ${getStatusColor(check.status)}`}
          >
            <div className="flex items-start space-x-3">
              {getStatusIcon(check.status)}
              <div className="flex-1">
                <h4 className="font-medium text-text mb-1">{check.title}</h4>
                <p className="text-sm text-text/70 mb-2">{check.description}</p>
                <p className="text-sm text-text/60">{check.recommendation}</p>
                
                {check.action && (
                  <div className="mt-3">
                    <a
                      href="https://supabase.com/dashboard/project/_/settings/auth"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center space-x-1 text-sm text-primary hover:text-primary/80"
                    >
                      <Settings className="w-4 h-4" />
                      <span>{check.action}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* OTP設定の詳細ガイド */}
      <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <h4 className="font-medium text-blue-800 mb-2">OTP有効期限の設定方法</h4>
        <ol className="text-sm text-blue-700 space-y-1">
          <li>1. <a href="https://supabase.com/dashboard" target="_blank" rel="noopener noreferrer" className="underline">Supabaseダッシュボード</a>にアクセス</li>
          <li>2. プロジェクトを選択</li>
          <li>3. 「Authentication」→「Settings」に移動</li>
          <li>4. 「Email」セクションで「OTP expiry」を確認</li>
          <li>5. 値を3600秒（1時間）以下に設定（推奨：1800秒 = 30分）</li>
          <li>6. 「Save」をクリックして保存</li>
        </ol>
      </div>

      {/* セキュリティのベストプラクティス */}
      <div className="mt-4 p-4 bg-gray-50 rounded-lg">
        <h4 className="font-medium text-gray-800 mb-2">セキュリティのベストプラクティス</h4>
        <ul className="text-sm text-gray-700 space-y-1">
          <li>• OTP有効期限は短く設定（15-30分推奨）</li>
          <li>• Row Level Security（RLS）を全テーブルで有効化</li>
          <li>• 本番環境ではサービスロールキーを適切に管理</li>
          <li>• 定期的にAPIキーをローテーション</li>
          <li>• CORS設定で許可ドメインを制限</li>
        </ul>
      </div>
    </motion.div>
  )
}
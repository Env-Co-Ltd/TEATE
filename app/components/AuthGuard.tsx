'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSupabase } from '../providers/SupabaseProvider'

interface AuthGuardProps {
  children: React.ReactNode
  requireAuth?: boolean
  redirectTo?: string
}

export function AuthGuard({ 
  children, 
  requireAuth = false, 
  redirectTo = '/login' 
}: AuthGuardProps) {
  const { user, loading } = useSupabase()
  const router = useRouter()
  const [isClient, setIsClient] = useState(false)

  useEffect(() => {
    setIsClient(true)
  }, [])

  useEffect(() => {
    if (!loading && isClient) {
      if (requireAuth && !user) {
        router.push(redirectTo)
      }
    }
  }, [user, loading, requireAuth, redirectTo, router, isClient])

  // ローディング中またはクライアントサイドでない場合
  if (!isClient || loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/20 via-background to-secondary/20 flex items-center justify-center">
        <div className="animate-pulse space-y-4 text-center">
          <div className="w-16 h-16 bg-primary/20 rounded-full mx-auto"></div>
          <div className="h-4 bg-primary/20 rounded w-32 mx-auto"></div>
        </div>
      </div>
    )
  }

  // 認証が必要だがユーザーがログインしていない場合
  if (requireAuth && !user) {
    return null // リダイレクト処理中
  }

  return <>{children}</>
}
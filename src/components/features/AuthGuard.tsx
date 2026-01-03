'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

interface AuthGuardProps {
  children: React.ReactNode
  requireAuth?: boolean
  redirectTo?: string
}

export function AuthGuard({
  children,
  requireAuth = false,
  redirectTo = '/onboarding'
}: AuthGuardProps) {
  const router = useRouter()
  const [isClient, setIsClient] = useState(false)
  const [isChecking, setIsChecking] = useState(true)
  const [isAuthorized, setIsAuthorized] = useState(false)

  useEffect(() => {
    setIsClient(true)

    const checkAuth = () => {
      // Local First: Check if onboarding is completed
      const hasCompletedOnboarding = localStorage.getItem('onboarding_completed') === 'true'

      if (requireAuth && !hasCompletedOnboarding) {
        router.push(redirectTo)
      } else {
        setIsAuthorized(true)
      }
      setIsChecking(false)
    }

    checkAuth()
  }, [requireAuth, redirectTo, router])

  // ローディング中またはクライアントサイドでない場合
  if (!isClient || (requireAuth && isChecking)) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/20 via-background to-secondary/20 flex items-center justify-center">
        <div className="animate-pulse space-y-4 text-center">
          <div className="w-16 h-16 bg-primary/20 rounded-full mx-auto"></div>
          <div className="h-4 bg-primary/20 rounded w-32 mx-auto"></div>
        </div>
      </div>
    )
  }

  // 認証が必要だがユーザーがログインしていない（オンボーディング未完了）場合
  if (requireAuth && !isAuthorized) {
    return null // リダイレクト処理中
  }

  return <>{children}</>
}
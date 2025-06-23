import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

// Force dynamic rendering to prevent prerender issues with cookies
export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const authIntent = searchParams.get('authIntent')
  const isMobile = searchParams.get('mobile') === 'true'
  
  // if `code` is present, try to exchange it for a session
  if (code) {
    try {
      const supabase = createClient()
      const { data, error } = await supabase.auth.exchangeCodeForSession(code)
      
      if (error) {
        console.error('Auth callback error:', error)
        // エラーの詳細をURLパラメータで渡す
        const errorMessage = encodeURIComponent(error.message || '認証に失敗しました')
        return NextResponse.redirect(`${origin}/login?error=true&message=${errorMessage}`)
      }
      
      if (data.user) {
        // 認証成功時の処理
        // モバイルブラウザではセッションストレージの確認を強化
        if (isMobile) {
          // モバイル用の追加処理
          console.log('Mobile authentication successful')
        }
        
        // ユーザーがオンボーディングを完了しているかチェック
        // オンボーディング完了フラグはクライアントサイドで管理されているため、
        // 認証成功後はオンボーディングページにリダイレクトして、
        // オンボーディングページ側で完了チェックを行う
        const redirectUrl = authIntent 
          ? `${origin}/onboarding?authIntent=${authIntent}${isMobile ? '&mobile=true' : ''}`
          : `${origin}/onboarding${isMobile ? '?mobile=true' : ''}`
        return NextResponse.redirect(redirectUrl)
      }
    } catch (error) {
      console.error('Unexpected error in auth callback:', error)
      const errorMessage = encodeURIComponent('予期しないエラーが発生しました')
      return NextResponse.redirect(`${origin}/login?error=true&message=${errorMessage}`)
    }
  }

  // return the user to an error page with instructions
  const errorMessage = encodeURIComponent('認証コードが見つかりません')
  return NextResponse.redirect(`${origin}/login?error=true&message=${errorMessage}`)
}
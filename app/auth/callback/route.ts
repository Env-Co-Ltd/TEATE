import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

// Force dynamic rendering to prevent prerender issues with cookies
export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const authIntent = searchParams.get('authIntent')
  
  // if `code` is present, try to exchange it for a session
  if (code) {
    const supabase = createClient()
      const { data, error } = await supabase.auth.exchangeCodeForSession(code)
      
    if (!error && data.user) {
      // ユーザーがオンボーディングを完了しているかチェック
      // オンボーディング完了フラグはクライアントサイドで管理されているため、
      // 認証成功後はオンボーディングページにリダイレクトして、
      // オンボーディングページ側で完了チェックを行う
      const redirectUrl = authIntent 
        ? `${origin}/onboarding?authIntent=${authIntent}`
        : `${origin}/onboarding`
      return NextResponse.redirect(redirectUrl)
    }
  }

  // return the user to an error page with instructions
  return NextResponse.redirect(`${origin}/auth/auth-code-error`)
}
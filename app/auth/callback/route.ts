import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

// Force dynamic rendering to prevent prerender issues with cookies
export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const isMobile = searchParams.get('mobile') === 'true'
  const fromOnboarding = searchParams.get('from') === 'onboarding'
  const returning = searchParams.get('returning') === 'true'
  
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
        console.log('Authentication successful for user:', data.user.id)
        
        // 初回ユーザーかどうかをチェック（user_profilesテーブルの存在確認）
        try {
          const { data: profile, error: profileError } = await supabase
            .from('user_profiles')
            .select('id')
            .eq('user_id', data.user.id)
            .single()
          
          const isFirstTimeUser = profileError && profileError.code === 'PGRST116'
          
          console.log('User profile check:', {
            userId: data.user.id,
            hasProfile: !!profile,
            isFirstTime: isFirstTimeUser,
            error: profileError?.message
          })
          
          if (isFirstTimeUser) {
            // 初回ユーザーの場合：オンボーディングにリダイレクト
            console.log('First time user - redirecting to onboarding')
            return NextResponse.redirect(`${origin}/onboarding?first_time=true&auth_success=true`)
          } else {
            // 既存ユーザーの場合：ホームにリダイレクト
            console.log('Existing user - redirecting to home')
            return NextResponse.redirect(`${origin}/?auth_success=true&returning_user=true`)
          }
        } catch (checkError) {
          console.error('Error checking user profile:', checkError)
          // エラーの場合は初回ユーザーとして扱う（安全側に倒す）
          return NextResponse.redirect(`${origin}/onboarding?first_time=true&auth_success=true&error_check=true`)
        }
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
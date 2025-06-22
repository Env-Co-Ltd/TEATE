import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

// Force dynamic rendering to prevent prerender issues with cookies
export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  const redirectTo = requestUrl.searchParams.get('redirect') || '/'

  if (code) {
    const supabase = createRouteHandlerClient({ cookies: () => cookies() })
    
    try {
      const { data, error } = await supabase.auth.exchangeCodeForSession(code)
      
      if (error) {
        console.error('Auth callback error:', error)
        return NextResponse.redirect(new URL('/login?error=auth_failed', requestUrl.origin))
      }

      if (data.user) {
        // ユーザー設定の初期化
        try {
          const { error: settingsError } = await supabase
            .from('user_settings')
            .upsert({
              user_id: data.user.id,
              settings: {
                language: 'ja',
                notifications: true,
                bedtime: '22:00'
              }
            }, {
              onConflict: 'user_id'
            })

          if (settingsError) {
            console.error('Error initializing user settings:', settingsError)
          }
        } catch (settingsError) {
          console.error('Error initializing user settings:', settingsError)
        }
      }

      // リダイレクト先URLを検証
      const validRedirectUrl = redirectTo.startsWith('/') ? redirectTo : '/'
      return NextResponse.redirect(new URL(validRedirectUrl, requestUrl.origin))
      
    } catch (error) {
      console.error('Auth callback error:', error)
      return NextResponse.redirect(new URL('/login?error=auth_failed', requestUrl.origin))
    }
  }

  // コードがない場合はホームにリダイレクト
  return NextResponse.redirect(new URL('/', requestUrl.origin))
}
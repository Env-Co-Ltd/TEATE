import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

// Force dynamic rendering to prevent prerender issues with cookies
export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  
  console.log('Auth callback received. Code:', code ? 'present' : 'missing');
  console.log('Origin:', requestUrl.origin);
  console.log('Full URL:', request.url);

  if (code) {
    try {
      // Cookieストアを明示的に取得
      const cookieStore = cookies()
      
      // Supabaseクライアントを初期化
      const supabase = createRouteHandlerClient({ 
        cookies: () => cookieStore 
      })
      
      console.log('Exchanging code for session...');
      
      // セッション交換を実行
      const { data, error } = await supabase.auth.exchangeCodeForSession(code)
      
      if (error) {
        console.error('Auth callback exchangeCodeForSession error:', error);
        console.error('Error details:', {
          message: error.message,
          status: error.status,
          code: error.code,
          name: error.name
        });
        
        // エラーの詳細をログに出力
        if (error.message?.includes('code challenge')) {
          console.error('PKCE Error detected. This usually means cookie issues.');
        }
        
        const errorMessage = encodeURIComponent(error.message);
        return NextResponse.redirect(new URL(`/login?error=auth_failed&message=${errorMessage}`, requestUrl.origin))
      }
      
      console.log('Session exchanged successfully. User:', data.user?.id);

      if (data.user) {
        // ユーザー設定の初期化
        try {
          console.log('Upserting user settings for user:', data.user.id);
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
          } else {
            console.log('User settings upserted successfully.');
          }
        } catch (settingsError) {
          console.error('Catch block: Error initializing user settings:', settingsError)
        }
      }

      // 成功時はホームページにリダイレクト
      console.log('Redirecting to home page');
      const response = NextResponse.redirect(new URL('/', requestUrl.origin))
      
      // セッションCookieを明示的に設定
      if (data.session) {
        response.cookies.set('sb-access-token', data.session.access_token, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          maxAge: data.session.expires_in
        })
        
        response.cookies.set('sb-refresh-token', data.session.refresh_token, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          maxAge: 60 * 60 * 24 * 30 // 30 days
        })
      }
      
      return response
      
    } catch (error: any) {
      console.error('Auth callback general catch block error:', error);
      console.error('Error stack:', error.stack);
      const errorMessage = encodeURIComponent(error.message);
      return NextResponse.redirect(new URL(`/login?error=auth_failed&message=${errorMessage}`, requestUrl.origin))
    }
  }

  console.log('No code found in request. Redirecting to home.');
  // コードがない場合はホームにリダイレクト
  return NextResponse.redirect(new URL('/', requestUrl.origin))
}
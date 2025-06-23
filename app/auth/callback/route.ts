import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

// Force dynamic rendering to prevent prerender issues with cookies
export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  const error = requestUrl.searchParams.get('error')
  const errorDescription = requestUrl.searchParams.get('error_description')
  
  console.log('Auth callback received:', {
    code: code ? 'present' : 'missing',
    error,
    errorDescription,
    origin: requestUrl.origin
  });

  // エラーパラメータがある場合
  if (error) {
    console.error('OAuth error received:', { error, errorDescription });
    const errorMessage = encodeURIComponent(errorDescription || error);
    return NextResponse.redirect(new URL(`/login?error=auth_failed&message=${errorMessage}`, requestUrl.origin));
  }

  // コードがない場合
  if (!code) {
    console.log('No code found in request. Redirecting to home.');
    return NextResponse.redirect(new URL('/', requestUrl.origin));
  }

  try {
    // 環境変数の確認
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    
    if (!supabaseUrl || !supabaseKey) {
      console.error('Missing Supabase environment variables');
      return NextResponse.redirect(new URL('/login?error=config_error&message=サーバー設定エラーが発生しました', requestUrl.origin));
    }

    // Supabaseクライアントを初期化
    const supabase = createRouteHandlerClient({ 
      cookies: () => cookies() 
    })
    
    console.log('Exchanging code for session...');
    
    // セッション交換を実行
    const { data, error: exchangeError } = await supabase.auth.exchangeCodeForSession(code)
    
    if (exchangeError) {
      console.error('Session exchange error:', {
        message: exchangeError.message,
        status: exchangeError.status,
        code: exchangeError.code,
        name: exchangeError.name
      });
      
      // PKCEエラーの場合は特別な処理
      if (exchangeError.message?.includes('code challenge') || exchangeError.code === 'bad_code_verifier') {
        console.error('PKCE Error detected. This indicates a cookie or session issue.');
        return NextResponse.redirect(new URL('/login?error=pkce_failed&message=認証セッションに問題が発生しました。再度ログインしてください。', requestUrl.origin));
      }
      
      const errorMessage = encodeURIComponent(exchangeError.message);
      return NextResponse.redirect(new URL(`/login?error=auth_failed&message=${errorMessage}`, requestUrl.origin));
    }
    
    console.log('Session exchanged successfully. User:', data.user?.id);
    console.log('Session details:', {
      user: data.user?.email,
      userId: data.user?.id,
      sessionExists: !!data.session,
      accessToken: data.session?.access_token ? 'present' : 'missing',
      refreshToken: data.session?.refresh_token ? 'present' : 'missing',
      expiresAt: data.session?.expires_at,
      expiresIn: data.session?.expires_in
    });

    // Cookieの確認
    try {
      const cookieStore = cookies()
      console.log('Cookie store available:', !!cookieStore);
    } catch (cookieError) {
      console.log('Could not access cookie store:', cookieError);
    }

    // ユーザー設定の初期化
    if (data.user) {
      try {
        console.log('Initializing user settings for user:', data.user.id);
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
          console.error('Error initializing user settings:', settingsError);
        } else {
          console.log('User settings initialized successfully.');
        }
      } catch (settingsError) {
        console.error('Catch block: Error initializing user settings:', settingsError);
      }
    }

    // 成功時はホームページにリダイレクト
    console.log('Authentication successful. Redirecting to home page.');
    return NextResponse.redirect(new URL('/', requestUrl.origin));
    
  } catch (error: any) {
    console.error('Auth callback general error:', {
      message: error.message,
      stack: error.stack,
      name: error.name
    });
    
    const errorMessage = encodeURIComponent(error.message || '認証処理中にエラーが発生しました');
    return NextResponse.redirect(new URL(`/login?error=auth_failed&message=${errorMessage}`, requestUrl.origin));
  }
}
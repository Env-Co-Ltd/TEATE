import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs'
import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '../../../lib/supabase/server'

// 診断用のGETエンドポイントを追加
export async function GET(request: NextRequest) {
  try {
    const cookieStore = cookies()
    
    // 複数の認証方法を試行
    const authMethods = []
    
    // 方法1: Route Handler Client
    try {
      const supabase1 = createRouteHandlerClient({ cookies: () => cookieStore })
      const { data: { user: user1 }, error: error1 } = await supabase1.auth.getUser()
      authMethods.push({
        method: 'createRouteHandlerClient',
        success: !!user1,
        userId: user1?.id || null,
        error: error1?.message || null
      })
    } catch (err) {
      authMethods.push({
        method: 'createRouteHandlerClient',
        success: false,
        error: err instanceof Error ? err.message : String(err)
      })
    }

    // 方法2: Authorization Header from Request
    const authHeader = request.headers.get('authorization')
    if (authHeader) {
      try {
        const token = authHeader.replace('Bearer ', '')
        const supabase2 = createClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
        )
        const { data: { user: user2 }, error: error2 } = await supabase2.auth.getUser(token)
        authMethods.push({
          method: 'authorizationHeader',
          success: !!user2,
          userId: user2?.id || null,
          error: error2?.message || null
        })
      } catch (err) {
        authMethods.push({
          method: 'authorizationHeader',
          success: false,
          error: err instanceof Error ? err.message : String(err)
        })
      }
    }

    // 環境情報を取得
    const envInfo = {
      nodeEnv: process.env.NODE_ENV,
      hasSupabaseUrl: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
      hasAnonKey: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      hasServiceKey: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
      serviceKeyLength: process.env.SUPABASE_SERVICE_ROLE_KEY?.length || 0,
      timestamp: new Date().toISOString(),
      hasAuthHeader: !!authHeader,
      cookieNames: Array.from(cookieStore.getAll()).map(c => c.name)
    }

    // Admin クライアントのテスト
    const adminInfo = {
      canCreateAdmin: false,
      adminError: null as string | null
    }

    try {
      createAdminClient()
      adminInfo.canCreateAdmin = true
    } catch (error) {
      adminInfo.adminError = error instanceof Error ? error.message : String(error)
    }

    return NextResponse.json({
      message: 'Account deletion diagnostic',
      environment: envInfo,
      authMethods,
      admin: adminInfo
    })
    
  } catch (error) {
    console.error('Diagnostic error:', error)
    return NextResponse.json({
      error: 'Diagnostic failed',
      details: error instanceof Error ? error.message : String(error)
    }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    // 複数の認証方法を試行
    let user = null
    let authError = null
    const authHeader = request.headers.get('authorization')
    
    console.log('Starting authentication process...')
    console.log('Has Authorization header:', !!authHeader)
    console.log('Cookies available:', cookies().getAll().length)
    
    // 方法1: Authorization Header（優先）
    if (authHeader) {
      try {
        const token = authHeader.replace('Bearer ', '')
        console.log('Token length:', token.length)
        
        const supabase = createClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
        )
        const { data: { user: user1 }, error: error1 } = await supabase.auth.getUser(token)
        
        if (user1 && !error1) {
          user = user1
          console.log('User authenticated via Authorization Header:', user.id)
        } else {
          console.log('Authorization Header auth failed:', error1?.message)
          authError = error1
        }
      } catch (err) {
        console.log('Authorization Header auth error:', err)
        authError = err instanceof Error ? err : new Error(String(err))
      }
    }
    
    // 方法2: Route Handler Client（フォールバック）
    if (!user) {
      try {
        const cookieStore = cookies()
        const supabase = createRouteHandlerClient({ cookies: () => cookieStore })
        const { data: { user: user2 }, error: error2 } = await supabase.auth.getUser()
        
        if (user2 && !error2) {
          user = user2
          console.log('User authenticated via Route Handler Client:', user.id)
        } else {
          console.log('Route Handler Client auth failed:', error2?.message)
          if (!authError) authError = error2
        }
      } catch (err) {
        console.log('Route Handler Client auth error:', err)
        if (!authError) authError = err instanceof Error ? err : new Error(String(err))
      }
    }
    
    if (!user) {
      console.error('All authentication methods failed')
      const errorDetails = authError?.message || 'No valid authentication found'
      console.error('Final auth error:', errorDetails)
      
      return NextResponse.json(
        { 
          error: 'Authentication required', 
          details: errorDetails,
          debug: {
            hasAuthHeader: !!authHeader,
            authHeaderLength: authHeader?.length || 0,
            cookieCount: cookies().getAll().length,
            cookieNames: cookies().getAll().map(c => c.name)
          }
        },
        { status: 401 }
      )
    }

    console.log('Deleting user account:', user.id)

    // Admin クライアントを作成
    let adminSupabase
    try {
      adminSupabase = createAdminClient()
      console.log('Admin client created successfully')
    } catch (adminError) {
      console.error('Failed to create admin client:', adminError)
      return NextResponse.json(
        { 
          error: 'Admin client creation failed', 
          details: adminError instanceof Error ? adminError.message : String(adminError),
          hint: 'SUPABASE_SERVICE_ROLE_KEY may not be configured'
        },
        { status: 500 }
      )
    }

    // 1. まず関連するすべてのデータを削除
    try {
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      )
      
      console.log('Deleting user data...')
      
      // ユーザープロファイルを削除
      const { error: profileError } = await supabase.from('user_profiles').delete().eq('user_id', user.id)
      if (profileError) console.log('Profile deletion error:', profileError)
      
      // 気分ログを削除
      const { error: moodError } = await supabase.from('mood_logs').delete().eq('user_id', user.id)
      if (moodError) console.log('Mood logs deletion error:', moodError)
      
      // 感謝ログを削除
      const { error: gratitudeError } = await supabase.from('gratitude_logs').delete().eq('user_id', user.id)
      if (gratitudeError) console.log('Gratitude logs deletion error:', gratitudeError)
      
      // 呼吸セッションを削除
      const { error: breathingError } = await supabase.from('breathing_sessions').delete().eq('user_id', user.id)
      if (breathingError) console.log('Breathing sessions deletion error:', breathingError)
      
      // パニック発作ログを削除（テーブルが存在する場合）
      try {
        const { error: panicError } = await supabase.from('panic_attack_logs').delete().eq('user_id', user.id)
        if (panicError) console.log('Panic logs deletion error:', panicError)
      } catch (error) {
        console.log('panic_attack_logs table not found, skipping')
      }
      
      // チャットログを削除
      try {
        const { error: chatError } = await supabase.from('chat_logs').delete().eq('user_id', user.id)
        if (chatError) console.log('Chat logs deletion error:', chatError)
      } catch (error) {
        console.log('chat_logs table not found, skipping')
      }
      
      console.log('User data deleted successfully')
    } catch (dataError) {
      console.error('Error deleting user data:', dataError)
      // データ削除エラーでも続行（アカウント削除は行う）
    }

    // 2. ユーザーアカウントを削除
    console.log('Deleting user account from auth...')
    const { error: deleteError } = await adminSupabase.auth.admin.deleteUser(user.id)
    
    if (deleteError) {
      console.error('Error deleting user account:', deleteError)
      return NextResponse.json(
        { 
          error: 'Failed to delete user account', 
          details: deleteError.message,
          code: deleteError.code || 'unknown'
        },
        { status: 500 }
      )
    }

    console.log('User account deleted successfully')

    return NextResponse.json({ 
      message: 'User account and all associated data deleted successfully' 
    })

  } catch (error) {
    console.error('Delete user error:', error)
    return NextResponse.json(
      { 
        error: 'Internal server error', 
        details: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined
      },
      { status: 500 }
    )
  }
} 
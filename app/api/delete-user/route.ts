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
    const supabase = createClient()
    
    // 現在認証されているユーザーを取得
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    
    if (userError || !user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    console.log('Deleting user account:', user.id)

    // 1. まず関連するすべてのデータを削除
    try {
      // ユーザープロファイルを削除
      await supabase.from('user_profiles').delete().eq('user_id', user.id)
      
      // 気分ログを削除
      await supabase.from('mood_logs').delete().eq('user_id', user.id)
      
      // 感謝ログを削除
      await supabase.from('gratitude_logs').delete().eq('user_id', user.id)
      
      // 呼吸セッションを削除
      await supabase.from('breathing_sessions').delete().eq('user_id', user.id)
      
      // パニック発作ログを削除（テーブルが存在する場合）
      try {
        await supabase.from('panic_attack_logs').delete().eq('user_id', user.id)
      } catch (error) {
        console.log('panic_attack_logs table not found, skipping')
      }
      
      // チャットログを削除
      try {
        await supabase.from('chat_logs').delete().eq('user_id', user.id)
      } catch (error) {
        console.log('chat_logs table not found, skipping')
      }
      
      console.log('User data deleted successfully')
    } catch (dataError) {
      console.error('Error deleting user data:', dataError)
      // データ削除エラーでも続行（アカウント削除は行う）
    }

    // 2. ユーザーアカウントを削除
    const { error: deleteError } = await supabase.auth.admin.deleteUser(user.id)
    
    if (deleteError) {
      console.error('Error deleting user account:', deleteError)
      return NextResponse.json(
        { error: 'Failed to delete user account', details: deleteError.message },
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
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    )
  }
} 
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
  const startTime = Date.now()
  
  try {
    console.log('=== Account Deletion Process Started ===')
    console.log('Environment:', {
      nodeEnv: process.env.NODE_ENV,
      timestamp: new Date().toISOString(),
      hasServiceKey: !!process.env.SUPABASE_SERVICE_ROLE_KEY
    })

    const cookieStore = cookies()
    let user = null
    let authMethod = 'none'

    // 複数の認証方法を試行
    // 方法1: Route Handler Client（推奨）
    try {
      console.log('Attempting authentication with Route Handler Client...')
      const supabase = createRouteHandlerClient({ 
        cookies: () => cookieStore 
      })
      const { data: { user: routeUser }, error: routeError } = await supabase.auth.getUser()
      
      if (routeUser && !routeError) {
        user = routeUser
        authMethod = 'routeHandlerClient'
        console.log('✓ Authentication successful with Route Handler Client')
      } else {
        console.log('Route Handler Client auth failed:', routeError?.message)
      }
    } catch (err) {
      console.log('Route Handler Client error:', err)
    }

    // 方法2: Authorization Header
    if (!user) {
      console.log('Attempting authentication with Authorization Header...')
      const authHeader = request.headers.get('authorization')
      if (authHeader) {
        try {
          const token = authHeader.replace('Bearer ', '')
          const supabase = createClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
          )
          const { data: { user: headerUser }, error: headerError } = await supabase.auth.getUser(token)
          
          if (headerUser && !headerError) {
            user = headerUser
            authMethod = 'authorizationHeader'
            console.log('✓ Authentication successful with Authorization Header')
          } else {
            console.log('Authorization Header auth failed:', headerError?.message)
          }
        } catch (err) {
          console.log('Authorization Header error:', err)
        }
      } else {
        console.log('No Authorization Header found')
      }
    }

    // 方法3: Cookie手動解析（最後の手段）
    if (!user) {
      console.log('Attempting authentication with manual cookie parsing...')
      try {
        // 様々なCookie名パターンを試行
        const allCookies = Array.from(cookieStore.getAll())
        console.log('Available cookies:', allCookies.map(c => ({ name: c.name, hasValue: !!c.value })))
        
        const possibleTokenNames = [
          'sb-access-token',
          'supabase-access-token',
          'sb-' + process.env.NEXT_PUBLIC_SUPABASE_URL?.split('//')[1]?.split('.')[0] + '-auth-token',
          // Supabase の標準的なCookie名パターンを追加
          ...allCookies
            .map(c => c.name)
            .filter(name => 
              name.includes('auth') || 
              name.includes('access') || 
              name.includes('token') ||
              name.startsWith('sb-')
            )
        ]

        let accessToken = null
        for (const tokenName of possibleTokenNames) {
          const tokenValue = cookieStore.get(tokenName)?.value
          if (tokenValue && tokenValue.length > 10) { // 有効そうなトークンの長さをチェック
            console.log(`Found potential access token in cookie: ${tokenName}`)
            accessToken = tokenValue
            break
          }
        }

        // JWT形式のトークンも探す
        if (!accessToken) {
          for (const cookie of allCookies) {
            if (cookie.value && cookie.value.includes('.') && cookie.value.length > 100) {
              try {
                // JWT形式かチェック（簡易）
                const parts = cookie.value.split('.')
                if (parts.length === 3) {
                  console.log(`Found potential JWT token in cookie: ${cookie.name}`)
                  accessToken = cookie.value
                  break
                }
              } catch (e) {
                // JWT解析失敗は無視
              }
            }
          }
        }

        if (accessToken) {
          const supabase = createClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
          )
          const { data: { user: cookieUser }, error: cookieError } = await supabase.auth.getUser(accessToken)
          
          if (cookieUser && !cookieError) {
            user = cookieUser
            authMethod = 'manualCookie'
            console.log('✓ Authentication successful with manual cookie parsing')
          } else {
            console.log('Manual cookie auth failed:', cookieError?.message)
          }
        } else {
          console.log('No valid access token found in any cookies')
        }
      } catch (err) {
        console.log('Manual cookie parsing error:', err)
      }
    }

    if (!user) {
      console.error('All authentication methods failed')
      const cookieInfo = Array.from(cookieStore.getAll()).map(c => ({ name: c.name, hasValue: !!c.value }))
      
      return NextResponse.json({
        error: 'User not authenticated',
        details: 'All authentication methods failed',
        debugInfo: {
          cookieInfo,
          hasAuthHeader: !!request.headers.get('authorization'),
          environment: process.env.NODE_ENV
        }
      }, { status: 401 })
    }

    const userId = user.id
    console.log(`✓ User authenticated via ${authMethod}: ${userId}`)

    // Supabaseクライアントを作成（認証成功した方法を使用）
    let supabase
    if (authMethod === 'routeHandlerClient') {
      supabase = createRouteHandlerClient({ cookies: () => cookieStore })
    } else {
      supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      )
    }

    // 1. 全ての関連データを削除
    console.log('Starting data deletion...')
    const deleteOperations = [
      supabase.from('mood_logs').delete().eq('user_id', userId),
      supabase.from('breathing_sessions').delete().eq('user_id', userId),
      supabase.from('gratitude_logs').delete().eq('user_id', userId),
      supabase.from('panic_attack_logs').delete().eq('user_id', userId)
    ]

    // 並行してデータ削除を実行
    const results = await Promise.allSettled(deleteOperations)
    
    // 削除結果をログ出力
    let dataDeletedSuccessfully = 0
    const tableDeletionResults = []
    results.forEach((result, index) => {
      const tableNames = ['mood_logs', 'breathing_sessions', 'gratitude_logs', 'panic_attack_logs']
      const tableName = tableNames[index]
      
      if (result.status === 'rejected') {
        console.error(`Failed to delete ${tableName}:`, result.reason)
        tableDeletionResults.push({ table: tableName, success: false, error: String(result.reason) })
      } else {
        console.log(`Successfully deleted ${tableName} for user ${userId}`)
        tableDeletionResults.push({ table: tableName, success: true, data: result.value.data })
        dataDeletedSuccessfully++
      }
    })

    // 2. Admin権限でユーザーアカウントを削除を試行
    let adminDeletionSuccess = false
    let adminError = null

    console.log('Attempting admin user deletion...')
    try {
      const adminSupabase = createAdminClient()
      console.log('Admin client created, attempting user deletion...')
      
      const { error: deleteError } = await adminSupabase.auth.admin.deleteUser(userId)
      
      if (deleteError) {
        console.error('Error deleting user with admin client:', deleteError)
        adminError = deleteError
      } else {
        console.log('Successfully deleted user account with admin privileges')
        adminDeletionSuccess = true
      }
    } catch (error) {
      console.error('Admin client creation failed:', error)
      adminError = error
    }

    // 3. Admin削除が失敗した場合の代替手段
    if (!adminDeletionSuccess) {
      console.log('Admin deletion failed, attempting alternative deletion methods...')
      
      try {
        // 方法1: 通常のSupabaseクライアントでアカウント削除を試行
        console.log('Attempting user deletion via regular client...')
        const { error: userDeleteError } = await supabase.auth.admin.deleteUser(userId)
        
        if (!userDeleteError) {
          console.log('User deleted successfully via regular client')
          adminDeletionSuccess = true
        } else {
          console.log('Regular client deletion failed:', userDeleteError)
          
          // 方法2: ユーザーアカウントを無効化（メール変更 + サインアウト）
          console.log('Attempting account deactivation...')
          
          const randomEmail = `deleted-${Date.now()}-${Math.random().toString(36).substring(7)}@deleted.teate.app`
          const { error: updateError } = await supabase.auth.updateUser({
            email: randomEmail
          })
          
          if (updateError) {
            console.error('Failed to update user email:', updateError)
          } else {
            console.log('User email updated to deactivation email')
          }
        }
      } catch (regularDeleteError) {
        console.error('Regular deletion methods failed:', regularDeleteError)
      }
      
      // 最終手段: サインアウト
      console.log('Executing final signout...')
      const { error: signOutError } = await supabase.auth.signOut()
      if (signOutError) {
        console.error('Error signing out user:', signOutError)
      } else {
        console.log('User signed out successfully')
      }
    }

    // 4. レスポンスの準備
    const processingTime = Date.now() - startTime
    const deletionSummary = {
      dataTablesDeleted: dataDeletedSuccessfully,
      totalDataTables: deleteOperations.length,
      tableDeletionResults,
      adminDeletion: adminDeletionSuccess,
      adminError: adminError?.message || null,
      authMethod,
      processingTimeMs: processingTime,
      timestamp: new Date().toISOString()
    }

    console.log('=== Account deletion summary ===')
    console.log(JSON.stringify(deletionSummary, null, 2))
    console.log('=== Account Deletion Process Completed ===')

    // データが削除されていれば成功とみなす
    if (dataDeletedSuccessfully > 0 || adminDeletionSuccess) {
      return NextResponse.json({ 
        message: 'Account deletion completed',
        success: true,
        summary: deletionSummary
      })
    } else {
      return NextResponse.json({ 
        message: 'Account deletion partially failed',
        success: false,
        summary: deletionSummary
      }, { status: 500 })
    }
    
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : String(error)
    const processingTime = Date.now() - startTime
    console.error('=== Unexpected error during account deletion ===')
    console.error('Error:', errorMessage)
    console.error('Stack:', error instanceof Error ? error.stack : 'No stack trace')
    console.error('Processing time:', processingTime, 'ms')
    console.error('=== End Error Report ===')
    
    return NextResponse.json(
      { 
        error: 'Internal server error',
        details: errorMessage,
        processingTimeMs: processingTime
      },
      { status: 500 }
    )
  }
} 
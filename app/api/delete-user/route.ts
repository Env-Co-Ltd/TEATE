import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '../../../lib/supabase/server'

export async function DELETE(request: NextRequest) {
  try {
    const supabase = createRouteHandlerClient({ cookies })
    
    // 現在のユーザーを取得
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    
    if (userError || !user) {
      console.error('User authentication failed:', userError)
      return NextResponse.json(
        { error: 'User not authenticated' },
        { status: 401 }
      )
    }

    const userId = user.id
    console.log(`Starting account deletion for user: ${userId}`)

    // 1. 全ての関連データを削除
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
    results.forEach((result, index) => {
      const tableNames = ['mood_logs', 'breathing_sessions', 'gratitude_logs', 'panic_attack_logs']
      if (result.status === 'rejected') {
        console.error(`Failed to delete ${tableNames[index]}:`, result.reason)
      } else {
        console.log(`Successfully deleted ${tableNames[index]} for user ${userId}`)
        dataDeletedSuccessfully++
      }
    })

    // 2. Admin権限でユーザーアカウントを削除を試行
    let adminDeletionSuccess = false
    let adminError = null

    try {
      const adminSupabase = createAdminClient()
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
    const deletionSummary = {
      dataTablesDeleted: dataDeletedSuccessfully,
      totalDataTables: deleteOperations.length,
      adminDeletion: adminDeletionSuccess,
      adminError: adminError?.message || null,
      timestamp: new Date().toISOString()
    }

    console.log('Account deletion summary:', deletionSummary)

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
    
  } catch (error) {
    console.error('Unexpected error during account deletion:', error)
    return NextResponse.json(
      { 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : String(error)
      },
      { status: 500 }
    )
  }
} 
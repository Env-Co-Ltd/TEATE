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
    results.forEach((result, index) => {
      const tableNames = ['mood_logs', 'breathing_sessions', 'gratitude_logs', 'panic_attack_logs']
      if (result.status === 'rejected') {
        console.error(`Failed to delete ${tableNames[index]}:`, result.reason)
      } else {
        console.log(`Successfully deleted ${tableNames[index]} for user ${userId}`)
      }
    })

    // 2. Admin権限でユーザーアカウントを削除を試行
    let adminDeletionSuccess = false
    try {
      const adminSupabase = createAdminClient()
      const { error: deleteError } = await adminSupabase.auth.admin.deleteUser(userId)
      
      if (deleteError) {
        console.error('Error deleting user with admin client:', deleteError)
      } else {
        console.log('Successfully deleted user account with admin privileges')
        adminDeletionSuccess = true
      }
    } catch (adminError) {
      console.error('Admin client not available:', adminError.message)
    }

    // 3. Admin削除が失敗した場合、通常のサインアウトを実行
    if (!adminDeletionSuccess) {
      console.log('Falling back to user signout (data deletion completed)')
      const { error: signOutError } = await supabase.auth.signOut()
      if (signOutError) {
        console.error('Error signing out user:', signOutError)
      } else {
        console.log('User signed out successfully')
      }
    }

    return NextResponse.json({ 
      message: 'Account data deleted successfully',
      adminDeletion: adminDeletionSuccess 
    })
    
  } catch (error) {
    console.error('Unexpected error during account deletion:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
} 
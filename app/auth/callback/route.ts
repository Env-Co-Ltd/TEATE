import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

// Force dynamic rendering to prevent prerender issues with cookies
export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const authIntent = searchParams.get('authIntent')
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
        // 認証成功時の処理
        // モバイルブラウザではセッションストレージの確認を強化
        if (isMobile) {
          // モバイル用の追加処理
          console.log('Mobile authentication successful')
        }
        
        // オンボーディングからの返却ユーザーの場合、Supabaseにデータがあるかチェック
        if (fromOnboarding && returning) {
          try {
            // ユーザーのデータがSupabaseに存在するかチェック
            const { data: moodData } = await supabase
              .from('mood_logs')
              .select('id')
              .eq('user_id', data.user.id)
              .limit(1)
            
            const { data: gratitudeData } = await supabase
              .from('gratitude_logs')
              .select('id')
              .eq('user_id', data.user.id)
              .limit(1)
            
            const { data: panicData } = await supabase
              .from('panic_attack_logs')
              .select('id')
              .eq('user_id', data.user.id)
              .limit(1)
            
            const hasSupabaseData = (moodData && moodData.length > 0) || 
                                   (gratitudeData && gratitudeData.length > 0) || 
                                   (panicData && panicData.length > 0)
            
            console.log('Data check results:', {
              mood: moodData?.length || 0,
              gratitude: gratitudeData?.length || 0,
              panic: panicData?.length || 0,
              hasData: hasSupabaseData
            })
            
            if (hasSupabaseData) {
              // Supabaseにデータがある場合：既存ユーザーとして扱う
              // オンボーディング完了としてマークしてホームに移動
              return NextResponse.redirect(`${origin}/?auth_success=true&returning_user=true`)
            } else {
              // Supabaseにデータがない場合：初回ユーザーとして扱う
              // ローカルデータの同期フラグを設定してオンボーディングに戻る
              return NextResponse.redirect(`${origin}/onboarding?sync_local=true&first_time=true`)
            }
          } catch (checkError) {
            console.error('Error checking user data:', checkError)
            // エラーの場合はオンボーディングに戻る
            return NextResponse.redirect(`${origin}/onboarding?sync_local=true&first_time=true`)
          }
        }
        
        // 通常のログイン成功後はホームページに直接リダイレクト
        return NextResponse.redirect(`${origin}/`)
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
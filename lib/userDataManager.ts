// ユーザーデータ統合管理システム
export class UserDataManager {
  private static instance: UserDataManager
  private currentUserId: string | null = null

  static getInstance(): UserDataManager {
    if (!UserDataManager.instance) {
      UserDataManager.instance = new UserDataManager()
    }
    return UserDataManager.instance
  }

  // 統一されたユーザーIDを取得
  getUserId(supabaseUser?: any): string {
    try {
      console.log('🔍 Getting user ID...', {
        hasSupabaseUser: !!supabaseUser,
        supabaseUserId: supabaseUser?.id,
        currentUserId: this.currentUserId
      })

      // 1. Supabaseユーザーがいる場合はそのIDを使用
      if (supabaseUser?.id) {
        this.currentUserId = supabaseUser.id
        console.log('✅ Using Supabase user ID:', supabaseUser.id)
        return supabaseUser.id
      }

      // 2. 既存のユーザーIDがある場合
      if (this.currentUserId) {
        console.log('✅ Using cached user ID:', this.currentUserId)
        return this.currentUserId
      }

      // 3. ローカルストレージから取得
      const storedUserId = localStorage.getItem('userId')
      if (storedUserId) {
        this.currentUserId = storedUserId
        console.log('✅ Using stored user ID:', storedUserId)
        return storedUserId
      }

      // 4. ゲストユーザーIDを取得または生成
      let guestUserId = localStorage.getItem('guestUserId')
      if (!guestUserId) {
        guestUserId = 'guest_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9)
        localStorage.setItem('guestUserId', guestUserId)
        console.log('🆕 Generated new guest user ID:', guestUserId)
      } else {
        console.log('✅ Using existing guest user ID:', guestUserId)
      }
      
      this.currentUserId = guestUserId
      return guestUserId
    } catch (error) {
      console.error('❌ Error getting user ID:', error)
      // フォールバック: 固定のゲストID
      const fallbackId = 'guest_fallback_' + Date.now()
      console.log('🆘 Using fallback user ID:', fallbackId)
      return fallbackId
    }
  }

  // ユーザーログイン時のデータ統合
  async migrateGuestDataToUser(newUserId: string): Promise<void> {
    const guestUserId = localStorage.getItem('guestUserId')
    if (!guestUserId || guestUserId === newUserId) {
      return
    }

    console.log('Migrating guest data to user:', { from: guestUserId, to: newUserId })
    
    // 過去365日のデータを移行
    const migratedKeys: string[] = []
    for (let i = 0; i < 365; i++) {
      const date = new Date()
      date.setDate(date.getDate() - i)
      const dateStr = this.getLocalDateString(date)

      // 気分データの移行
      const moodKey = `mood_${guestUserId}_${dateStr}`
      const moodTimeKey = `mood_time_${guestUserId}_${dateStr}`
      const moodSourceKey = `mood_source_${guestUserId}_${dateStr}`
      
      const moodValue = localStorage.getItem(moodKey)
      const moodTime = localStorage.getItem(moodTimeKey)
      const moodSource = localStorage.getItem(moodSourceKey)

      if (moodValue && moodTime) {
        // 新しいキーに移行
        localStorage.setItem(`mood_${newUserId}_${dateStr}`, moodValue)
        localStorage.setItem(`mood_time_${newUserId}_${dateStr}`, moodTime)
        if (moodSource) {
          localStorage.setItem(`mood_source_${newUserId}_${dateStr}`, moodSource)
        }

        // 古いキーを削除
        localStorage.removeItem(moodKey)
        localStorage.removeItem(moodTimeKey)
        localStorage.removeItem(moodSourceKey)
        
        migratedKeys.push(dateStr)
      }

      // 感謝データの移行
      const gratitudeKey = `gratitude_${guestUserId}_${dateStr}`
      const gratitudeValue = localStorage.getItem(gratitudeKey)
      if (gratitudeValue) {
        localStorage.setItem(`gratitude_${newUserId}_${dateStr}`, gratitudeValue)
        localStorage.removeItem(gratitudeKey)
      }
    }

    // ユーザーIDを更新
    localStorage.setItem('userId', newUserId)
    this.currentUserId = newUserId
    
    console.log(`Migrated ${migratedKeys.length} mood records from guest to user`)
  }

  // ローカルストレージから気分データを取得
  getMoodData(userId: string, date: string): { mood: string | null, time: string | null, source: string | null } {
    try {
      const moodKey = `mood_${userId}_${date}`
      const timeKey = `mood_time_${userId}_${date}`
      const sourceKey = `mood_source_${userId}_${date}`
      
      const mood = localStorage.getItem(moodKey)
      const time = localStorage.getItem(timeKey)
      const source = localStorage.getItem(sourceKey)
      
      console.log('📊 Getting mood data:', {
        userId,
        date,
        moodKey,
        mood,
        time,
        source,
        found: !!(mood && time)
      })
      
      return { mood, time, source }
    } catch (error) {
      console.error('❌ Error getting mood data from localStorage:', error, {
        userId,
        date
      })
      return { mood: null, time: null, source: null }
    }
  }

  // ローカルストレージに気分データを保存
  saveMoodData(userId: string, date: string, mood: number, time: string, source: string = 'home'): void {
    try {
      const moodKey = `mood_${userId}_${date}`
      const timeKey = `mood_time_${userId}_${date}`
      const sourceKey = `mood_source_${userId}_${date}`
      
      localStorage.setItem(moodKey, mood.toString())
      localStorage.setItem(timeKey, time)
      localStorage.setItem(sourceKey, source)
      
      // 保存後に確認
      const savedMood = localStorage.getItem(moodKey)
      const savedTime = localStorage.getItem(timeKey)
      const savedSource = localStorage.getItem(sourceKey)
      
      console.log('✅ Successfully saved mood data:', {
        userId,
        date,
        moodKey,
        originalMood: mood,
        savedMood,
        originalTime: time,
        savedTime,
        originalSource: source,
        savedSource,
        success: savedMood === mood.toString() && savedTime === time && savedSource === source
      })
      
      if (savedMood !== mood.toString() || savedTime !== time || savedSource !== source) {
        console.error('❌ Data save verification failed!', {
          expected: { mood: mood.toString(), time, source },
          actual: { mood: savedMood, time: savedTime, source: savedSource }
        })
      }
    } catch (error) {
      console.error('❌ Error saving mood data to localStorage:', error, {
        userId,
        date,
        mood,
        time,
        source
      })
    }
  }

  // ローカルストレージから気分データを削除
  removeMoodData(userId: string, date: string): void {
    localStorage.removeItem(`mood_${userId}_${date}`)
    localStorage.removeItem(`mood_time_${userId}_${date}`)
    localStorage.removeItem(`mood_source_${userId}_${date}`)
  }

  // 過去N日間の気分データを取得
  getWeeklyMoodData(userId: string, days: number = 7): Array<{ mood: number, date: string, time: string, source: string }> {
    const data: Array<{ mood: number, date: string, time: string, source: string }> = []
    
    for (let i = 0; i < days; i++) {
      const date = new Date()
      date.setDate(date.getDate() - i)
      const dateStr = this.getLocalDateString(date)
      
      const moodData = this.getMoodData(userId, dateStr)
      if (moodData.mood && moodData.time) {
        data.push({
          mood: parseInt(moodData.mood, 10),
          date: dateStr,
          time: moodData.time,
          source: moodData.source || 'home'
        })
      }
    }
    
    return data
  }

  // 日付を文字列に変換（JST対応）
  private getLocalDateString(date: Date): string {
    const jst = new Date(date.getTime() + 9 * 60 * 60 * 1000)
    const year = jst.getUTCFullYear()
    const month = (jst.getUTCMonth() + 1).toString().padStart(2, '0')
    const day = jst.getUTCDate().toString().padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  // 旧形式のデータを新形式に移行
  migrateLegacyData(): void {
    const userId = this.getUserId()
    const migratedDates: string[] = []
    
    for (let i = 0; i < 365; i++) {
      const date = new Date()
      date.setDate(date.getDate() - i)
      const dateStr = this.getLocalDateString(date)
      
      // 旧形式のキーをチェック
      const oldMood = localStorage.getItem(`mood_${dateStr}`)
      const oldTime = localStorage.getItem(`mood_time_${dateStr}`)
      const oldSource = localStorage.getItem(`mood_source_${dateStr}`)
      
      // 新形式のキーが存在せず、旧形式が存在する場合のみ移行
      const newMoodExists = localStorage.getItem(`mood_${userId}_${dateStr}`)
      
      if (oldMood && oldTime && !newMoodExists) {
        this.saveMoodData(userId, dateStr, parseInt(oldMood, 10), oldTime, oldSource || 'home')
        
        // 旧形式を削除
        localStorage.removeItem(`mood_${dateStr}`)
        localStorage.removeItem(`mood_time_${dateStr}`)
        localStorage.removeItem(`mood_source_${dateStr}`)
        
        migratedDates.push(dateStr)
      }
    }
    
    if (migratedDates.length > 0) {
      console.log(`Migrated ${migratedDates.length} legacy mood records`)
    }
  }

  // デバッグ用：すべての気分データを表示
  debugAllMoodData(): void {
    console.log('\n🔍===== MOOD DATA DEBUG =====🔍');
    
         // 基本情報
     const userId = this.getUserId();
     console.log('👤 User ID:', userId);
     console.log('📱 Guest ID:', localStorage.getItem('guestUserId'));
     console.log('💾 Old User ID:', localStorage.getItem('userId'));
    
    // 今日の気分データ確認
    const today = this.getLocalDateString(new Date());
    const todayKey = `mood_${userId}_${today}`;
    const todayMood = localStorage.getItem(todayKey);
    const todayTime = localStorage.getItem(`mood_time_${userId}_${today}`);
    
    console.log('\n📅 Today\'s Data:');
    console.log('  Date:', today);
    console.log('  Key:', todayKey);
    console.log('  Mood:', todayMood);
    console.log('  Time:', todayTime);
    
    // 旧形式の今日のデータも確認
    const oldTodayMood = localStorage.getItem(`mood_${today}`);
    const oldTodayTime = localStorage.getItem(`mood_time_${today}`);
    console.log('  Old Format Mood:', oldTodayMood);
    console.log('  Old Format Time:', oldTodayTime);
    
    // 全ての気分関連キー
    const allKeys = Object.keys(localStorage);
    const moodKeys = allKeys.filter(key => key.includes('mood'));
    console.log('\n🗝️ All Mood Keys (' + moodKeys.length + '):', moodKeys.slice(0, 10), moodKeys.length > 10 ? '...' : '');
    
    // 新形式 vs 旧形式のキー分析
    const newFormatKeys = moodKeys.filter(key => key.includes('mood_' + userId + '_'));
    const oldFormatKeys = moodKeys.filter(key => key.startsWith('mood_') && !key.includes('mood_' + userId + '_') && !key.includes('mood_time') && !key.includes('mood_source'));
    console.log('  New Format Keys (' + newFormatKeys.length + '):', newFormatKeys.slice(0, 3));
    console.log('  Old Format Keys (' + oldFormatKeys.length + '):', oldFormatKeys.slice(0, 3));
    
    // 直近7日間のデータ
    console.log('\n📊 Recent 7 Days:');
    for (let i = 0; i < 7; i++) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = this.getLocalDateString(date);
      const moodData = this.getMoodData(userId, dateStr);
      
      const dayLabel = i === 0 ? 'Today' : i === 1 ? 'Yesterday' : `${i} days ago`;
      console.log(`  ${dayLabel} (${dateStr}): mood=${moodData.mood}, time=${moodData.time}, source=${moodData.source}`);
    }
    
    // ユーザー関連キー
    const userKeys = allKeys.filter(key => key.includes('user') || key.includes('guest'));
    console.log('\n👤 User-related keys:');
    userKeys.forEach(key => {
      console.log(`  ${key}: ${localStorage.getItem(key)}`);
    });
    
    console.log('\n🔍===== DEBUG END =====🔍\n');
  }

  // テスト用：気分データの保存・取得テスト
  testMoodDataOperations(): void {
    console.log('🧪 Testing mood data operations...')
    
    const testUserId = this.getUserId()
    const testDate = this.getLocalDateString(new Date())
    const testMood = 4
    const testTime = new Date().toISOString()
    
    // 保存テスト
    console.log('💾 Testing save...')
    this.saveMoodData(testUserId, testDate, testMood, testTime, 'test')
    
    // 取得テスト
    console.log('📊 Testing get...')
    const retrieved = this.getMoodData(testUserId, testDate)
    
    console.log('✅ Test results:', {
      original: { userId: testUserId, date: testDate, mood: testMood, time: testTime },
      retrieved,
      success: retrieved.mood === testMood.toString() && retrieved.time === testTime
    })
    
    // クリーンアップ
    console.log('🧹 Cleaning up test data...')
    this.removeMoodData(testUserId, testDate)
  }
}

// シングルトンインスタンスをエクスポート
export const userDataManager = UserDataManager.getInstance()

// ブラウザのグローバルオブジェクトに追加（デバッグ用）
if (typeof window !== 'undefined') {
  ;(window as any).userDataManager = userDataManager
  console.log('🔧 UserDataManager available globally as window.userDataManager')
  console.log('📋 Available methods:')
  console.log('  - userDataManager.debugAllMoodData()')
  console.log('  - userDataManager.testMoodDataOperations()')
  console.log('  - userDataManager.getUserId()')
  console.log('  - userDataManager.migrateLegacyData()')
} 
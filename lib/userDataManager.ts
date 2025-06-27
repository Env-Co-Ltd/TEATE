// ユーザーデータ統合管理システム
export class UserDataManager {
  private static instance: UserDataManager
  private currentUserId: string | null = null
  private supabaseClient: any = null

  static getInstance(): UserDataManager {
    if (!UserDataManager.instance) {
      UserDataManager.instance = new UserDataManager()
    }
    return UserDataManager.instance
  }

  // Supabaseクライアントを設定
  setSupabaseClient(client: any): void {
    this.supabaseClient = client
  }

  // データの同期状態を管理
  private getSyncKey(userId: string, date: string): string {
    return `sync_${userId}_${date}`
  }

  // データの最終更新時刻を管理
  private getLastUpdateKey(userId: string, date: string): string {
    return `last_update_${userId}_${date}`
  }

  // データの同期状態を保存
  private saveSyncState(userId: string, date: string, source: 'local' | 'supabase', timestamp: string): void {
    const syncKey = this.getSyncKey(userId, date)
    const lastUpdateKey = this.getLastUpdateKey(userId, date)
    
    localStorage.setItem(syncKey, source)
    localStorage.setItem(lastUpdateKey, timestamp)
  }

  // データの同期状態を取得
  private getSyncState(userId: string, date: string): { source: 'local' | 'supabase' | null, timestamp: string | null } {
    const syncKey = this.getSyncKey(userId, date)
    const lastUpdateKey = this.getLastUpdateKey(userId, date)
    
    const source = localStorage.getItem(syncKey) as 'local' | 'supabase' | null
    const timestamp = localStorage.getItem(lastUpdateKey)
    
    return { source, timestamp }
  }

  // データの競合解決（最新のデータを優先）
  private resolveConflict(
    localData: { mood: string | null, time: string | null, source: string | null },
    supabaseData: { score: number, created_at: string } | null
  ): { mood: number | null, time: string | null, source: string | null, winner: 'local' | 'supabase' | null } {
    
    // どちらかのデータが存在しない場合
    if (!localData.mood && !supabaseData) {
      return { mood: null, time: null, source: null, winner: null }
    }
    
    if (!localData.mood && supabaseData) {
      return { 
        mood: supabaseData.score, 
        time: supabaseData.created_at, 
        source: 'supabase', 
        winner: 'supabase' 
      }
    }
    
    if (localData.mood && !supabaseData) {
      return { 
        mood: parseInt(localData.mood, 10), 
        time: localData.time, 
        source: localData.source, 
        winner: 'local' 
      }
    }
    
    // 両方のデータが存在する場合、タイムスタンプで比較
    const localTime = localData.time ? new Date(localData.time).getTime() : 0
    const supabaseTime = supabaseData ? new Date(supabaseData.created_at).getTime() : 0
    
    if (localTime >= supabaseTime) {
      return { 
        mood: parseInt(localData.mood!, 10), 
        time: localData.time, 
        source: localData.source, 
        winner: 'local' 
      }
    } else {
      return { 
        mood: supabaseData!.score, 
        time: supabaseData!.created_at, 
        source: 'supabase', 
        winner: 'supabase' 
      }
    }
  }

  // Supabaseから気分データを取得
  private async getSupabaseMoodData(userId: string, date: string): Promise<{ score: number, created_at: string } | null> {
    if (!this.supabaseClient) {
      return null
    }

    try {
      // UUID型のuser_idカラムを正しく扱うため、文字列として明示的にキャスト
      const { data, error } = await this.supabaseClient
        .from('mood_logs')
        .select('score, created_at')
        .eq('user_id', userId.toString())
        .eq('date', date)
        .limit(1)

      if (error) {
        console.error('Supabase fetch error:', error)
        return null
      }

      return data && data.length > 0 ? data[0] : null
    } catch (error) {
      console.error('Supabase fetch exception:', error)
      return null
    }
  }

  // 統合された気分データを取得（ローカル + Supabase）
  async getMoodDataWithSync(userId: string, date: string): Promise<{ 
    mood: number | null, 
    time: string | null, 
    source: string | null, 
    syncStatus: 'local' | 'supabase' | 'synced' | 'conflict_resolved' 
  }> {
    try {
      // ローカルデータを取得
      const localData = this.getMoodData(userId, date)
      
      // Supabaseデータを取得
      const supabaseData = await this.getSupabaseMoodData(userId, date)
      
      // 競合解決
      const resolved = this.resolveConflict(localData, supabaseData)
      
      // 同期状態を決定
      let syncStatus: 'local' | 'supabase' | 'synced' | 'conflict_resolved'
      
      if (!localData.mood && !supabaseData) {
        syncStatus = 'local' // データなし
      } else if (resolved.winner === 'local') {
        syncStatus = 'local'
        // ローカルが新しい場合、Supabaseに同期
        if (resolved.mood && resolved.time && supabaseData) {
          await this.syncToSupabase(userId, date, resolved.mood, resolved.time, resolved.source || 'home')
        }
      } else if (resolved.winner === 'supabase') {
        syncStatus = 'supabase'
        // Supabaseが新しい場合、ローカルに同期
        if (resolved.mood && resolved.time) {
          this.saveMoodData(userId, date, resolved.mood, resolved.time, resolved.source || 'supabase')
        }
      } else {
        syncStatus = 'synced'
      }
      
      // 同期状態を保存
      if (resolved.mood && resolved.time) {
        this.saveSyncState(userId, date, resolved.winner || 'local', resolved.time)
      }
      
      console.log('🔄 Data sync result:', {
        userId,
        date,
        localData,
        supabaseData,
        resolved,
        syncStatus
      })
      
      return {
        mood: resolved.mood,
        time: resolved.time,
        source: resolved.source,
        syncStatus
      }
    } catch (error) {
      console.error('Error in getMoodDataWithSync:', error)
      // エラーの場合はローカルデータのみを使用
      const localData = this.getMoodData(userId, date)
      return {
        mood: localData.mood ? parseInt(localData.mood, 10) : null,
        time: localData.time,
        source: localData.source,
        syncStatus: 'local'
      }
    }
  }

  // Supabaseにデータを同期
  private async syncToSupabase(userId: string, date: string, mood: number, time: string, source: string): Promise<boolean> {
    if (!this.supabaseClient) {
      return false
    }

    try {
      // 既存のレコードをチェック
      const { data: existing } = await this.supabaseClient
        .from('mood_logs')
        .select('id')
        .eq('user_id', userId.toString())
        .eq('date', date)
        .limit(1)

      if (existing && existing.length > 0) {
        // 更新
        const { error } = await this.supabaseClient
          .from('mood_logs')
          .update({ score: mood, updated_at: time })
          .eq('user_id', userId.toString())
          .eq('date', date)

        if (error) {
          console.error('Supabase update error:', error)
          return false
        }
      } else {
        // 新規作成
        const { error } = await this.supabaseClient
          .from('mood_logs')
          .insert({
            user_id: userId.toString(),
            date: date,
            score: mood,
            source: source,
            created_at: time
          })

        if (error) {
          console.error('Supabase insert error:', error)
          return false
        }
      }

      console.log('✅ Successfully synced to Supabase:', { userId, date, mood })
      return true
    } catch (error) {
      console.error('Supabase sync exception:', error)
      return false
    }
  }

  // 統合された気分データを保存（ローカル + Supabase）
  async saveMoodDataWithSync(userId: string, date: string, mood: number, time: string, source: string = 'home'): Promise<boolean> {
    try {
      // ローカルに保存
      this.saveMoodData(userId, date, mood, time, source)
      
      // Supabaseに同期
      const syncSuccess = await this.syncToSupabase(userId, date, mood, time, source)
      
      // 同期状態を保存
      this.saveSyncState(userId, date, syncSuccess ? 'supabase' : 'local', time)
      
      console.log('💾 Save with sync completed:', {
        userId,
        date,
        mood,
        time,
        source,
        syncSuccess
      })
      
      return true
    } catch (error) {
      console.error('Error in saveMoodDataWithSync:', error)
      // エラーの場合でもローカル保存は成功
      this.saveMoodData(userId, date, mood, time, source)
      return false
    }
  }

  // 過去N日間の統合された気分データを取得
  async getWeeklyMoodDataWithSync(userId: string, days: number = 7): Promise<Array<{ 
    mood: number, 
    date: string, 
    time: string, 
    source: string,
    syncStatus: 'local' | 'supabase' | 'synced' | 'conflict_resolved'
  }>> {
    const data: Array<{ 
      mood: number, 
      date: string, 
      time: string, 
      source: string,
      syncStatus: 'local' | 'supabase' | 'synced' | 'conflict_resolved'
    }> = []
    
    for (let i = 0; i < days; i++) {
      const date = new Date()
      date.setDate(date.getDate() - i)
      const dateStr = this.getLocalDateString(date)
      
      const moodData = await this.getMoodDataWithSync(userId, dateStr)
      if (moodData.mood && moodData.time) {
        data.push({
          mood: moodData.mood,
          date: dateStr,
          time: moodData.time,
          source: moodData.source || 'home',
          syncStatus: moodData.syncStatus
        })
      }
    }
    
    return data
  }

  // UUIDを生成するヘルパー関数
  private generateUUID(): string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0
      const v = c === 'x' ? r : (r & 0x3 | 0x8)
      return v.toString(16)
    })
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

      // 4. ゲストユーザーIDを取得または生成（UUID形式）
      let guestUserId = localStorage.getItem('guestUserId')
      if (!guestUserId) {
        guestUserId = this.generateUUID()
        localStorage.setItem('guestUserId', guestUserId)
        console.log('🆕 Generated new guest user ID (UUID):', guestUserId)
      } else {
        console.log('✅ Using existing guest user ID:', guestUserId)
      }
      
      this.currentUserId = guestUserId
      return guestUserId
    } catch (error) {
      console.error('❌ Error getting user ID:', error)
      // フォールバック: UUID形式のゲストID
      const fallbackId = this.generateUUID()
      console.log('🆘 Using fallback user ID (UUID):', fallbackId)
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
    
    // 古いユーザーIDのデータを新しいユーザーIDに移行
    const oldUserId = localStorage.getItem('userId')
    if (oldUserId && oldUserId !== userId) {
      console.log('🔄 Migrating data from old user ID to new user ID:', { old: oldUserId, new: userId })
      
      // 過去365日のデータを移行
      for (let i = 0; i < 365; i++) {
        const date = new Date()
        date.setDate(date.getDate() - i)
        const dateStr = this.getLocalDateString(date)

        // 気分データの移行
        const oldMoodKey = `mood_${oldUserId}_${dateStr}`
        const oldMoodTimeKey = `mood_time_${oldUserId}_${dateStr}`
        const oldMoodSourceKey = `mood_source_${oldUserId}_${dateStr}`
        
        const moodValue = localStorage.getItem(oldMoodKey)
        const moodTime = localStorage.getItem(oldMoodTimeKey)
        const moodSource = localStorage.getItem(oldMoodSourceKey)

        if (moodValue && moodTime) {
          // 新しいキーに移行
          localStorage.setItem(`mood_${userId}_${dateStr}`, moodValue)
          localStorage.setItem(`mood_time_${userId}_${dateStr}`, moodTime)
          if (moodSource) {
            localStorage.setItem(`mood_source_${userId}_${dateStr}`, moodSource)
          }

          // 古いキーを削除
          localStorage.removeItem(oldMoodKey)
          localStorage.removeItem(oldMoodTimeKey)
          localStorage.removeItem(oldMoodSourceKey)
          
          migratedDates.push(dateStr)
        }

        // 感謝データの移行
        const oldGratitudeKey = `gratitude_${oldUserId}_${dateStr}`
        const gratitudeValue = localStorage.getItem(oldGratitudeKey)
        if (gratitudeValue) {
          localStorage.setItem(`gratitude_${userId}_${dateStr}`, gratitudeValue)
          localStorage.removeItem(oldGratitudeKey)
        }
      }

      // 新しいユーザーIDを保存
      localStorage.setItem('userId', userId)
      this.currentUserId = userId
      
      console.log(`🔄 Migrated ${migratedDates.length} records from old user ID to new user ID`)
    }
    
    // 旧形式のゲストユーザーIDをUUID形式に移行
    const oldGuestUserId = localStorage.getItem('guestUserId')
    if (oldGuestUserId && !oldGuestUserId.includes('-')) {
      // UUID形式でない古いゲストIDの場合
      const newGuestUserId = this.generateUUID()
      console.log('🔄 Migrating old guest user ID to UUID format:', { old: oldGuestUserId, new: newGuestUserId })
      
      // 過去365日のデータを移行
      for (let i = 0; i < 365; i++) {
        const date = new Date()
        date.setDate(date.getDate() - i)
        const dateStr = this.getLocalDateString(date)

        // 気分データの移行
        const oldMoodKey = `mood_${oldGuestUserId}_${dateStr}`
        const oldMoodTimeKey = `mood_time_${oldGuestUserId}_${dateStr}`
        const oldMoodSourceKey = `mood_source_${oldGuestUserId}_${dateStr}`
        
        const moodValue = localStorage.getItem(oldMoodKey)
        const moodTime = localStorage.getItem(oldMoodTimeKey)
        const moodSource = localStorage.getItem(oldMoodSourceKey)

        if (moodValue && moodTime) {
          // 新しいUUIDキーに移行
          localStorage.setItem(`mood_${newGuestUserId}_${dateStr}`, moodValue)
          localStorage.setItem(`mood_time_${newGuestUserId}_${dateStr}`, moodTime)
          if (moodSource) {
            localStorage.setItem(`mood_source_${newGuestUserId}_${dateStr}`, moodSource)
          }

          // 古いキーを削除
          localStorage.removeItem(oldMoodKey)
          localStorage.removeItem(oldMoodTimeKey)
          localStorage.removeItem(oldMoodSourceKey)
          
          migratedDates.push(dateStr)
        }

        // 感謝データの移行
        const oldGratitudeKey = `gratitude_${oldGuestUserId}_${dateStr}`
        const gratitudeValue = localStorage.getItem(oldGratitudeKey)
        if (gratitudeValue) {
          localStorage.setItem(`gratitude_${newGuestUserId}_${dateStr}`, gratitudeValue)
          localStorage.removeItem(oldGratitudeKey)
        }
      }

      // 新しいUUIDを保存
      localStorage.setItem('guestUserId', newGuestUserId)
      this.currentUserId = newGuestUserId
      
      console.log(`🔄 Migrated ${migratedDates.length} records from old guest ID to new UUID format`)
    }
    
    // 既存の気分データの移行処理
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
    
    // オンライン/オフライン状態
    console.log('🌐 Online Status:', navigator.onLine ? 'Online' : 'Offline');
    console.log('🔗 Supabase Client:', this.supabaseClient ? 'Connected' : 'Not Connected');
    
    // ユーザー状態の判定
    const isGuest = userId.startsWith('guest_') || userId.includes('-');
    const isLoggedIn = localStorage.getItem('userId') && !isGuest;
    console.log('👤 User Type:', isLoggedIn ? 'Logged In User' : 'Guest User');
    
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
    
    // 同期状態の確認
    console.log('\n🔄 Sync Status:');
    const syncKeys = allKeys.filter(key => key.startsWith('sync_'));
    syncKeys.slice(0, 5).forEach(key => {
      const syncStatus = localStorage.getItem(key);
      const lastUpdateKey = key.replace('sync_', 'last_update_');
      const lastUpdate = localStorage.getItem(lastUpdateKey);
      console.log(`  ${key}: ${syncStatus} (last update: ${lastUpdate})`);
    });
    
    console.log('\n🔍===== DEBUG END =====🔍\n');
  }

  // オフライン/オンライン状態のテスト
  async testOfflineOnlineCapability(): Promise<void> {
    console.log('\n🧪===== OFFLINE/ONLINE CAPABILITY TEST =====🧪');
    
    const userId = this.getUserId();
    const testDate = this.getLocalDateString(new Date());
    const testMood = 4;
    const testTime = new Date().toISOString();
    
    console.log('📱 Test Environment:');
    console.log('  User ID:', userId);
    console.log('  Online Status:', navigator.onLine ? 'Online' : 'Offline');
    console.log('  Supabase Client:', this.supabaseClient ? 'Available' : 'Not Available');
    
    // 1. ローカル保存テスト
    console.log('\n💾 Testing Local Storage Save...');
    this.saveMoodData(userId, testDate, testMood, testTime, 'test');
    const localData = this.getMoodData(userId, testDate);
    console.log('  Local Save Result:', localData);
    
    // 2. 同期保存テスト
    console.log('\n🔄 Testing Sync Save...');
    const syncResult = await this.saveMoodDataWithSync(userId, testDate, testMood, testTime, 'test');
    console.log('  Sync Save Result:', syncResult);
    
    // 3. 同期取得テスト
    console.log('\n📊 Testing Sync Get...');
    const syncData = await this.getMoodDataWithSync(userId, testDate);
    console.log('  Sync Get Result:', syncData);
    
    // 4. クリーンアップ
    console.log('\n🧹 Cleaning up test data...');
    this.removeMoodData(userId, testDate);
    
    console.log('\n✅ Test completed successfully!');
    console.log('🧪===== TEST END =====🧪\n');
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
  console.log('  - userDataManager.testOfflineOnlineCapability()')
  console.log('  - userDataManager.getUserId()')
  console.log('  - userDataManager.migrateLegacyData()')
} 
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/lib/db';
import { useCallback } from 'react';

// Helper for local YYYY-MM-DD
const getLocalDateString = (date: Date = new Date()) => {
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export function useMoodLogs() {
  const today = getLocalDateString();

  // Today's log
  const todayLog = useLiveQuery(
    () => db.moodLogs.where('date').equals(today).first(),
    [today]
  );

  // Weekly logs (last 7 days including today)
  const weeklyLogs = useLiveQuery(
    async () => {
      // Calculate 7 days ago
      const d = new Date();
      d.setDate(d.getDate() - 6);
      const weekStartStr = getLocalDateString(d);
      
      return await db.moodLogs
        .where('date')
        .aboveOrEqual(weekStartStr)
        .toArray();
    },
    [today]
  );

  const saveMood = useCallback(async (mood: number) => {
    const todayStr = getLocalDateString();
    const now = new Date();
    const timeStr = now.toISOString();

    // Check if exists to update or add
    const existing = await db.moodLogs.where('date').equals(todayStr).first();
    
    if (existing && existing.id) {
       await db.moodLogs.update(existing.id, {
         score: mood,
         time: timeStr
       });
    } else {
      await db.moodLogs.add({
        date: todayStr,
        score: mood,
        time: timeStr,
        source: 'home',
        created_at: timeStr
      });
    }
  }, []);

  const resetTodayMood = useCallback(async () => {
    const todayStr = getLocalDateString();
    const logs = await db.moodLogs.where('date').equals(todayStr).toArray();
    if (logs.length > 0) {
      await db.moodLogs.bulkDelete(logs.map(log => log.id!));
    }
  }, []);

  return {
    todayLog,
    weeklyLogs,
    saveMood,
    resetTodayMood
  };
}

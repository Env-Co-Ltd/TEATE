
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../lib/db'

export function useAppLogs(range: { start: Date | null; end: Date | null } = { start: null, end: null }) {
  const logs = useLiveQuery(async () => {
    let fromDateStr = '1970-01-01'
    let toDateStr = '9999-12-31'

    if (range.start) {
      fromDateStr = range.start.toISOString().split('T')[0]
    }
    
    if (range.end) {
      // Include the end date by setting time to end of day or just comparing strings correctly
      // Dexie string comparison: "2023-01-01" <= date
      toDateStr = range.end.toISOString().split('T')[0]
    }

    const [moods, gratitudes, breathingSessions, panicLogs] = await Promise.all([
      db.moodLogs.where('date').between(fromDateStr, toDateStr, true, true).toArray(),
      db.gratitudeLogs.where('date').between(fromDateStr, toDateStr, true, true).toArray(),
      db.breathingSessions.where('date').between(fromDateStr, toDateStr, true, true).toArray(),
      db.panicAttackLogs.where('date').between(fromDateStr, toDateStr, true, true).toArray(),
    ])

    return {
      moods,
      gratitudes,
      breathingSessions,
      panicLogs
    }
  }, [range.start, range.end])

  return logs || {
    moods: [],
    gratitudes: [],
    breathingSessions: [],
    panicLogs: []
  }
}

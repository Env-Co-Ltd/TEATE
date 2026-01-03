import Dexie, { type Table } from 'dexie';

export interface MoodLog {
  id?: number;
  date: string; // YYYY-MM-DD
  score: number;
  time: string; // ISO string
  source: string;
  created_at: string;
  is_local?: boolean;
}

export interface GratitudeLog {
  id?: number;
  date: string;
  content: string;
  created_at: string;
  is_local?: boolean;
}

export interface BreathingSession {
  id?: number;
  duration: number; // seconds
  date: string;
  created_at: string;
  cycles?: number;
  activityType?: string;
  is_local?: boolean;
}

export interface PanicAttackLog {
  id?: number;
  date: string;
  time: string;
  had_attack: boolean;
  attack_strength?: number;
  took_medication?: boolean;
  recovery_time?: number;
  notes?: string;
  created_at: string;
  is_local?: boolean;
}

export interface ChatLog {
  id?: number;
  role?: 'user' | 'assistant' | 'system';
  content?: string;
  session_id?: string;
  message?: string;
  sender?: 'user' | 'assistant';
  timestamp?: string;
  language?: string;
  is_dangerous?: boolean;
  created_at: string;
  is_local?: boolean;
}

export class TeateDB extends Dexie {
  moodLogs!: Table<MoodLog>;
  gratitudeLogs!: Table<GratitudeLog>;
  breathingSessions!: Table<BreathingSession>;
  panicAttackLogs!: Table<PanicAttackLog>;
  chatLogs!: Table<ChatLog>;

  constructor() {
    super('TeateDB');
    this.version(1).stores({
      moodLogs: '++id, date, created_at',
      gratitudeLogs: '++id, date, created_at',
      breathingSessions: '++id, date, created_at',
      panicAttackLogs: '++id, date, created_at',
      chatLogs: '++id, session_id, created_at'
    });
  }
}

export const db = new TeateDB();

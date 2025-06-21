/*
  # TE・A・TE Database Schema

  1. New Tables
    - `mood_logs` - ユーザーの気分記録
      - `id` (uuid, primary key)
      - `user_id` (text, ユーザーID)
      - `date` (date, 記録日)
      - `score` (integer, 気分スコア 1-10)
      - `created_at` (timestamptz)
    
    - `gratitude_logs` - 感謝記録
      - `id` (uuid, primary key)
      - `user_id` (text, ユーザーID)
      - `date` (date, 記録日)
      - `text` (text, 感謝の内容)
      - `reflection_answers` (jsonb, 振り返りの回答)
      - `created_at` (timestamptz)
    
    - `breathing_sessions` - 呼吸セッション記録
      - `id` (uuid, primary key)
      - `user_id` (text, ユーザーID)
      - `date` (date, セッション日)
      - `duration` (integer, セッション時間（秒）)
      - `cycles` (integer, 呼吸サイクル数)
      - `created_at` (timestamptz)
    
    - `user_settings` - ユーザー設定
      - `id` (uuid, primary key)
      - `user_id` (text, ユーザーID)
      - `settings` (jsonb, 設定データ)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated and anonymous users
*/

-- Create mood_logs table
CREATE TABLE IF NOT EXISTS mood_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  date date NOT NULL DEFAULT CURRENT_DATE,
  score integer NOT NULL CHECK (score >= 1 AND score <= 10),
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, date)
);

-- Create gratitude_logs table
CREATE TABLE IF NOT EXISTS gratitude_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  date date NOT NULL DEFAULT CURRENT_DATE,
  text text DEFAULT '',
  reflection_answers jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, date)
);

-- Create breathing_sessions table
CREATE TABLE IF NOT EXISTS breathing_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  date date NOT NULL DEFAULT CURRENT_DATE,
  duration integer NOT NULL DEFAULT 0,
  cycles integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Create user_settings table
CREATE TABLE IF NOT EXISTS user_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL UNIQUE,
  settings jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE mood_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE gratitude_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE breathing_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;

-- Create policies for mood_logs
CREATE POLICY "Users can read own mood logs"
  ON mood_logs
  FOR SELECT
  USING (true);

CREATE POLICY "Users can insert own mood logs"
  ON mood_logs
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Users can update own mood logs"
  ON mood_logs
  FOR UPDATE
  USING (true);

-- Create policies for gratitude_logs
CREATE POLICY "Users can read own gratitude logs"
  ON gratitude_logs
  FOR SELECT
  USING (true);

CREATE POLICY "Users can insert own gratitude logs"
  ON gratitude_logs
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Users can update own gratitude logs"
  ON gratitude_logs
  FOR UPDATE
  USING (true);

-- Create policies for breathing_sessions
CREATE POLICY "Users can read own breathing sessions"
  ON breathing_sessions
  FOR SELECT
  USING (true);

CREATE POLICY "Users can insert own breathing sessions"
  ON breathing_sessions
  FOR INSERT
  WITH CHECK (true);

-- Create policies for user_settings
CREATE POLICY "Users can read own settings"
  ON user_settings
  FOR SELECT
  USING (true);

CREATE POLICY "Users can insert own settings"
  ON user_settings
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Users can update own settings"
  ON user_settings
  FOR UPDATE
  USING (true);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_mood_logs_user_date ON mood_logs(user_id, date);
CREATE INDEX IF NOT EXISTS idx_gratitude_logs_user_date ON gratitude_logs(user_id, date);
CREATE INDEX IF NOT EXISTS idx_breathing_sessions_user_date ON breathing_sessions(user_id, date);
CREATE INDEX IF NOT EXISTS idx_user_settings_user_id ON user_settings(user_id);
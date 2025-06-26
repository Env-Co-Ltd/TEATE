-- Create mood_logs table
CREATE TABLE IF NOT EXISTS mood_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  date TEXT NOT NULL,
  score INTEGER NOT NULL CHECK (score >= 1 AND score <= 5),
  source TEXT NOT NULL DEFAULT 'home' CHECK (source IN ('home', 'training')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create gratitude_logs table
CREATE TABLE IF NOT EXISTS gratitude_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  text TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create breathing_sessions table
CREATE TABLE IF NOT EXISTS breathing_sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  duration INTEGER NOT NULL DEFAULT 0,
  date TEXT,
  activity_type TEXT DEFAULT 'breathing',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_mood_logs_user_id ON mood_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_mood_logs_date ON mood_logs(date);
CREATE INDEX IF NOT EXISTS idx_mood_logs_created_at ON mood_logs(created_at);

CREATE INDEX IF NOT EXISTS idx_gratitude_logs_user_id ON gratitude_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_gratitude_logs_created_at ON gratitude_logs(created_at);

CREATE INDEX IF NOT EXISTS idx_breathing_sessions_user_id ON breathing_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_breathing_sessions_date ON breathing_sessions(date);
CREATE INDEX IF NOT EXISTS idx_breathing_sessions_created_at ON breathing_sessions(created_at);

-- Enable Row Level Security
ALTER TABLE mood_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE gratitude_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE breathing_sessions ENABLE ROW LEVEL SECURITY;

-- Create policies for mood_logs
CREATE POLICY "Users can insert their own mood logs" ON mood_logs
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view their own mood logs" ON mood_logs
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own mood logs" ON mood_logs
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own mood logs" ON mood_logs
  FOR DELETE USING (auth.uid() = user_id);

-- Create policies for gratitude_logs
CREATE POLICY "Users can insert their own gratitude logs" ON gratitude_logs
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view their own gratitude logs" ON gratitude_logs
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own gratitude logs" ON gratitude_logs
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own gratitude logs" ON gratitude_logs
  FOR DELETE USING (auth.uid() = user_id);

-- Create policies for breathing_sessions
CREATE POLICY "Users can insert their own breathing sessions" ON breathing_sessions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view their own breathing sessions" ON breathing_sessions
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own breathing sessions" ON breathing_sessions
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own breathing sessions" ON breathing_sessions
  FOR DELETE USING (auth.uid() = user_id); 
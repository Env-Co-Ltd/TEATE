-- Create panic_attack_logs table
CREATE TABLE IF NOT EXISTS panic_attack_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  had_attack BOOLEAN NOT NULL DEFAULT false,
  attack_strength INTEGER CHECK (attack_strength >= 1 AND attack_strength <= 5),
  took_medication BOOLEAN,
  recovery_time INTEGER CHECK (recovery_time >= 0),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_panic_attack_logs_user_id ON panic_attack_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_panic_attack_logs_created_at ON panic_attack_logs(created_at);

-- Enable Row Level Security
ALTER TABLE panic_attack_logs ENABLE ROW LEVEL SECURITY;

-- Create policy to allow users to insert their own records
CREATE POLICY "Users can insert their own panic attack logs" ON panic_attack_logs
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Create policy to allow users to view their own records
CREATE POLICY "Users can view their own panic attack logs" ON panic_attack_logs
  FOR SELECT USING (auth.uid() = user_id);

-- Create policy to allow users to update their own records
CREATE POLICY "Users can update their own panic attack logs" ON panic_attack_logs
  FOR UPDATE USING (auth.uid() = user_id);

-- Create policy to allow users to delete their own records
CREATE POLICY "Users can delete their own panic attack logs" ON panic_attack_logs
  FOR DELETE USING (auth.uid() = user_id); 
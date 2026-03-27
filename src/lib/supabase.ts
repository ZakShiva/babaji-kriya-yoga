import { createClient } from '@supabase/supabase-js';

const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL ?? 'https://rmwrutbjrvftgyrosaqa.supabase.co';
const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY ??
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJtd3J1dGJqcnZmdGd5cm9zYXFhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDMwOTE3OTQsImV4cCI6MjA1ODY2Nzc5NH0.uDrwZJUj-b67VG_tCjmAR6b6s9bN5WHJ7CJhYv5sAGI';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export const AI_FUNCTION_NAME = import.meta.env.VITE_SUPABASE_AI_FUNCTION ?? 'ai-assistant';

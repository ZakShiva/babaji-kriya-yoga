export type SessionType = 'morning' | 'evening';
export type MainTab = 'home' | 'calendar' | 'library' | 'profile';
export type ScreenKey =
  | MainTab
  | 'mala'
  | 'blog'
  | 'techniques'
  | 'acharya'
  | 'teacher';

export interface Profile {
  id: string;
  display_name: string | null;
  initiation_level: number | null;
  is_acharya: boolean | null;
  is_teacher: boolean | null;
  language: string | null;
}

export interface SadhanaLog {
  id?: string;
  user_id: string;
  date: string;
  session_type: SessionType;
  pranayama_done: boolean;
  dhyana_done: boolean;
  hatha_done: boolean;
  japa_done: boolean;
}

export interface MalaLog {
  id?: string;
  user_id: string;
  mantra_name: string;
  count: number;
  date: string;
  is_private: boolean;
}

export interface CalendarEntry {
  id: string;
  title: string;
  description: string | null;
  date: string;
  type: string;
  location?: string | null;
  source: 'liturgical' | 'community';
}

export interface BlogPost {
  id: string;
  author_id: string;
  content: string;
  photo_url: string | null;
  original_language: string | null;
  translations: Record<string, string> | null;
  created_at?: string;
  author_name?: string | null;
}

export interface KriyaTechnique {
  id: string;
  name_translated: string;
  description: string | null;
  min_level: number;
}

export interface Initiation {
  id: string;
  student_id: string;
  acharya_id: string | null;
  level: number;
  date: string;
  location: string | null;
}

export interface CommunityEventInput {
  title: string;
  description: string;
  event_date: string;
  location: string;
}

export interface AiMessage {
  role: 'user' | 'assistant';
  content: string;
}

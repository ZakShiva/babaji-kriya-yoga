// BABAJI'S KRIYA YOGA — COMPLETE APP SOURCE
// Version: 1.0 | Date: 2026-03-27
// Ready for Lovable import + Supabase connection

import React, { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import { Calendar, Book, User, Home, Plus, ChevronDown, ChevronUp } from 'lucide-react';

// Supabase client (Lovable will auto-configure with env vars)
const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);

// ============================================================================
// TYPES
// ============================================================================

interface UserProfile {
  id: string;
  display_name: string | null;
  initiation_level: number;
  is_acharya: boolean;
  is_teacher: boolean;
  language: string;
}

interface SadhanaSession {
  id: string;
  date: string;
  session_type: 'morning' | 'evening';
  pranayama_done: boolean;
  dhyana_done: boolean;
  hatha_done: boolean;
  japa_done: boolean;
  duration_minutes: number | null;
}

interface MalaLog {
  id: string;
  mantra_name: string;
  count: number;
  date: string;
}

interface BlogPost {
  id: string;
  author_id: string;
  content: string;
  photo_url: string | null;
  created_at: string;
  author?: {
    display_name: string;
    initiation_level: number;
  };
}

// ============================================================================
// MAIN APP
// ============================================================================

export default function BabajiKriyaYogaApp() {
  const [currentTab, setCurrentTab] = useState<'home' | 'calendar' | 'library' | 'profile'>('home');
  const [session, setSession] = useState<any>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [showAuth, setShowAuth] = useState(false);

  // Load session on mount
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) {
        loadProfile(session.user.id);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) {
        loadProfile(session.user.id);
      } else {
        setProfile(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const loadProfile = async (userId: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (data) {
      setProfile(data);
    }
  };

  // Not logged in → show auth
  if (!session) {
    return <AuthScreen onSuccess={() => setShowAuth(false)} />;
  }

  // Logged in → show main app
  return (
    <div className="min-h-screen bg-[#F5F0E8] text-[#1A1710] font-mono">
      {/* Header */}
      <header className="bg-[#EDE8DC] border-b border-[#D4CBB8] px-6 py-4">
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          <h1 className="text-xl font-bold tracking-wider text-[#B8960C]">
            🕉️ BABAJI KRIYA YOGA
          </h1>
          {profile && (
            <div className="text-xs text-[#4A4438]">
              {profile.display_name || 'Practitioner'} · L{profile.initiation_level}
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto p-6 pb-24">
        {currentTab === 'home' && <HomeScreen profile={profile} />}
        {currentTab === 'calendar' && <CalendarScreen />}
        {currentTab === 'library' && <LibraryScreen profile={profile} />}
        {currentTab === 'profile' && <ProfileScreen profile={profile} session={session} />}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-[#EDE8DC] border-t border-[#D4CBB8] px-6 py-3">
        <div className="flex justify-around max-w-7xl mx-auto">
          {[
            { id: 'home', icon: Home, label: 'Home' },
            { id: 'calendar', icon: Calendar, label: 'Calendar' },
            { id: 'library', icon: Book, label: 'Library' },
            { id: 'profile', icon: User, label: 'Profile' },
          ].map(({ id, icon: Icon, label }) => (
            <button
              key={id}
              onClick={() => setCurrentTab(id as any)}
              className={`flex flex-col items-center gap-1 px-4 py-2 rounded transition-colors ${
                currentTab === id
                  ? 'text-[#E8006E]'
                  : 'text-[#8A7F6E] hover:text-[#4A4438]'
              }`}
            >
              <Icon size={20} />
              <span className="text-[10px] uppercase tracking-wider">{label}</span>
            </button>
          ))}
        </div>
      </nav>

      {/* Floating AI Assistant (placeholder) */}
      <button
        className="fixed bottom-24 right-6 w-14 h-14 rounded-full bg-[#E8006E] text-white shadow-lg flex items-center justify-center text-2xl hover:bg-[#FF1A7E] transition-colors"
        title="AI Assistant"
      >
        🕉️
      </button>
    </div>
  );
}

// ============================================================================
// AUTH SCREEN
// ============================================================================

function AuthScreen({ onSuccess }: { onSuccess: () => void }) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
        });

        if (error) throw error;

        // Create profile
        if (data.user) {
          const { error: profileError } = await supabase
            .from('profiles')
            .insert({
              id: data.user.id,
              display_name: displayName,
              initiation_level: 0,
            });

          if (profileError) throw profileError;
        }

        onSuccess();
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;
        onSuccess();
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F0E8] flex items-center justify-center p-6 font-mono">
      <div className="w-full max-w-md bg-[#EDE8DC] border border-[#D4CBB8] rounded-lg p-8">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-[#B8960C] mb-2">🕉️ BABAJI KRIYA YOGA</h1>
          <p className="text-sm text-[#4A4438]">
            {isSignUp ? 'Create Account' : 'Sign In'}
          </p>
        </div>

        <form onSubmit={handleAuth} className="space-y-4">
          {isSignUp && (
            <input
              type="text"
              placeholder="Display Name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-4 py-3 bg-[#E4DDD0] border border-[#D4CBB8] rounded text-sm focus:outline-none focus:border-[#B8960C]"
              required
            />
          )}

          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-3 bg-[#E4DDD0] border border-[#D4CBB8] rounded text-sm focus:outline-none focus:border-[#B8960C]"
            required
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-3 bg-[#E4DDD0] border border-[#D4CBB8] rounded text-sm focus:outline-none focus:border-[#B8960C]"
            required
          />

          {error && (
            <div className="text-xs text-[#CC3300] bg-red-50 p-3 rounded">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-[#E8006E] text-white font-semibold rounded hover:bg-[#FF1A7E] transition-colors disabled:opacity-50"
          >
            {loading ? 'Loading...' : isSignUp ? 'Create Account' : 'Sign In'}
          </button>
        </form>

        <button
          onClick={() => setIsSignUp(!isSignUp)}
          className="w-full mt-4 text-sm text-[#4A4438] hover:text-[#B8960C]"
        >
          {isSignUp ? 'Already have an account? Sign in' : 'Need an account? Sign up'}
        </button>
      </div>
    </div>
  );
}

// ============================================================================
// HOME SCREEN (Sadhana Tracker)
// ============================================================================

function HomeScreen({ profile }: { profile: UserProfile | null }) {
  const [todaySadhana, setTodaySadhana] = useState<{
    morning: SadhanaSession | null;
    evening: SadhanaSession | null;
  }>({ morning: null, evening: null });

  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    loadTodaySadhana();
  }, []);

  const loadTodaySadhana = async () => {
    if (!profile) return;

    const { data } = await supabase
      .from('sadhana_log')
      .select('*')
      .eq('user_id', profile.id)
      .eq('date', today);

    if (data) {
      setTodaySadhana({
        morning: data.find((s) => s.session_type === 'morning') || null,
        evening: data.find((s) => s.session_type === 'evening') || null,
      });
    }
  };

  const togglePractice = async (
    sessionType: 'morning' | 'evening',
    practice: 'pranayama' | 'dhyana' | 'hatha' | 'japa'
  ) => {
    if (!profile) return;

    const session = todaySadhana[sessionType];
    const practiceField = `${practice}_done`;

    if (session) {
      // Update existing
      const { error } = await supabase
        .from('sadhana_log')
        .update({ [practiceField]: !session[practiceField as keyof SadhanaSession] })
        .eq('id', session.id);

      if (!error) loadTodaySadhana();
    } else {
      // Create new
      const { error } = await supabase
        .from('sadhana_log')
        .insert({
          user_id: profile.id,
          date: today,
          session_type: sessionType,
          [practiceField]: true,
        });

      if (!error) loadTodaySadhana();
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-[#B8960C]">
        SADHANA OGGI — {new Date().toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })}
      </h2>

      {/* Morning Session */}
      <div className="bg-[#EDE8DC] border border-[#D4CBB8] rounded-lg p-6">
        <h3 className="text-sm font-semibold text-[#4A4438] mb-4 flex items-center gap-2">
          ☀️ MATTINA
        </h3>

        <div className="space-y-3">
          {[
            { id: 'pranayama', label: 'Pranayama' },
            { id: 'dhyana', label: 'Dhyana' },
            { id: 'hatha', label: '18 Hatha' },
            { id: 'japa', label: 'Mala' },
          ].map((practice) => (
            <button
              key={practice.id}
              onClick={() => togglePractice('morning', practice.id as any)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded transition-colors ${
                todaySadhana.morning?.[`${practice.id}_done` as keyof SadhanaSession]
                  ? 'bg-[#E8F5EE] text-[#2D7A4F]'
                  : 'bg-[#E4DDD0] text-[#4A4438] hover:bg-[#D4CBB8]'
              }`}
            >
              <div className="text-lg">
                {todaySadhana.morning?.[`${practice.id}_done` as keyof SadhanaSession] ? '✅' : '⏹️'}
              </div>
              <div className="text-sm font-semibold">{practice.label}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Evening Session */}
      <div className="bg-[#EDE8DC] border border-[#D4CBB8] rounded-lg p-6">
        <h3 className="text-sm font-semibold text-[#4A4438] mb-4 flex items-center gap-2">
          🌙 SERA
        </h3>

        <div className="space-y-3">
          {[
            { id: 'pranayama', label: 'Pranayama' },
            { id: 'dhyana', label: 'Dhyana' },
          ].map((practice) => (
            <button
              key={practice.id}
              onClick={() => togglePractice('evening', practice.id as any)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded transition-colors ${
                todaySadhana.evening?.[`${practice.id}_done` as keyof SadhanaSession]
                  ? 'bg-[#E8F5EE] text-[#2D7A4F]'
                  : 'bg-[#E4DDD0] text-[#4A4438] hover:bg-[#D4CBB8]'
              }`}
            >
              <div className="text-lg">
                {todaySadhana.evening?.[`${practice.id}_done` as keyof SadhanaSession] ? '✅' : '⏹️'}
              </div>
              <div className="text-sm font-semibold">{practice.label}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Stats Preview */}
      <div className="bg-[#EDE8DC] border border-[#D4CBB8] rounded-lg p-6">
        <h3 className="text-sm font-semibold text-[#B8960C] mb-4">📊 STATISTICHE</h3>
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-2xl font-bold text-[#E8006E]">47</div>
            <div className="text-xs text-[#8A7F6E]">Giorni streak</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-[#E8006E]">28</div>
            <div className="text-xs text-[#8A7F6E]">Mala mese</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-[#E8006E]">94</div>
            <div className="text-xs text-[#8A7F6E]">Sessioni</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// CALENDAR SCREEN
// ============================================================================

function CalendarScreen() {
  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-[#B8960C]">📅 CALENDARIO</h2>

      <div className="bg-[#EDE8DC] border border-[#D4CBB8] rounded-lg p-6">
        <h3 className="text-sm font-semibold text-[#4A4438] mb-4">MARZO 2026</h3>

        <div className="space-y-3">
          {[
            { date: '1', type: '🌑', name: 'Amavasya (New Moon)' },
            { date: '5', type: '🕉️', name: 'Ekadashi' },
            { date: '8', type: '🎉', name: 'Mahashivaratri' },
            { date: '12', type: '📅', name: 'L2 Initiation (Rome)' },
            { date: '19', type: '🕉️', name: 'Ekadashi' },
            { date: '30', type: '🌕', name: 'Purnima (Full Moon)' },
          ].map((event) => (
            <div
              key={event.date}
              className="flex items-center gap-3 px-4 py-3 bg-[#E4DDD0] rounded hover:bg-[#D4CBB8] transition-colors cursor-pointer"
            >
              <div className="text-lg">{event.type}</div>
              <div>
                <div className="text-sm font-semibold">{event.date} — {event.name}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex gap-2">
        <button className="px-4 py-2 bg-[#E4DDD0] border border-[#D4CBB8] rounded text-xs hover:bg-[#D4CBB8]">
          Vedico
        </button>
        <button className="px-4 py-2 bg-[#E4DDD0] border border-[#D4CBB8] rounded text-xs hover:bg-[#D4CBB8]">
          Eventi
        </button>
      </div>
    </div>
  );
}

// ============================================================================
// LIBRARY SCREEN
// ============================================================================

function LibraryScreen({ profile }: { profile: UserProfile | null }) {
  const [expandedSection, setExpandedSection] = useState<string | null>(null);

  const sections = [
    {
      id: 'hatha',
      icon: '🕉️',
      title: 'HATHA YOGA',
      subtitle: '18 Posture di Babaji',
      locked: false,
    },
    {
      id: 'kriya_l1',
      icon: '🔒',
      title: 'KRIYA L1',
      subtitle: '144 Tecniche — Livello 1',
      locked: (profile?.initiation_level || 0) < 1,
    },
    {
      id: 'kriya_l2',
      icon: '🔒',
      title: 'KRIYA L2',
      subtitle: '144 Tecniche — Livello 2',
      locked: (profile?.initiation_level || 0) < 2,
    },
    {
      id: 'kriya_l3',
      icon: '🔒',
      title: 'KRIYA L3',
      subtitle: '144 Tecniche — Livello 3',
      locked: (profile?.initiation_level || 0) < 3,
    },
    {
      id: 'journal',
      icon: '📚',
      title: 'JOURNAL ARTICLES',
      subtitle: 'Insegnamenti 1994–2025',
      locked: false,
    },
    {
      id: 'siddha',
      icon: '👤',
      title: '18 SIDDHA',
      subtitle: 'Maestri della tradizione',
      locked: false,
    },
  ];

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-[#B8960C]">📚 LIBRARY</h2>

      <div className="space-y-3">
        {sections.map((section) => (
          <div
            key={section.id}
            className={`bg-[#EDE8DC] border border-[#D4CBB8] rounded-lg overflow-hidden ${
              section.locked ? 'opacity-60' : ''
            }`}
          >
            <button
              onClick={() => !section.locked && setExpandedSection(
                expandedSection === section.id ? null : section.id
              )}
              className="w-full flex items-center justify-between px-6 py-4 hover:bg-[#E4DDD0] transition-colors"
              disabled={section.locked}
            >
              <div className="flex items-center gap-4">
                <div className="text-2xl">{section.icon}</div>
                <div className="text-left">
                  <div className="font-semibold text-sm">{section.title}</div>
                  <div className="text-xs text-[#8A7F6E]">{section.subtitle}</div>
                </div>
              </div>

              {section.locked ? (
                <div className="text-xs text-[#CC3300]">Richiede L{section.id.slice(-1)}</div>
              ) : (
                <ChevronDown className={`transition-transform ${expandedSection === section.id ? 'rotate-180' : ''}`} size={16} />
              )}
            </button>

            {!section.locked && expandedSection === section.id && (
              <div className="px-6 py-4 bg-[#E4DDD0] border-t border-[#D4CBB8]">
                <p className="text-xs text-[#4A4438]">
                  Contenuto in arrivo — La libreria sarà popolata nella Fase 2.
                </p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// PROFILE SCREEN
// ============================================================================

function ProfileScreen({ profile, session }: { profile: UserProfile | null; session: any }) {
  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  if (!profile) return null;

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-[#B8960C]">👤 PROFILO</h2>

      {/* Profile Info */}
      <div className="bg-[#EDE8DC] border border-[#D4CBB8] rounded-lg p-6">
        <div className="text-center mb-6">
          <div className="w-20 h-20 bg-[#B8960C] rounded-full mx-auto mb-3 flex items-center justify-center text-3xl text-white">
            {profile.display_name?.[0]?.toUpperCase() || '👤'}
          </div>
          <h3 className="font-bold text-lg">{profile.display_name || 'Practitioner'}</h3>
          <p className="text-xs text-[#8A7F6E]">{session.user.email}</p>
        </div>

        {/* Initiation Level */}
        <div className="bg-[#E4DDD0] rounded-lg p-4 mb-4">
          <div className="text-xs text-[#4A4438] mb-1">🕉️ INIZIAZIONE</div>
          <div className="font-bold">
            Livello {profile.initiation_level}
            {profile.initiation_level === 0 && ' (Student)'}
            {profile.initiation_level === 1 && ' (First Initiation)'}
            {profile.initiation_level === 2 && ' (Second Initiation)'}
            {profile.initiation_level === 3 && ' (Third Initiation)'}
          </div>
        </div>

        {/* Settings */}
        <div className="space-y-3">
          <div>
            <label className="text-xs text-[#8A7F6E] block mb-1">Lingua</label>
            <select className="w-full px-4 py-2 bg-[#E4DDD0] border border-[#D4CBB8] rounded text-sm">
              <option value="it">Italiano</option>
              <option value="en">English</option>
              <option value="fr">Français</option>
            </select>
          </div>

          <div>
            <label className="text-xs text-[#8A7F6E] block mb-1">Timezone</label>
            <select className="w-full px-4 py-2 bg-[#E4DDD0] border border-[#D4CBB8] rounded text-sm">
              <option value="Europe/Rome">Europe/Rome</option>
              <option value="America/New_York">America/New_York</option>
              <option value="Asia/Kolkata">Asia/Kolkata</option>
            </select>
          </div>
        </div>
      </div>

      {/* Sign Out */}
      <button
        onClick={handleSignOut}
        className="w-full py-3 bg-[#E4DDD0] border border-[#B8AA94] text-[#4A4438] rounded hover:bg-[#D4CBB8] transition-colors"
      >
        Esci dall'account
      </button>
    </div>
  );
}

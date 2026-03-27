import { useEffect, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  Flower2,
  GraduationCap,
  Home,
  Shield,
  User,
} from 'lucide-react';
import { AuthScreen } from './components/AuthScreen';
import { HomeScreen } from './components/HomeScreen';
import { CalendarScreen } from './components/CalendarScreen';
import { LibraryScreen } from './components/LibraryScreen';
import { ProfileScreen } from './components/ProfileScreen';
import { MalaCounter } from './components/MalaCounter';
import { BlogFeed } from './components/BlogFeed';
import { KriyaTechniques } from './components/KriyaTechniques';
import { AcharyaPanel } from './components/AcharyaPanel';
import { TeacherResources } from './components/TeacherResources';
import { AIAssistant } from './components/AIAssistant';
import { supabase } from './lib/supabase';
import { MainTab, Profile, ScreenKey } from './types';
import { classNames } from './lib/utils';

const mainTabs: Array<{ key: MainTab; label: string; icon: typeof Home }> = [
  { key: 'home', label: 'Home', icon: Home },
  { key: 'calendar', label: 'Calendar', icon: CalendarDays },
  { key: 'library', label: 'Library', icon: BookOpen },
  { key: 'profile', label: 'Profile', icon: User },
];

function App() {
  const [sessionUserId, setSessionUserId] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [activeScreen, setActiveScreen] = useState<ScreenKey>('home');
  const [loading, setLoading] = useState(true);
  const [aiOpen, setAiOpen] = useState(false);

  useEffect(() => {
    const bootstrap = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const userId = session?.user.id ?? null;
      setSessionUserId(userId);
      if (userId) await loadProfile(userId);
      setLoading(false);
    };

    void bootstrap();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const userId = session?.user.id ?? null;
      setSessionUserId(userId);
      if (userId) {
        void loadProfile(userId);
      } else {
        setProfile(null);
        setActiveScreen('home');
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const loadProfile = async (userId: string) => {
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
    if (data) {
      setProfile(data as Profile);
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return;

    const fallbackProfile = {
      id: userId,
      display_name: user.user_metadata.display_name || user.email?.split('@')[0] || 'Practitioner',
      initiation_level: 0,
      is_acharya: false,
      is_teacher: false,
      language: 'en',
    };

    const { data: inserted } = await supabase.from('profiles').upsert(fallbackProfile).select().single();
    setProfile((inserted as Profile) ?? fallbackProfile);
  };

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center text-stone-600">Loading...</div>;
  }

  if (!sessionUserId || !profile) {
    return <AuthScreen onAuthenticated={() => undefined} />;
  }

  const renderScreen = () => {
    switch (activeScreen) {
      case 'home':
        return <HomeScreen profile={profile} navigate={setActiveScreen} />;
      case 'calendar':
        return <CalendarScreen />;
      case 'library':
        return <LibraryScreen profile={profile} />;
      case 'profile':
        return (
          <ProfileScreen
            profile={profile}
            setProfile={setProfile}
            onSignOut={() => {
              setSessionUserId(null);
              setProfile(null);
            }}
            navigate={setActiveScreen}
          />
        );
      case 'mala':
        return <MalaCounter profile={profile} onBack={() => setActiveScreen('home')} />;
      case 'blog':
        return <BlogFeed profile={profile} onBack={() => setActiveScreen('home')} />;
      case 'techniques':
        return <KriyaTechniques profile={profile} onBack={() => setActiveScreen('home')} />;
      case 'acharya':
        return profile.is_acharya ? (
          <AcharyaPanel profile={profile} onBack={() => setActiveScreen('home')} />
        ) : (
          <ProfileScreen
            profile={profile}
            setProfile={setProfile}
            onBack={() => setActiveScreen('home')}
            onSignOut={() => {
              setSessionUserId(null);
              setProfile(null);
            }}
            navigate={setActiveScreen}
          />
        );
      case 'teacher':
        return profile.is_teacher ? (
          <TeacherResources onBack={() => setActiveScreen('home')} />
        ) : (
          <ProfileScreen
            profile={profile}
            setProfile={setProfile}
            onBack={() => setActiveScreen('home')}
            onSignOut={() => {
              setSessionUserId(null);
              setProfile(null);
            }}
            navigate={setActiveScreen}
          />
        );
      default:
        return <HomeScreen profile={profile} navigate={setActiveScreen} />;
    }
  };

  return (
    <div className="min-h-screen pb-28 text-ink">
      <header className="sticky top-0 z-30 border-b border-gold/15 bg-cream/85 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 md:px-6">
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-gold/15 p-3 text-gold">
              <Flower2 size={24} />
            </div>
            <div>
              <div className="font-display text-3xl leading-none">Babaji's Kriya Yoga</div>
              <div className="text-xs uppercase tracking-[0.22em] text-stone-500">
                Sadhana, study, community, guidance
              </div>
            </div>
          </div>
          <div className="hidden flex-wrap gap-2 lg:flex">
            {profile.is_teacher && (
              <button
                type="button"
                onClick={() => setActiveScreen('teacher')}
                className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm text-stone-700"
              >
                <GraduationCap size={16} />
                Teacher
              </button>
            )}
            {profile.is_acharya && (
              <button
                type="button"
                onClick={() => setActiveScreen('acharya')}
                className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm text-stone-700"
              >
                <Shield size={16} />
                Acharya
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 md:px-6">{renderScreen()}</main>

      <button
        type="button"
        onClick={() => setAiOpen(true)}
        className="fixed bottom-24 right-5 z-40 flex h-16 w-16 items-center justify-center rounded-full bg-magenta text-2xl text-white shadow-2xl transition hover:scale-105"
        aria-label="Open AI assistant"
      >
        🕉️
      </button>

      <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-gold/15 bg-cream/90 backdrop-blur">
        <div className="mx-auto grid max-w-2xl grid-cols-4 gap-2 px-3 py-3">
          {mainTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveScreen(tab.key)}
              className={classNames(
                'flex flex-col items-center gap-1 rounded-2xl px-3 py-2 text-xs font-semibold uppercase tracking-[0.2em] transition',
                activeScreen === tab.key ? 'bg-magenta text-white' : 'text-stone-500',
              )}
            >
              <tab.icon size={18} />
              {tab.label}
            </button>
          ))}
        </div>
      </nav>

      <AIAssistant profile={profile} open={aiOpen} onClose={() => setAiOpen(false)} />
    </div>
  );
}

export default App;

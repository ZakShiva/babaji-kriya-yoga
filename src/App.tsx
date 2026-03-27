import { useEffect, useState } from 'react';
import { AuthScreen } from './components/AuthScreen';
import { AppShell } from './components/AppShell';
import { supabase } from './lib/supabase';
import { Profile } from './types';

function App() {
  const [sessionUserId, setSessionUserId] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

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

  return (
    <AppShell
      profile={profile}
      setProfile={setProfile}
      onSignOut={() => {
        setSessionUserId(null);
        setProfile(null);
      }}
    />
  );
}

export default App;

import { Dispatch, SetStateAction, useEffect, useState } from 'react';
import { ArrowLeft, LogOut, Save } from 'lucide-react';
import { useAppShell } from '../context/AppShellContext';
import { useCachedResource } from '../hooks/useCachedResource';
import { supabase } from '../lib/supabase';
import { formatLongDate } from '../lib/utils';
import { Initiation, Profile, ScreenKey } from '../types';

interface ProfileScreenProps {
  profile: Profile;
  setProfile: Dispatch<SetStateAction<Profile | null>>;
  onBack?: () => void;
  onSignOut: () => void;
  navigate: (screen: ScreenKey) => void;
}

export function ProfileScreen({
  profile,
  setProfile,
  onBack,
  onSignOut,
  navigate,
}: ProfileScreenProps) {
  const { registerRefresh } = useAppShell();
  const [displayName, setDisplayName] = useState(profile.display_name || '');
  const [language, setLanguage] = useState(profile.language || 'en');
  const [status, setStatus] = useState<string | null>(null);

  const timelineResource = useCachedResource<Initiation[]>({
    cacheKey: `profile:timeline:${profile.id}`,
    loader: async () => {
      const { data, error } = await supabase
        .from('initiations')
        .select('*')
        .eq('student_id', profile.id)
        .order('date', { ascending: false });
      if (error) throw error;
      return (data ?? []) as Initiation[];
    },
  });

  useEffect(() => registerRefresh('profile', async () => {
    await timelineResource.refresh();
  }), [registerRefresh, timelineResource]);

  const handleSave = async () => {
    const updates = {
      id: profile.id,
      display_name: displayName,
      language,
    };
    const { error } = await supabase.from('profiles').upsert(updates);
    if (error) {
      setStatus(error.message);
      return;
    }
    setProfile((current) => (current ? { ...current, ...updates } : current));
    setStatus('Profile updated.');
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    onSignOut();
  };

  return (
    <div className="space-y-5">
      {onBack && (
        <button type="button" onClick={onBack} className="flex items-center gap-2 text-sm text-stone-600">
          <ArrowLeft size={18} />
          Back
        </button>
      )}
      <section className="rounded-[2rem] border border-gold/20 bg-white/75 p-6 shadow-glow backdrop-blur">
        <p className="text-sm uppercase tracking-[0.3em] text-gold">Profile</p>
        <h1 className="font-display text-5xl text-ink">{profile.display_name || 'Practitioner'}</h1>
        <p className="mt-3 max-w-3xl text-sm text-stone-600">
          Initiation level {profile.initiation_level ?? 0}. Acharya: {profile.is_acharya ? 'yes' : 'no'}. Teacher:{' '}
          {profile.is_teacher ? 'yes' : 'no'}.
        </p>
      </section>

      <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
        <section className="rounded-[2rem] border border-sand bg-white/80 p-5">
          <h2 className="font-display text-3xl text-ink">Settings</h2>
          <div className="mt-4 space-y-4">
            <label className="block">
              <span className="mb-1 block text-sm text-stone-700">Display name</span>
              <input
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                className="w-full rounded-2xl border border-sand bg-cream/70 px-4 py-3 outline-none focus:border-gold"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm text-stone-700">Language</span>
              <select
                value={language}
                onChange={(event) => setLanguage(event.target.value)}
                className="w-full rounded-2xl border border-sand bg-cream/70 px-4 py-3 outline-none focus:border-gold"
              >
                {['en', 'it', 'fr', 'de', 'pt', 'hi', 'ta'].map((item) => (
                  <option key={item} value={item}>
                    {item.toUpperCase()}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => void handleSave()}
                className="flex items-center gap-2 rounded-2xl bg-gold px-4 py-3 font-semibold text-white"
              >
                <Save size={18} />
                Save Settings
              </button>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="flex items-center gap-2 rounded-2xl bg-ink px-4 py-3 font-semibold text-white"
              >
                <LogOut size={18} />
                Logout
              </button>
            </div>
            {status && <p className="rounded-2xl bg-cream px-4 py-3 text-sm text-stone-700">{status}</p>}
          </div>
        </section>

        <section className="rounded-[2rem] border border-sand bg-white/80 p-5">
          <h2 className="font-display text-3xl text-ink">Initiation Timeline</h2>
          <div className="mt-4 space-y-3">
            {(timelineResource.data ?? []).length === 0 && !timelineResource.loading && (
              <p className="rounded-2xl bg-cream/70 px-4 py-3 text-sm text-stone-600">No initiation records yet.</p>
            )}
            {timelineResource.loading && !(timelineResource.data ?? []).length && (
              <p className="rounded-2xl bg-cream/70 px-4 py-3 text-sm text-stone-600">Loading initiation history...</p>
            )}
            {timelineResource.error && (
              <p className="rounded-2xl bg-magenta/10 px-4 py-3 text-sm text-magenta">{timelineResource.error}</p>
            )}
            {(timelineResource.data ?? []).map((item) => (
              <div key={item.id} className="rounded-2xl bg-cream/70 px-4 py-4">
                <p className="text-xs uppercase tracking-[0.2em] text-gold">Level {item.level}</p>
                <p className="mt-1 font-semibold text-ink">{formatLongDate(item.date)}</p>
                <p className="text-sm text-stone-600">{item.location || 'Location not recorded'}</p>
              </div>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => navigate('blog')}
              className="rounded-full bg-magenta px-4 py-2 text-sm font-semibold text-white"
            >
              Community
            </button>
            <button
              type="button"
              onClick={() => navigate('techniques')}
              className="rounded-full bg-cream px-4 py-2 text-sm font-semibold text-stone-700"
            >
              Techniques
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

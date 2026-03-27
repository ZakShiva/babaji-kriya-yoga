import { memo, useEffect, useMemo, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { Bot, BookHeart, CalendarDays, Flower2, GraduationCap, HandHeart, Sparkles } from 'lucide-react';
import { useAppShell } from '../context/AppShellContext';
import { useCachedResource } from '../hooks/useCachedResource';
import { supabase } from '../lib/supabase';
import { classNames, formatLongDate, todayIso } from '../lib/utils';
import { Profile, SadhanaLog, ScreenKey, SessionType } from '../types';

const sessionLabels: Array<{ key: SessionType; title: string; subtitle: string }> = [
  { key: 'morning', title: 'Morning Sadhana', subtitle: 'Open the day with alignment.' },
  { key: 'evening', title: 'Evening Sadhana', subtitle: 'Close the day in recollection.' },
];

const practices = [
  { key: 'pranayama_done', label: 'Pranayama' },
  { key: 'dhyana_done', label: 'Dhyana' },
  { key: 'hatha_done', label: 'Hatha' },
  { key: 'japa_done', label: 'Japa' },
] as const;

const cards = [
  { key: 'mala' as const, title: 'Mala Counter', icon: Flower2, body: '108-bead japa flow with haptics.' },
  { key: 'blog' as const, title: 'Blog Community', icon: HandHeart, body: 'Read, post, and reflect with the sangha.' },
  { key: 'techniques' as const, title: 'Kriya Techniques', icon: Sparkles, body: 'Progressive access to the 144 practices.' },
  { key: 'teacher' as const, title: 'Teacher Resources', icon: GraduationCap, body: 'Manuals and class planning for teachers.' },
  { key: 'acharya' as const, title: 'Acharya Panel', icon: BookHeart, body: 'Register initiations and publish events.' },
  { key: 'calendar' as const, title: 'Sacred Calendar', icon: CalendarDays, body: 'Vedic dates and community gatherings.' },
  { key: 'profile' as const, title: 'Profile', icon: Bot, body: 'Review your lineage path and preferences.' },
];

interface HomeScreenProps {
  profile: Profile;
  navigate: (screen: ScreenKey) => void;
}

type FormState = Record<SessionType, Omit<SadhanaLog, 'user_id' | 'date' | 'session_type'>>;

interface SadhanaDaySummary {
  date: string;
  morning?: SadhanaLog;
  evening?: SadhanaLog;
}

const defaultState: FormState = {
  morning: {
    pranayama_done: false,
    dhyana_done: false,
    hatha_done: false,
    japa_done: false,
  },
  evening: {
    pranayama_done: false,
    dhyana_done: false,
    hatha_done: false,
    japa_done: false,
  },
};

const HistoryCard = memo(function HistoryCard({ item }: { item: SadhanaDaySummary }) {
  const sessionCount = [item.morning, item.evening].filter(Boolean).length;
  const practiceCount = [item.morning, item.evening].reduce((total, session) => {
    if (!session) return total;
    return total + Number(session.pranayama_done) + Number(session.dhyana_done) + Number(session.hatha_done) + Number(session.japa_done);
  }, 0);

  return (
    <article className="rounded-[1.75rem] border border-sand bg-white/80 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.24em] text-gold">{formatLongDate(item.date)}</p>
          <h3 className="mt-1 font-semibold text-ink">
            {sessionCount === 2 ? 'Two sessions recorded' : sessionCount === 1 ? 'One session recorded' : 'No sessions'}
          </h3>
        </div>
        <div className="rounded-full bg-cream px-3 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-stone-600">
          {practiceCount}/8 practices
        </div>
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {(['morning', 'evening'] as const).map((sessionKey) => {
          const session = item[sessionKey];
          return (
            <div key={sessionKey} className="rounded-2xl bg-cream/70 px-4 py-4">
              <p className="text-xs uppercase tracking-[0.22em] text-stone-500">{sessionKey}</p>
              <p className="mt-2 text-sm text-stone-700">
                {session
                  ? practices
                      .filter((practice) => session[practice.key])
                      .map((practice) => practice.label)
                      .join(', ') || 'Saved with no practices marked.'
                  : 'Not logged.'}
              </p>
            </div>
          );
        })}
      </div>
    </article>
  );
});

export function HomeScreen({ profile, navigate }: HomeScreenProps) {
  const { scrollElementRef, registerRefresh, preloadScreen } = useAppShell();
  const [state, setState] = useState<FormState>(defaultState);
  const [saving, setSaving] = useState<SessionType | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const todayResource = useCachedResource<SadhanaLog[]>({
    cacheKey: `sadhana:today:${profile.id}`,
    loader: async () => {
      const { data, error } = await supabase
        .from('sadhana_log')
        .select('*')
        .eq('user_id', profile.id)
        .eq('date', todayIso());
      if (error) throw error;
      return (data ?? []) as SadhanaLog[];
    },
  });

  const historyResource = useCachedResource<SadhanaLog[]>({
    cacheKey: `sadhana:history:${profile.id}`,
    loader: async () => {
      const { data, error } = await supabase
        .from('sadhana_log')
        .select('*')
        .eq('user_id', profile.id)
        .order('date', { ascending: false })
        .limit(730);
      if (error) throw error;
      return (data ?? []) as SadhanaLog[];
    },
  });

  useEffect(() => {
    if (!todayResource.data) return;

    const nextState: FormState = {
      morning: { ...defaultState.morning },
      evening: { ...defaultState.evening },
    };

    for (const row of todayResource.data) {
      nextState[row.session_type] = {
        pranayama_done: row.pranayama_done,
        dhyana_done: row.dhyana_done,
        hatha_done: row.hatha_done,
        japa_done: row.japa_done,
      };
    }

    setState(nextState);
  }, [todayResource.data]);

  useEffect(() => registerRefresh('home', async () => {
    await Promise.all([todayResource.refresh(), historyResource.refresh()]);
  }), [historyResource, registerRefresh, todayResource]);

  useEffect(() => {
    void preloadScreen('calendar');
    void preloadScreen('blog');
  }, [preloadScreen]);

  const historyDays = useMemo(() => {
    const grouped = new Map<string, SadhanaDaySummary>();

    for (const row of historyResource.data ?? []) {
      const current = grouped.get(row.date) ?? { date: row.date };
      current[row.session_type] = row;
      grouped.set(row.date, current);
    }

    return Array.from(grouped.values()).sort((a, b) => b.date.localeCompare(a.date));
  }, [historyResource.data]);

  const historyVirtualizer = useVirtualizer({
    count: historyDays.length,
    getScrollElement: () => scrollElementRef.current,
    estimateSize: () => 178,
    overscan: 8,
  });

  const togglePractice = (sessionType: SessionType, key: (typeof practices)[number]['key']) => {
    setState((current) => ({
      ...current,
      [sessionType]: {
        ...current[sessionType],
        [key]: !current[sessionType][key],
      },
    }));
  };

  const saveSession = async (sessionType: SessionType) => {
    setSaving(sessionType);
    setMessage(null);

    const payload: SadhanaLog = {
      user_id: profile.id,
      date: todayIso(),
      session_type: sessionType,
      ...state[sessionType],
    };

    const { error } = await supabase.from('sadhana_log').upsert(payload, {
      onConflict: 'user_id,date,session_type',
    });

    if (!error) {
      const nextToday = [...(todayResource.data ?? []).filter((row) => row.session_type !== sessionType), payload];
      todayResource.setData(nextToday);

      const nextHistory = [payload, ...(historyResource.data ?? []).filter((row) => !(row.date === payload.date && row.session_type === payload.session_type))];
      historyResource.setData(nextHistory);
    }

    setSaving(null);
    setMessage(error ? error.message : `${sessionType} sadhana saved.`);
  };

  return (
    <div className="space-y-6">
      <section className="rounded-[2rem] border border-gold/20 bg-white/75 p-6 shadow-glow backdrop-blur">
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-gold">Daily Practice</p>
            <h1 className="font-display text-5xl text-ink">
              Welcome back, {profile.display_name || 'Practitioner'}.
            </h1>
            <p className="mt-3 max-w-2xl text-sm text-stone-600">
              Keep the discipline visible. Track the two anchor sessions and move into the rest of the practice space from here.
            </p>
          </div>
          <div className="rounded-3xl bg-magenta px-4 py-3 text-sm font-semibold text-white">
            Initiation level {profile.initiation_level ?? 0}
          </div>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        {sessionLabels.map((session) => (
          <div key={session.key} className="rounded-[2rem] border border-sand bg-white/80 p-6">
            <div className="mb-5">
              <h2 className="font-display text-3xl text-ink">{session.title}</h2>
              <p className="text-sm text-stone-600">{session.subtitle}</p>
            </div>
            <div className="space-y-3">
              {practices.map((practice) => {
                const active = state[session.key][practice.key];
                return (
                  <button
                    key={practice.key}
                    type="button"
                    onClick={() => togglePractice(session.key, practice.key)}
                    className={classNames(
                      'flex w-full items-center justify-between rounded-2xl border px-4 py-4 text-left transition',
                      active
                        ? 'border-gold bg-gold/10 text-ink'
                        : 'border-sand bg-cream/60 text-stone-500',
                    )}
                  >
                    <span>{practice.label}</span>
                    <span
                      className={classNames(
                        'rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em]',
                        active ? 'bg-magenta text-white' : 'bg-white text-stone-500',
                      )}
                    >
                      {active ? 'Done' : 'Pending'}
                    </span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => void saveSession(session.key)}
              disabled={saving === session.key}
              className="mt-5 w-full rounded-2xl bg-gold px-4 py-3 font-semibold text-white transition hover:bg-gold/90 disabled:opacity-70"
            >
              {saving === session.key ? 'Saving...' : 'Save Session'}
            </button>
          </div>
        ))}
      </section>

      {message && <p className="rounded-2xl bg-white/70 px-4 py-3 text-sm text-stone-700">{message}</p>}

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-3xl text-ink">Practice Space</h2>
          <p className="text-sm text-stone-600">Quick access to the remaining screens.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {cards
            .filter((card) => {
              if (card.key === 'acharya' && !profile.is_acharya) return false;
              if (card.key === 'teacher' && !profile.is_teacher) return false;
              return true;
            })
            .map((card) => (
              <button
                key={card.key}
                type="button"
                onClick={() => navigate(card.key)}
                className="group rounded-[2rem] border border-transparent bg-ink p-6 text-left text-white transition hover:-translate-y-1 hover:border-gold"
              >
                <card.icon className="mb-4 text-gold" size={28} />
                <h3 className="font-display text-3xl">{card.title}</h3>
                <p className="mt-2 text-sm text-stone-300">{card.body}</p>
              </button>
            ))}
        </div>
      </section>

      <section className="rounded-[2rem] border border-sand bg-white/80 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-gold">History</p>
            <h2 className="font-display text-3xl text-ink">Sadhana Log</h2>
          </div>
          <div className="rounded-full bg-cream px-3 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-stone-600">
            {historyDays.length} days cached
          </div>
        </div>

        {historyResource.loading && !historyDays.length && (
          <p className="mt-4 rounded-2xl bg-cream/70 px-4 py-3 text-sm text-stone-600">Loading practice history...</p>
        )}
        {historyResource.error && (
          <p className="mt-4 rounded-2xl bg-magenta/10 px-4 py-3 text-sm text-magenta">{historyResource.error}</p>
        )}

        {historyDays.length > 0 && (
          <div className="mt-4" style={{ height: `${historyVirtualizer.getTotalSize()}px`, position: 'relative' }}>
            {historyVirtualizer.getVirtualItems().map((virtualRow) => (
              <div
                key={virtualRow.key}
                className="left-0 top-0 w-full"
                style={{
                  position: 'absolute',
                  transform: `translateY(${virtualRow.start}px)`,
                }}
              >
                <HistoryCard item={historyDays[virtualRow.index]} />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

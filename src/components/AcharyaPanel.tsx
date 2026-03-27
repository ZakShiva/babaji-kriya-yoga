import { FormEvent, useEffect, useState } from 'react';
import { ArrowLeft, Send } from 'lucide-react';
import { useAppShell } from '../context/AppShellContext';
import { useCachedResource } from '../hooks/useCachedResource';
import { supabase } from '../lib/supabase';
import { CommunityEventInput, Profile } from '../types';

interface AcharyaPanelProps {
  profile: Profile;
  onBack: () => void;
}

interface StudentOption {
  id: string;
  display_name: string | null;
}

export function AcharyaPanel({ profile, onBack }: AcharyaPanelProps) {
  const { registerRefresh } = useAppShell();
  const [studentId, setStudentId] = useState('');
  const [level, setLevel] = useState(1);
  const [date, setDate] = useState('');
  const [location, setLocation] = useState('');
  const [eventForm, setEventForm] = useState<CommunityEventInput>({
    title: '',
    description: '',
    event_date: '',
    location: '',
  });
  const [status, setStatus] = useState<string | null>(null);

  const studentsResource = useCachedResource<StudentOption[]>({
    cacheKey: 'acharya:students',
    loader: async () => {
      const { data } = await supabase.from('profiles').select('id, display_name').order('display_name');
      return (data ?? []) as StudentOption[];
    },
  });

  useEffect(() => registerRefresh('acharya', async () => {
    await studentsResource.refresh();
  }), [registerRefresh, studentsResource]);

  const handleInitiation = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus(null);
    const { error } = await supabase.from('initiations').insert({
      student_id: studentId,
      acharya_id: profile.id,
      level,
      date,
      location,
    });
    setStatus(error ? error.message : 'Initiation registered.');
  };

  const handleEvent = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus(null);
    const { error } = await supabase.from('community_events').insert({
      organizer_id: profile.id,
      ...eventForm,
    });
    if (!error) {
      setEventForm({ title: '', description: '', event_date: '', location: '' });
    }
    setStatus(error ? error.message : 'Community event published.');
  };

  return (
    <div className="space-y-5">
      <button type="button" onClick={onBack} className="flex items-center gap-2 text-sm text-stone-600">
        <ArrowLeft size={18} />
        Back
      </button>
      <section className="rounded-[2rem] border border-gold/20 bg-white/75 p-6 shadow-glow backdrop-blur">
        <p className="text-sm uppercase tracking-[0.3em] text-gold">Acharya Panel</p>
        <h1 className="font-display text-5xl text-ink">Lineage administration</h1>
        <p className="mt-3 max-w-3xl text-sm text-stone-600">
          Register initiations and announce official sangha events.
        </p>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <form onSubmit={handleInitiation} className="rounded-[2rem] border border-sand bg-white/80 p-5">
          <h2 className="font-display text-3xl text-ink">Register Initiation</h2>
          <div className="mt-4 space-y-4">
            <label className="block">
              <span className="mb-1 block text-sm text-stone-700">Student</span>
              <select
                value={studentId}
                onChange={(event) => setStudentId(event.target.value)}
                className="w-full rounded-2xl border border-sand bg-cream/70 px-4 py-3 outline-none focus:border-gold"
                required
              >
                <option value="">Select student</option>
                {(studentsResource.data ?? []).map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.display_name || student.id}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-sm text-stone-700">Level</span>
              <select
                value={level}
                onChange={(event) => setLevel(Number(event.target.value))}
                className="w-full rounded-2xl border border-sand bg-cream/70 px-4 py-3 outline-none focus:border-gold"
              >
                {[1, 2, 3].map((value) => (
                  <option key={value} value={value}>
                    Level {value}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-sm text-stone-700">Date</span>
              <input
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                className="w-full rounded-2xl border border-sand bg-cream/70 px-4 py-3 outline-none focus:border-gold"
                required
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm text-stone-700">Location</span>
              <input
                value={location}
                onChange={(event) => setLocation(event.target.value)}
                className="w-full rounded-2xl border border-sand bg-cream/70 px-4 py-3 outline-none focus:border-gold"
                placeholder="Ashram, city, or retreat"
              />
            </label>
            <button className="flex items-center gap-2 rounded-2xl bg-gold px-4 py-3 font-semibold text-white">
              <Send size={18} />
              Save initiation
            </button>
          </div>
        </form>

        <form onSubmit={handleEvent} className="rounded-[2rem] border border-sand bg-white/80 p-5">
          <h2 className="font-display text-3xl text-ink">Publish Community Event</h2>
          <div className="mt-4 space-y-4">
            <label className="block">
              <span className="mb-1 block text-sm text-stone-700">Title</span>
              <input
                value={eventForm.title}
                onChange={(event) => setEventForm((current) => ({ ...current, title: event.target.value }))}
                className="w-full rounded-2xl border border-sand bg-cream/70 px-4 py-3 outline-none focus:border-gold"
                required
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm text-stone-700">Description</span>
              <textarea
                value={eventForm.description}
                onChange={(event) => setEventForm((current) => ({ ...current, description: event.target.value }))}
                className="min-h-28 w-full rounded-2xl border border-sand bg-cream/70 px-4 py-3 outline-none focus:border-gold"
                required
              />
            </label>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-sm text-stone-700">Event date</span>
                <input
                  type="date"
                  value={eventForm.event_date}
                  onChange={(event) => setEventForm((current) => ({ ...current, event_date: event.target.value }))}
                  className="w-full rounded-2xl border border-sand bg-cream/70 px-4 py-3 outline-none focus:border-gold"
                  required
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm text-stone-700">Location</span>
                <input
                  value={eventForm.location}
                  onChange={(event) => setEventForm((current) => ({ ...current, location: event.target.value }))}
                  className="w-full rounded-2xl border border-sand bg-cream/70 px-4 py-3 outline-none focus:border-gold"
                  required
                />
              </label>
            </div>
            <button className="flex items-center gap-2 rounded-2xl bg-magenta px-4 py-3 font-semibold text-white">
              <Send size={18} />
              Publish event
            </button>
          </div>
        </form>
      </div>
      {status && <p className="rounded-2xl bg-white/70 px-4 py-3 text-sm text-stone-700">{status}</p>}
    </div>
  );
}

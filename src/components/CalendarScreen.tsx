import { useEffect, useState } from 'react';
import { CalendarEntry } from '../types';
import { formatLongDate } from '../lib/utils';
import { supabase } from '../lib/supabase';

export function CalendarScreen() {
  const [events, setEvents] = useState<CalendarEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const [{ data: liturgical, error: liturgicalError }, { data: community, error: communityError }] =
        await Promise.all([
          supabase.from('liturgical_calendar').select('*').order('date', { ascending: true }),
          supabase.from('community_events').select('*').order('event_date', { ascending: true }),
        ]);

      if (liturgicalError || communityError) {
        setLoading(false);
        return;
      }

      const merged: CalendarEntry[] = [
        ...((liturgical ?? []).map((item) => ({
          id: `liturgical-${item.name}-${item.date}`,
          title: item.name,
          description: item.description,
          date: item.date,
          type: item.type,
          source: 'liturgical' as const,
        })) as CalendarEntry[]),
        ...((community ?? []).map((item) => ({
          id: `community-${item.id}`,
          title: item.title,
          description: item.description,
          date: item.event_date,
          type: 'Community',
          location: item.location,
          source: 'community' as const,
        })) as CalendarEntry[]),
      ].sort((a, b) => a.date.localeCompare(b.date));

      setEvents(merged);
      setLoading(false);
    };

    void load();
  }, []);

  return (
    <div className="space-y-5">
      <section className="rounded-[2rem] border border-gold/20 bg-white/75 p-6 shadow-glow backdrop-blur">
        <p className="text-sm uppercase tracking-[0.3em] text-gold">Calendar</p>
        <h1 className="font-display text-5xl text-ink">Sacred Dates & Sangha Events</h1>
        <p className="mt-3 max-w-3xl text-sm text-stone-600">
          Liturgical observances and community gatherings are merged into one timeline.
        </p>
      </section>
      <div className="grid gap-4">
        {loading && <p className="rounded-2xl bg-white/70 px-4 py-3 text-sm">Loading events...</p>}
        {!loading && events.length === 0 && (
          <p className="rounded-2xl bg-white/70 px-4 py-3 text-sm">No events found.</p>
        )}
        {events.map((event) => (
          <article key={event.id} className="rounded-[2rem] border border-sand bg-white/80 p-5">
            <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
              <div>
                <div className="mb-2 flex flex-wrap gap-2">
                  <span className="rounded-full bg-gold/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-gold">
                    {event.source}
                  </span>
                  <span className="rounded-full bg-magenta/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-magenta">
                    {event.type}
                  </span>
                </div>
                <h2 className="font-display text-3xl text-ink">{event.title}</h2>
                <p className="mt-2 text-sm text-stone-600">{event.description || 'No description provided.'}</p>
              </div>
              <div className="rounded-2xl bg-cream px-4 py-3 text-sm text-stone-700">
                <div>{formatLongDate(event.date)}</div>
                {event.location && <div className="mt-1">{event.location}</div>}
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

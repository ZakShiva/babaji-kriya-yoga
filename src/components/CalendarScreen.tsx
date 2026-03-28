import { useEffect, useMemo, useState } from 'react';
import { Calendar, dateFnsLocalizer, Views } from 'react-big-calendar';
import { enUS } from 'date-fns/locale';
import { addHours, format, getDay, parse, startOfWeek } from 'date-fns';
import { useAppShell } from '../context/AppShellContext';
import { useCachedResource } from '../hooks/useCachedResource';
import { supabase } from '../lib/supabase';
import { classNames, formatLongDate } from '../lib/utils';
import { CalendarEntry } from '../types';
import 'react-big-calendar/lib/css/react-big-calendar.css';

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek: () => startOfWeek(new Date(), { weekStartsOn: 1 }),
  getDay,
  locales: { en: enUS },
});

type CalendarViewMode = 'list' | 'calendar';

interface CalendarEvent extends CalendarEntry {
  start: Date;
  end: Date;
  allDay: boolean;
}

export function CalendarScreen() {
  const { registerRefresh } = useAppShell();
  const [viewMode, setViewMode] = useState<CalendarViewMode>('list');
  const [selectedEvent, setSelectedEvent] = useState<CalendarEntry | null>(null);
  const eventsResource = useCachedResource<CalendarEntry[]>({
    cacheKey: 'calendar:events',
    loader: async () => {
      const [{ data: liturgical, error: liturgicalError }, { data: community, error: communityError }] =
        await Promise.all([
          supabase.from('liturgical_calendar').select('*').order('date', { ascending: true }),
          supabase.from('community_events').select('*').order('event_date', { ascending: true }),
        ]);

      if (liturgicalError || communityError) {
        throw liturgicalError ?? communityError;
      }

      return [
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
    },
  });

  const calendarEvents = useMemo(
    () =>
      (eventsResource.data ?? []).map((event) => ({
        ...event,
        start: new Date(event.date),
        end: addHours(new Date(event.date), 1),
        allDay: true,
      })) as CalendarEvent[],
    [eventsResource.data],
  );

  useEffect(() => registerRefresh('calendar', async () => {
    await eventsResource.refresh();
  }), [eventsResource, registerRefresh]);

  return (
    <div className="space-y-5">
      <section className="rounded-[2rem] border border-gold/20 bg-white/75 p-6 shadow-glow backdrop-blur">
        <p className="text-sm uppercase tracking-[0.3em] text-gold">Calendar</p>
        <h1 className="font-display text-5xl text-ink">Sacred Dates & Sangha Events</h1>
        <p className="mt-3 max-w-3xl text-sm text-stone-600">
          Liturgical observances and community gatherings are merged into one timeline.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-[0.26em] text-stone-500">Calendar View</p>
          <div className="inline-flex rounded-full bg-cream p-1">
            {([
              ['list', 'List'],
              ['calendar', 'Calendar'],
            ] as const).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                className={classNames(
                  'rounded-full px-4 py-2 text-sm font-semibold transition',
                  viewMode === mode ? 'bg-magenta text-white' : 'text-stone-600',
                )}
              >
                {mode === 'calendar' ? `\uD83D\uDCC5 ${label}` : label}
              </button>
            ))}
          </div>
        </div>
      </section>
      <div className="grid gap-4">
        {eventsResource.loading && !(eventsResource.data ?? []).length && (
          <p className="rounded-2xl bg-white/70 px-4 py-3 text-sm">Loading events...</p>
        )}
        {eventsResource.error && (
          <p className="rounded-2xl bg-magenta/10 px-4 py-3 text-sm text-magenta">{eventsResource.error}</p>
        )}
        {!eventsResource.loading && (eventsResource.data ?? []).length === 0 && (
          <p className="rounded-2xl bg-white/70 px-4 py-3 text-sm">No events found.</p>
        )}
        {viewMode === 'list' ? (
          (eventsResource.data ?? []).map((event) => (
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
          ))
        ) : (
          <>
            <section className="overflow-hidden rounded-[2rem] border border-sand bg-white/85 p-3">
              <div className="calendar-shell min-h-[720px]">
                <Calendar
                  localizer={localizer}
                  events={calendarEvents}
                  views={[Views.MONTH]}
                  defaultView={Views.MONTH}
                  popup
                  startAccessor="start"
                  endAccessor="end"
                  onSelectEvent={(event: CalendarEvent) => setSelectedEvent(event)}
                  eventPropGetter={(event: CalendarEvent) => ({
                    className:
                      event.source === 'community'
                        ? 'rbc-event-community'
                        : 'rbc-event-liturgical',
                  })}
                />
              </div>
            </section>
            {selectedEvent && (
              <article className="rounded-[2rem] border border-gold/20 bg-white/85 p-5 shadow-glow">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="mb-2 flex flex-wrap gap-2">
                      <span className="rounded-full bg-gold/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-gold">
                        {selectedEvent.source}
                      </span>
                      <span className="rounded-full bg-magenta/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-magenta">
                        {selectedEvent.type}
                      </span>
                    </div>
                    <h2 className="font-display text-3xl text-ink">{selectedEvent.title}</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedEvent(null)}
                    className="rounded-full bg-cream px-3 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-stone-600"
                  >
                    Close
                  </button>
                </div>
                <p className="mt-3 text-sm text-stone-600">
                  {selectedEvent.description || 'No description provided.'}
                </p>
                <div className="mt-4 flex flex-wrap gap-3 text-sm text-stone-700">
                  <div className="rounded-2xl bg-cream px-4 py-3">{formatLongDate(selectedEvent.date)}</div>
                  {selectedEvent.location && (
                    <div className="rounded-2xl bg-cream px-4 py-3">{selectedEvent.location}</div>
                  )}
                </div>
              </article>
            )}
          </>
        )}
      </div>
    </div>
  );
}

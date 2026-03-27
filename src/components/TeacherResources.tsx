import { ArrowLeft, CalendarPlus } from 'lucide-react';
import { useState } from 'react';

interface TeacherResourcesProps {
  onBack: () => void;
}

const manuals = [
  { title: 'Foundations Manual', description: 'Introductory class structure and teaching notes.' },
  { title: 'Retreat Flow Guide', description: 'Suggested timing blocks for weekend retreats.' },
  { title: 'Pranayama Safety Sheet', description: 'Classroom reminders and student observation points.' },
];

export function TeacherResources({ onBack }: TeacherResourcesProps) {
  const [planner, setPlanner] = useState({
    className: '',
    objective: '',
    notes: '',
  });

  return (
    <div className="space-y-5">
      <button type="button" onClick={onBack} className="flex items-center gap-2 text-sm text-stone-600">
        <ArrowLeft size={18} />
        Back
      </button>
      <section className="rounded-[2rem] border border-gold/20 bg-white/75 p-6 shadow-glow backdrop-blur">
        <p className="text-sm uppercase tracking-[0.3em] text-gold">Teacher Resources</p>
        <h1 className="font-display text-5xl text-ink">Manuals & class planner</h1>
        <p className="mt-3 max-w-3xl text-sm text-stone-600">
          Teaching support for instructors. Manuals are static placeholders until connected to storage.
        </p>
      </section>

      <div className="grid gap-5 lg:grid-cols-[1fr_1.1fr]">
        <section className="rounded-[2rem] border border-sand bg-white/80 p-5">
          <h2 className="font-display text-3xl text-ink">Manuals</h2>
          <div className="mt-4 space-y-3">
            {manuals.map((manual) => (
              <div key={manual.title} className="rounded-2xl bg-cream/70 px-4 py-4">
                <h3 className="font-semibold text-ink">{manual.title}</h3>
                <p className="mt-1 text-sm text-stone-600">{manual.description}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-[2rem] border border-sand bg-white/80 p-5">
          <div className="flex items-center gap-2">
            <CalendarPlus className="text-magenta" size={22} />
            <h2 className="font-display text-3xl text-ink">Class Planner</h2>
          </div>
          <div className="mt-4 space-y-4">
            <input
              value={planner.className}
              onChange={(event) => setPlanner((current) => ({ ...current, className: event.target.value }))}
              className="w-full rounded-2xl border border-sand bg-cream/70 px-4 py-3 outline-none focus:border-gold"
              placeholder="Class name"
            />
            <input
              value={planner.objective}
              onChange={(event) => setPlanner((current) => ({ ...current, objective: event.target.value }))}
              className="w-full rounded-2xl border border-sand bg-cream/70 px-4 py-3 outline-none focus:border-gold"
              placeholder="Objective"
            />
            <textarea
              value={planner.notes}
              onChange={(event) => setPlanner((current) => ({ ...current, notes: event.target.value }))}
              className="min-h-48 w-full rounded-2xl border border-sand bg-cream/70 px-4 py-3 outline-none focus:border-gold"
              placeholder="Sequence, cues, reminders, and closing notes"
            />
          </div>
        </section>
      </div>
    </div>
  );
}

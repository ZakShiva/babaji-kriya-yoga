import { useState } from 'react';
import { ChevronDown, Lock } from 'lucide-react';
import { Profile } from '../types';
import { getLevelLabel } from '../lib/utils';

interface LibraryScreenProps {
  profile: Profile;
}

const sections = [
  {
    id: 'hatha',
    title: 'Hatha Yoga Foundations',
    requiredLevel: 0,
    items: ['Foundational asanas', 'Purification sequence', 'Breath discipline notes'],
  },
  {
    id: 'kriya-1',
    title: 'Kriya Level 1',
    requiredLevel: 1,
    items: ['Preparation manual', 'Daily rhythm notes', 'Foundational inner observation'],
  },
  {
    id: 'kriya-2',
    title: 'Kriya Level 2',
    requiredLevel: 2,
    items: ['Intermediate sequencing', 'Teacher annotations', 'Retreat refinement points'],
  },
  {
    id: 'kriya-3',
    title: 'Kriya Level 3',
    requiredLevel: 3,
    items: ['Advanced integration manual', 'Lineage reflections', 'Silent immersion prompts'],
  },
];

export function LibraryScreen({ profile }: LibraryScreenProps) {
  const [openId, setOpenId] = useState('hatha');

  return (
    <div className="space-y-5">
      <section className="rounded-[2rem] border border-gold/20 bg-white/75 p-6 shadow-glow backdrop-blur">
        <p className="text-sm uppercase tracking-[0.3em] text-gold">Library</p>
        <h1 className="font-display text-5xl text-ink">Study by initiation level</h1>
        <p className="mt-3 max-w-3xl text-sm text-stone-600">
          Public Hatha resources are open to everyone. Kriya content unlocks progressively based on your lineage access.
        </p>
      </section>
      {sections.map((section) => {
        const unlocked = (profile.initiation_level ?? 0) >= section.requiredLevel;
        const isOpen = openId === section.id;
        return (
          <section key={section.id} className="overflow-hidden rounded-[2rem] border border-sand bg-white/80">
            <button
              type="button"
              onClick={() => setOpenId(isOpen ? '' : section.id)}
              className="flex w-full items-center justify-between px-6 py-5 text-left"
            >
              <div>
                <div className="mb-2 flex items-center gap-2">
                  <span className="rounded-full bg-cream px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-stone-600">
                    {getLevelLabel(section.requiredLevel)}
                  </span>
                  {!unlocked && <Lock size={16} className="text-magenta" />}
                </div>
                <h2 className="font-display text-3xl text-ink">{section.title}</h2>
              </div>
              <ChevronDown className={`transition ${isOpen ? 'rotate-180' : ''}`} />
            </button>
            {isOpen && (
              <div className="border-t border-sand px-6 py-5">
                {unlocked ? (
                  <ul className="grid gap-3 md:grid-cols-2">
                    {section.items.map((item) => (
                      <li key={item} className="rounded-2xl bg-cream/70 px-4 py-4 text-sm text-stone-700">
                        {item}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="rounded-2xl bg-magenta/8 px-4 py-4 text-sm text-magenta">
                    This section is locked until you reach {getLevelLabel(section.requiredLevel)}.
                  </div>
                )}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}

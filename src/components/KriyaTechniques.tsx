import { useEffect, useState } from 'react';
import { ArrowLeft, ChevronDown, Lock } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { KriyaTechnique, Profile } from '../types';

interface KriyaTechniquesProps {
  profile: Profile;
  onBack: () => void;
}

export function KriyaTechniques({ profile, onBack }: KriyaTechniquesProps) {
  const [items, setItems] = useState<KriyaTechnique[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase.from('kriya_techniques').select('*').order('id', { ascending: true });
      setItems((data ?? []) as KriyaTechnique[]);
      setLoading(false);
    };
    void load();
  }, []);

  return (
    <div className="space-y-5">
      <button type="button" onClick={onBack} className="flex items-center gap-2 text-sm text-stone-600">
        <ArrowLeft size={18} />
        Back
      </button>
      <section className="rounded-[2rem] border border-gold/20 bg-white/75 p-6 shadow-glow backdrop-blur">
        <p className="text-sm uppercase tracking-[0.3em] text-gold">Techniques</p>
        <h1 className="font-display text-5xl text-ink">The 144 Kriya practices</h1>
        <p className="mt-3 max-w-3xl text-sm text-stone-600">
          Each card respects the minimum initiation level from the database.
        </p>
      </section>
      {loading && <p className="rounded-2xl bg-white/70 px-4 py-3 text-sm">Loading techniques...</p>}
      <div className="grid gap-3">
        {items.map((technique) => {
          const unlocked = (profile.initiation_level ?? 0) >= technique.min_level;
          const isOpen = openId === technique.id;
          return (
            <article key={technique.id} className="overflow-hidden rounded-[2rem] border border-sand bg-white/80">
              <button
                type="button"
                onClick={() => setOpenId(isOpen ? null : technique.id)}
                className="flex w-full items-center justify-between px-5 py-4 text-left"
              >
                <div className="flex items-start gap-3">
                  {!unlocked && <Lock size={18} className="mt-1 text-magenta" />}
                  <div>
                    <p className="text-xs uppercase tracking-[0.2em] text-stone-500">Min level {technique.min_level}</p>
                    <h2 className="font-display text-3xl text-ink">{technique.name_translated}</h2>
                  </div>
                </div>
                <ChevronDown className={`transition ${isOpen ? 'rotate-180' : ''}`} />
              </button>
              {isOpen && (
                <div className="border-t border-sand px-5 py-4 text-sm text-stone-700">
                  {unlocked ? technique.description || 'No description available.' : 'Locked until initiation access is granted.'}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}

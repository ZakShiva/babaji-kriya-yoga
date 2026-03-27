import { memo, useEffect, useMemo, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { ArrowLeft, ChevronDown, Lock, Search } from 'lucide-react';
import { useAppShell } from '../context/AppShellContext';
import { useCachedResource } from '../hooks/useCachedResource';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { supabase } from '../lib/supabase';
import { KriyaTechnique, Profile } from '../types';

interface KriyaTechniquesProps {
  profile: Profile;
  onBack: () => void;
}

const TechniqueCard = memo(function TechniqueCard({
  technique,
  unlocked,
  isOpen,
  onToggle,
}: {
  technique: KriyaTechnique;
  unlocked: boolean;
  isOpen: boolean;
  onToggle: (id: string) => void;
}) {
  return (
    <article className="overflow-hidden rounded-[2rem] border border-sand bg-white/80">
      <button
        type="button"
        onClick={() => onToggle(technique.id)}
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
});

export function KriyaTechniques({ profile, onBack }: KriyaTechniquesProps) {
  const { scrollElementRef, registerRefresh } = useAppShell();
  const [openId, setOpenId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 300);

  const techniquesResource = useCachedResource<KriyaTechnique[]>({
    cacheKey: 'kriya:techniques',
    loader: async () => {
      const { data, error } = await supabase.from('kriya_techniques').select('*').order('id', { ascending: true });
      if (error) throw error;
      return (data ?? []) as KriyaTechnique[];
    },
  });

  useEffect(() => registerRefresh('techniques', async () => {
    await techniquesResource.refresh();
  }), [registerRefresh, techniquesResource]);

  const filteredItems = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();
    if (!query) return techniquesResource.data ?? [];
    return (techniquesResource.data ?? []).filter(
      (technique) =>
        technique.name_translated.toLowerCase().includes(query) ||
        technique.description?.toLowerCase().includes(query),
    );
  }, [debouncedSearch, techniquesResource.data]);

  const rowVirtualizer = useVirtualizer({
    count: filteredItems.length,
    getScrollElement: () => scrollElementRef.current,
    estimateSize: () => (openId ? 164 : 116),
    overscan: 8,
  });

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

      <div className="flex items-center gap-3 rounded-[1.75rem] border border-sand bg-white/80 px-4 py-3">
        <Search size={18} className="text-stone-500" />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="w-full bg-transparent outline-none"
          placeholder="Search techniques"
        />
      </div>

      {techniquesResource.loading && !(techniquesResource.data ?? []).length && (
        <p className="rounded-2xl bg-white/70 px-4 py-3 text-sm">Loading techniques...</p>
      )}
      {techniquesResource.error && (
        <p className="rounded-2xl bg-magenta/10 px-4 py-3 text-sm text-magenta">{techniquesResource.error}</p>
      )}

      {filteredItems.length > 0 && (
        <div style={{ height: `${rowVirtualizer.getTotalSize()}px`, position: 'relative' }}>
          {rowVirtualizer.getVirtualItems().map((virtualRow) => {
            const technique = filteredItems[virtualRow.index];
            return (
              <div
                key={virtualRow.key}
                className="left-0 top-0 w-full"
                style={{
                  position: 'absolute',
                  transform: `translateY(${virtualRow.start}px)`,
                }}
              >
                <TechniqueCard
                  technique={technique}
                  unlocked={(profile.initiation_level ?? 0) >= technique.min_level}
                  isOpen={openId === technique.id}
                  onToggle={(id) => {
                    setOpenId((current) => (current === id ? null : id));
                    requestAnimationFrame(() => rowVirtualizer.measure());
                  }}
                />
              </div>
            );
          })}
        </div>
      )}
      {!techniquesResource.loading && filteredItems.length === 0 && (
        <p className="rounded-2xl bg-white/70 px-4 py-3 text-sm">
          {debouncedSearch ? 'No techniques match your search.' : 'No techniques found.'}
        </p>
      )}
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, RotateCcw } from 'lucide-react';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { supabase } from '../lib/supabase';
import { Profile } from '../types';
import { classNames, todayIso } from '../lib/utils';

interface MalaCounterProps {
  profile: Profile;
  onBack: () => void;
}

const totalBeads = 108;
const radius = 150;
const center = 180;

export function MalaCounter({ profile, onBack }: MalaCounterProps) {
  const [count, setCount] = useState(0);
  const [mantraName, setMantraName] = useState('Om Kriya Babaji Nama Aum');
  const [isPrivate, setIsPrivate] = useState(true);
  const [status, setStatus] = useState<string | null>(null);

  const beadPositions = useMemo(
    () =>
      Array.from({ length: totalBeads }, (_, index) => {
        const angle = (index / totalBeads) * Math.PI * 2 - Math.PI / 2;
        return {
          x: center + Math.cos(angle) * radius,
          y: center + Math.sin(angle) * radius,
        };
      }),
    [],
  );

  useEffect(() => {
    if (count === 0) return;
    const impact =
      count % totalBeads === 0 ? ImpactStyle.Heavy : count % 27 === 0 ? ImpactStyle.Medium : ImpactStyle.Light;
    void Haptics.impact({ style: impact });

    if (count === totalBeads) {
      const save = async () => {
        const { error } = await supabase.from('mala_log').insert({
          user_id: profile.id,
          mantra_name: mantraName,
          count: totalBeads,
          date: todayIso(),
          is_private: isPrivate,
        });
        setStatus(error ? error.message : '108 beads completed and saved.');
      };
      void save();
    }
  }, [count, isPrivate, mantraName, profile.id]);

  const handleTap = () => {
    setStatus(null);
    setCount((current) => (current < totalBeads ? current + 1 : current));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <button type="button" onClick={onBack} className="flex items-center gap-2 text-sm text-stone-600">
          <ArrowLeft size={18} />
          Back
        </button>
        <button
          type="button"
          onClick={() => {
            setCount(0);
            setStatus(null);
          }}
          className="flex items-center gap-2 rounded-full border border-sand bg-white px-4 py-2 text-sm text-stone-700"
        >
          <RotateCcw size={16} />
          Reset
        </button>
      </div>

      <div
        role="button"
        tabIndex={0}
        onClick={handleTap}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') handleTap();
        }}
        className="relative overflow-hidden rounded-[2.5rem] border border-gold/25 bg-white/75 p-6 shadow-glow backdrop-blur outline-none"
      >
        <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-gold">Japa Counter</p>
            <h1 className="font-display text-5xl text-ink">Mala Counter</h1>
            <p className="mt-2 text-sm text-stone-600">Tap anywhere in the panel to advance the mala.</p>
          </div>
          <div
            className="flex flex-wrap gap-3"
            onClick={(event) => event.stopPropagation()}
            onKeyDown={(event) => event.stopPropagation()}
          >
            <input
              value={mantraName}
              onChange={(event) => setMantraName(event.target.value)}
              className="min-w-72 rounded-2xl border border-sand bg-cream/80 px-4 py-3 outline-none focus:border-gold"
            />
            <label className="flex items-center gap-3 rounded-2xl border border-sand bg-cream/80 px-4 py-3 text-sm text-stone-700">
              <input type="checkbox" checked={isPrivate} onChange={(event) => setIsPrivate(event.target.checked)} />
              Private mantra
            </label>
          </div>
        </div>

        <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
          <div className="flex items-center justify-center rounded-[2rem] bg-cream/70 p-4">
            <svg viewBox="0 0 360 360" className="w-full max-w-xl">
              {beadPositions.map((position, index) => {
                const active = index < count;
                return (
                  <circle
                    key={`${position.x}-${position.y}`}
                    cx={position.x}
                    cy={position.y}
                    r={active ? 7 : 5.4}
                    className={classNames(
                      'transition-all duration-150',
                      active ? 'fill-magenta' : 'fill-gold/30',
                    )}
                  />
                );
              })}
              <circle cx={center} cy={center} r="78" fill="#ffffff" opacity="0.95" />
              <text x="180" y="170" textAnchor="middle" className="fill-[#B8960C] text-[16px] uppercase tracking-[4px]">
                mantra
              </text>
              <text x="180" y="210" textAnchor="middle" className="fill-[#2B2116] text-[34px] font-semibold">
                {count}/108
              </text>
            </svg>
          </div>

          <div className="space-y-4 rounded-[2rem] bg-ink p-6 text-white">
            <div>
              <p className="text-sm uppercase tracking-[0.3em] text-gold">Milestones</p>
              <div className="mt-4 grid gap-3">
                {[27, 54, 81, 108].map((milestone) => (
                  <div
                    key={milestone}
                    className={classNames(
                      'rounded-2xl border px-4 py-3 text-sm',
                      count >= milestone ? 'border-gold bg-gold/10' : 'border-white/10',
                    )}
                  >
                    {milestone === 108 ? 'Completion vibration' : `${milestone} beads`}
                  </div>
                ))}
              </div>
            </div>
            {status && <p className="rounded-2xl bg-white/10 px-4 py-3 text-sm">{status}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

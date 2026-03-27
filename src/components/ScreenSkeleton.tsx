import { ScreenKey } from '../types';

interface ScreenSkeletonProps {
  screen: ScreenKey;
}

const labels: Record<ScreenKey, string> = {
  home: 'Preparing your practice dashboard',
  calendar: 'Preparing the sacred calendar',
  library: 'Preparing the study library',
  profile: 'Preparing your profile',
  mala: 'Preparing the mala counter',
  blog: 'Preparing the community feed',
  techniques: 'Preparing the kriya techniques',
  acharya: 'Preparing the acharya panel',
  teacher: 'Preparing teacher resources',
};

export function ScreenSkeleton({ screen }: ScreenSkeletonProps) {
  return (
    <div className="space-y-5">
      <section className="rounded-[2rem] border border-gold/20 bg-white/75 p-6 shadow-glow backdrop-blur">
        <div className="h-4 w-40 animate-pulse rounded-full bg-gold/15" />
        <div className="mt-4 h-12 w-3/4 animate-pulse rounded-full bg-stone-200/80" />
        <div className="mt-4 h-4 w-full animate-pulse rounded-full bg-stone-200/70" />
        <div className="mt-2 h-4 w-2/3 animate-pulse rounded-full bg-stone-200/70" />
      </section>
      <div className="rounded-[2rem] border border-sand bg-white/80 p-6">
        <p className="text-sm text-stone-500">{labels[screen]}</p>
        <div className="mt-5 grid gap-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="h-24 animate-pulse rounded-[1.5rem] bg-cream/80" />
          ))}
        </div>
      </div>
    </div>
  );
}

import {
  Dispatch,
  lazy,
  memo,
  ReactNode,
  SetStateAction,
  startTransition,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AnimatePresence,
  LazyMotion,
  domAnimation,
  m,
} from 'framer-motion';
import {
  BookOpen,
  CalendarDays,
  Flower2,
  GraduationCap,
  Home,
  Shield,
  User,
} from 'lucide-react';
import { AIAssistant } from './AIAssistant';
import { ScreenSkeleton } from './ScreenSkeleton';
import { AppShellProvider } from '../context/AppShellContext';
import { classNames } from '../lib/utils';
import { MainTab, Profile, ScreenKey } from '../types';

const HomeScreen = lazy(() => import('./HomeScreen').then((module) => ({ default: module.HomeScreen })));
const CalendarScreen = lazy(() => import('./CalendarScreen').then((module) => ({ default: module.CalendarScreen })));
const LibraryScreen = lazy(() => import('./LibraryScreen').then((module) => ({ default: module.LibraryScreen })));
const ProfileScreen = lazy(() => import('./ProfileScreen').then((module) => ({ default: module.ProfileScreen })));
const MalaCounter = lazy(() => import('./MalaCounter').then((module) => ({ default: module.MalaCounter })));
const BlogFeed = lazy(() => import('./BlogFeed').then((module) => ({ default: module.BlogFeed })));
const KriyaTechniques = lazy(() => import('./KriyaTechniques').then((module) => ({ default: module.KriyaTechniques })));
const AcharyaPanel = lazy(() => import('./AcharyaPanel').then((module) => ({ default: module.AcharyaPanel })));
const TeacherResources = lazy(() => import('./TeacherResources').then((module) => ({ default: module.TeacherResources })));

const screenLoaders: Record<ScreenKey, () => Promise<unknown>> = {
  home: () => import('./HomeScreen'),
  calendar: () => import('./CalendarScreen'),
  library: () => import('./LibraryScreen'),
  profile: () => import('./ProfileScreen'),
  mala: () => import('./MalaCounter'),
  blog: () => import('./BlogFeed'),
  techniques: () => import('./KriyaTechniques'),
  acharya: () => import('./AcharyaPanel'),
  teacher: () => import('./TeacherResources'),
};

const screenAdjacency: Record<ScreenKey, ScreenKey[]> = {
  home: ['calendar', 'library', 'blog', 'mala'],
  calendar: ['home', 'library'],
  library: ['home', 'techniques', 'profile'],
  profile: ['home', 'blog', 'techniques'],
  mala: ['home'],
  blog: ['home', 'profile'],
  techniques: ['library', 'profile'],
  acharya: ['home'],
  teacher: ['home'],
};

const mainTabs: Array<{ key: MainTab; label: string; icon: typeof Home }> = [
  { key: 'home', label: 'Home', icon: Home },
  { key: 'calendar', label: 'Calendar', icon: CalendarDays },
  { key: 'library', label: 'Library', icon: BookOpen },
  { key: 'profile', label: 'Profile', icon: User },
];

const MotionScreen = memo(function MotionScreen({
  direction,
  children,
}: {
  direction: 1 | -1;
  children: ReactNode;
}) {
  return (
    <m.div
      custom={direction}
      variants={{
        enter: (value: 1 | -1) => ({
          x: value === 1 ? '14%' : '-14%',
          opacity: 0.72,
        }),
        center: {
          x: 0,
          opacity: 1,
          transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] },
        },
        exit: (value: 1 | -1) => ({
          x: value === 1 ? '-10%' : '10%',
          opacity: 0,
          transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] },
        }),
      }}
      initial="enter"
      animate="center"
      exit="exit"
      className="min-h-full"
    >
      {children}
    </m.div>
  );
});

interface AppShellProps {
  profile: Profile;
  setProfile: Dispatch<SetStateAction<Profile | null>>;
  onSignOut: () => void;
}

export function AppShell({ profile, setProfile, onSignOut }: AppShellProps) {
  const [activeScreen, setActiveScreen] = useState<ScreenKey>('home');
  const [history, setHistory] = useState<ScreenKey[]>(['home']);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [aiOpen, setAiOpen] = useState(false);
  const [loadedScreens, setLoadedScreens] = useState<Partial<Record<ScreenKey, true>>>({});
  const [pullDistance, setPullDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const scrollElementRef = useRef<HTMLDivElement>(null);
  const scrollPositionsRef = useRef<Partial<Record<ScreenKey, number>>>({});
  const touchStateRef = useRef<{ x: number; y: number; pullEligible: boolean } | null>(null);
  const preloadPromisesRef = useRef<Partial<Record<ScreenKey, Promise<void>>>>({});
  const refreshHandlersRef = useRef(new Map<ScreenKey, () => Promise<void> | void>());

  const hasLoadedScreen = useCallback((screen: ScreenKey) => Boolean(loadedScreens[screen]), [loadedScreens]);

  const preloadScreen = useCallback((screen: ScreenKey) => {
    if (preloadPromisesRef.current[screen]) {
      return preloadPromisesRef.current[screen] as Promise<void>;
    }

    if (loadedScreens[screen]) {
      return Promise.resolve();
    }

    const promise = screenLoaders[screen]().then(() => {
      setLoadedScreens((current) => (current[screen] ? current : { ...current, [screen]: true }));
    });

    preloadPromisesRef.current[screen] = promise.finally(() => {
      delete preloadPromisesRef.current[screen];
    });

    return preloadPromisesRef.current[screen] as Promise<void>;
  }, [loadedScreens]);

  useEffect(() => {
    void preloadScreen('home');
  }, [preloadScreen]);

  useEffect(() => {
    const adjacent = screenAdjacency[activeScreen] ?? [];
    adjacent.forEach((screen) => {
      void preloadScreen(screen);
    });
  }, [activeScreen, preloadScreen]);

  const saveScrollPosition = useCallback((screen: ScreenKey) => {
    if (!scrollElementRef.current) return;
    scrollPositionsRef.current[screen] = scrollElementRef.current.scrollTop;
  }, []);

  const restoreScrollPosition = useCallback((screen: ScreenKey) => {
    const nextTop = scrollPositionsRef.current[screen] ?? 0;
    requestAnimationFrame(() => {
      scrollElementRef.current?.scrollTo({ top: nextTop, behavior: 'auto' });
    });
  }, []);

  useEffect(() => {
    restoreScrollPosition(activeScreen);
  }, [activeScreen, restoreScrollPosition]);

  const navigate = useCallback(
    (screen: ScreenKey) => {
      if (screen === activeScreen) return;

      saveScrollPosition(activeScreen);
      void preloadScreen(screen);
      (screenAdjacency[screen] ?? []).forEach((item) => {
        void preloadScreen(item);
      });

      setDirection(1);
      startTransition(() => {
        setActiveScreen(screen);
        setHistory((current) => [...current, screen]);
      });
    },
    [activeScreen, preloadScreen, saveScrollPosition],
  );

  const goBack = useCallback(() => {
    if (history.length <= 1) return;

    saveScrollPosition(activeScreen);
    const previous = history[history.length - 2];
    void preloadScreen(previous);

    setDirection(-1);
    startTransition(() => {
      setActiveScreen(previous);
      setHistory((current) => current.slice(0, -1));
    });
  }, [activeScreen, history, preloadScreen, saveScrollPosition]);

  const appShellContextValue = useMemo(
    () => ({
      activeScreen,
      navigate,
      goBack,
      canGoBack: history.length > 1,
      preloadScreen,
      hasLoadedScreen,
      scrollElementRef,
    }),
    [activeScreen, goBack, hasLoadedScreen, history.length, navigate, preloadScreen],
  );

  const registerRefresh = useCallback((screen: ScreenKey, handler: () => Promise<void> | void) => {
    refreshHandlersRef.current.set(screen, handler);
    return () => {
      if (refreshHandlersRef.current.get(screen) === handler) {
        refreshHandlersRef.current.delete(screen);
      }
    };
  }, []);

  const refreshActiveScreen = useCallback(async () => {
    await refreshHandlersRef.current.get(activeScreen)?.();
  }, [activeScreen]);

  const renderScreen = () => {
    switch (activeScreen) {
      case 'home':
        return <HomeScreen profile={profile} navigate={navigate} />;
      case 'calendar':
        return <CalendarScreen />;
      case 'library':
        return <LibraryScreen profile={profile} />;
      case 'profile':
        return (
          <ProfileScreen
            profile={profile}
            setProfile={setProfile}
            onSignOut={onSignOut}
            navigate={navigate}
          />
        );
      case 'mala':
        return <MalaCounter profile={profile} onBack={goBack} />;
      case 'blog':
        return <BlogFeed profile={profile} onBack={goBack} />;
      case 'techniques':
        return <KriyaTechniques profile={profile} onBack={goBack} />;
      case 'acharya':
        return profile.is_acharya ? (
          <AcharyaPanel profile={profile} onBack={goBack} />
        ) : (
          <ProfileScreen
            profile={profile}
            setProfile={setProfile}
            onSignOut={onSignOut}
            navigate={navigate}
            onBack={goBack}
          />
        );
      case 'teacher':
        return profile.is_teacher ? (
          <TeacherResources onBack={goBack} />
        ) : (
          <ProfileScreen
            profile={profile}
            setProfile={setProfile}
            onSignOut={onSignOut}
            navigate={navigate}
            onBack={goBack}
          />
        );
      default:
        return <HomeScreen profile={profile} navigate={navigate} />;
    }
  };

  return (
    <AppShellProvider
      {...appShellContextValue}
      registerRefresh={registerRefresh}
      refreshActiveScreen={refreshActiveScreen}
    >
      <div className="relative flex h-screen flex-col overflow-hidden text-ink">
        <header className="shrink-0 border-b border-gold/15 bg-cream/90 backdrop-blur">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 md:px-6">
            <div className="flex items-center gap-3">
              <div className="rounded-full bg-gold/15 p-3 text-gold">
                <Flower2 size={24} />
              </div>
              <div>
                <div className="font-display text-3xl leading-none">Babaji's Kriya Yoga</div>
                <div className="text-xs uppercase tracking-[0.22em] text-stone-500">
                  Sadhana, study, community, guidance
                </div>
              </div>
            </div>
            <div className="hidden flex-wrap gap-2 lg:flex">
              {profile.is_teacher && (
                <button
                  type="button"
                  onClick={() => navigate('teacher')}
                  className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm text-stone-700"
                >
                  <GraduationCap size={16} />
                  Teacher
                </button>
              )}
              {profile.is_acharya && (
                <button
                  type="button"
                  onClick={() => navigate('acharya')}
                  className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm text-stone-700"
                >
                  <Shield size={16} />
                  Acharya
                </button>
              )}
            </div>
          </div>
        </header>

        <div
          ref={scrollElementRef}
          className="native-scroll relative flex-1 overflow-y-auto overscroll-y-contain px-4 pb-32 pt-6 md:px-6"
          onScroll={() => {
            if (!scrollElementRef.current) return;
            scrollPositionsRef.current[activeScreen] = scrollElementRef.current.scrollTop;
          }}
          onTouchStart={(event) => {
            const touch = event.touches[0];
            touchStateRef.current = {
              x: touch.clientX,
              y: touch.clientY,
              pullEligible: (scrollElementRef.current?.scrollTop ?? 1) <= 0,
            };
          }}
          onTouchMove={(event) => {
            if (!touchStateRef.current) return;

            const touch = event.touches[0];
            const deltaX = touch.clientX - touchStateRef.current.x;
            const deltaY = touch.clientY - touchStateRef.current.y;

            if (
              touchStateRef.current.x <= 36 &&
              deltaX > 80 &&
              Math.abs(deltaY) < 48 &&
              history.length > 1
            ) {
              touchStateRef.current = null;
              goBack();
              return;
            }

            if (touchStateRef.current.pullEligible && deltaY > 0 && Math.abs(deltaY) > Math.abs(deltaX)) {
              setPullDistance(Math.min(deltaY * 0.45, 92));
            }
          }}
          onTouchEnd={async () => {
            if (pullDistance >= 68 && !refreshing) {
              setRefreshing(true);
              await refreshActiveScreen();
              setRefreshing(false);
            }
            touchStateRef.current = null;
            setPullDistance(0);
          }}
        >
          <div className="pointer-events-none sticky top-0 z-20 mx-auto max-w-7xl">
            {(pullDistance > 0 || refreshing) && (
              <div
                className="mx-auto mb-3 flex w-fit items-center rounded-full bg-white/90 px-4 py-2 text-xs font-semibold uppercase tracking-[0.24em] text-magenta shadow-lg"
                style={{ transform: `translateY(${pullDistance}px)` }}
              >
                {refreshing ? 'Refreshing' : pullDistance >= 68 ? 'Release to refresh' : 'Pull to refresh'}
              </div>
            )}
          </div>

          <div style={{ transform: `translateY(${pullDistance}px)` }}>
            <LazyMotion features={domAnimation}>
              <AnimatePresence initial={false} custom={direction} mode="wait">
                <MotionScreen key={activeScreen} direction={direction}>
                  <div className="mx-auto max-w-7xl">
                    <Suspense
                      fallback={hasLoadedScreen(activeScreen) ? null : <ScreenSkeleton screen={activeScreen} />}
                    >
                      {renderScreen()}
                    </Suspense>
                  </div>
                </MotionScreen>
              </AnimatePresence>
            </LazyMotion>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setAiOpen(true)}
          className="fixed bottom-24 right-5 z-40 flex h-16 w-16 items-center justify-center rounded-full bg-magenta text-2xl text-white shadow-2xl transition hover:scale-105"
          aria-label="Open AI assistant"
        >
          🕉️
        </button>

        <nav className="shrink-0 border-t border-gold/15 bg-cream/92 backdrop-blur">
          <div className="mx-auto grid max-w-2xl grid-cols-4 gap-2 px-3 py-3">
            {mainTabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => navigate(tab.key)}
                className={classNames(
                  'flex flex-col items-center gap-1 rounded-2xl px-3 py-2 text-xs font-semibold uppercase tracking-[0.2em] transition',
                  activeScreen === tab.key ? 'bg-magenta text-white' : 'text-stone-500',
                )}
              >
                <tab.icon size={18} />
                {tab.label}
              </button>
            ))}
          </div>
        </nav>

        <AIAssistant profile={profile} open={aiOpen} onClose={() => setAiOpen(false)} />
      </div>
    </AppShellProvider>
  );
}

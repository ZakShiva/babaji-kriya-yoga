import {
  useCallback,
  createContext,
  PropsWithChildren,
  RefObject,
  useContext,
  useMemo,
  useRef,
} from 'react';
import { ScreenKey } from '../types';

type RefreshHandler = () => Promise<void> | void;

interface CacheRecord<T = unknown> {
  data?: T;
  updatedAt?: number;
  promise?: Promise<T>;
}

interface AppShellContextValue {
  activeScreen: ScreenKey;
  navigate: (screen: ScreenKey) => void;
  goBack: () => void;
  canGoBack: boolean;
  preloadScreen: (screen: ScreenKey) => Promise<void>;
  hasLoadedScreen: (screen: ScreenKey) => boolean;
  scrollElementRef: RefObject<HTMLDivElement>;
  getCachedData: <T>(key: string) => T | undefined;
  setCachedData: <T>(key: string, data: T) => void;
  loadCachedData: <T>(key: string, loader: () => Promise<T>, force?: boolean) => Promise<T>;
  registerRefresh: (screen: ScreenKey, handler: RefreshHandler) => () => void;
  refreshActiveScreen: () => Promise<void>;
}

const AppShellContext = createContext<AppShellContextValue | null>(null);

interface AppShellProviderProps extends PropsWithChildren {
  activeScreen: ScreenKey;
  navigate: (screen: ScreenKey) => void;
  goBack: () => void;
  canGoBack: boolean;
  preloadScreen: (screen: ScreenKey) => Promise<void>;
  hasLoadedScreen: (screen: ScreenKey) => boolean;
  scrollElementRef: RefObject<HTMLDivElement>;
  registerRefresh: (screen: ScreenKey, handler: RefreshHandler) => () => void;
  refreshActiveScreen: () => Promise<void>;
}

export function AppShellProvider({
  activeScreen,
  navigate,
  goBack,
  canGoBack,
  preloadScreen,
  hasLoadedScreen,
  scrollElementRef,
  registerRefresh,
  refreshActiveScreen,
  children,
}: AppShellProviderProps) {
  const cacheRef = useRef(new Map<string, CacheRecord>());
  const getCachedData = useCallback(
    <T,>(key: string) => cacheRef.current.get(key)?.data as T | undefined,
    [],
  );

  const setCachedData = useCallback(<T,>(key: string, data: T) => {
    cacheRef.current.set(key, { data, updatedAt: Date.now() });
  }, []);

  const loadCachedData = useCallback(async <T,>(key: string, loader: () => Promise<T>, force = false) => {
    const cached = cacheRef.current.get(key) as CacheRecord<T> | undefined;

    if (!force) {
      if (cached?.promise) return cached.promise;
      if (cached && 'data' in cached) return cached.data as T;
    }

    const promise = loader()
      .then((data) => {
        cacheRef.current.set(key, { data, updatedAt: Date.now() });
        return data;
      })
      .catch((error) => {
        if (cached && 'data' in cached) {
          cacheRef.current.set(key, cached);
        } else {
          cacheRef.current.delete(key);
        }
        throw error;
      });

    cacheRef.current.set(key, { ...cached, promise });
    return promise;
  }, []);

  const value = useMemo(
    () => ({
      activeScreen,
      navigate,
      goBack,
      canGoBack,
      preloadScreen,
      hasLoadedScreen,
      scrollElementRef,
      getCachedData,
      setCachedData,
      loadCachedData,
      registerRefresh,
      refreshActiveScreen,
    }),
    [
      activeScreen,
      canGoBack,
      getCachedData,
      goBack,
      hasLoadedScreen,
      loadCachedData,
      navigate,
      preloadScreen,
      refreshActiveScreen,
      registerRefresh,
      scrollElementRef,
      setCachedData,
    ],
  );

  return <AppShellContext.Provider value={value}>{children}</AppShellContext.Provider>;
}

export function useAppShell() {
  const context = useContext(AppShellContext);
  if (!context) {
    throw new Error('useAppShell must be used within AppShellProvider');
  }
  return context;
}

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAppShell } from '../context/AppShellContext';

interface UseCachedResourceOptions<T> {
  cacheKey: string;
  loader: () => Promise<T>;
  enabled?: boolean;
}

export function useCachedResource<T>({
  cacheKey,
  loader,
  enabled = true,
}: UseCachedResourceOptions<T>) {
  const { getCachedData, loadCachedData, setCachedData } = useAppShell();
  const cachedValue = useMemo(() => getCachedData<T>(cacheKey), [cacheKey, getCachedData]);
  const [data, setDataState] = useState<T | undefined>(cachedValue);
  const [loading, setLoading] = useState(enabled && cachedValue === undefined);
  const [error, setError] = useState<string | null>(null);

  const setData = useCallback(
    (next: T) => {
      setCachedData(cacheKey, next);
      setDataState(next);
    },
    [cacheKey, setCachedData],
  );

  const load = useCallback(
    async (force = false) => {
      if (!enabled) return undefined;

      const currentCached = getCachedData<T>(cacheKey);
      if (!force && currentCached !== undefined) {
        setDataState(currentCached);
        setLoading(false);
        return currentCached;
      }

      setLoading(true);
      setError(null);

      try {
        const next = await loadCachedData(cacheKey, loader, force);
        setDataState(next);
        setLoading(false);
        return next;
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : 'Unknown error');
        setLoading(false);
        return undefined;
      }
    },
    [cacheKey, enabled, getCachedData, loadCachedData, loader],
  );

  useEffect(() => {
    if (!enabled) return;

    const currentCached = getCachedData<T>(cacheKey);
    if (currentCached !== undefined) {
      setDataState(currentCached);
      setLoading(false);
      return;
    }

    void load();
  }, [cacheKey, enabled, getCachedData, load]);

  return {
    data,
    setData,
    loading,
    error,
    refresh: useCallback(() => load(true), [load]),
  };
}

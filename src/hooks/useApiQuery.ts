import { useState, useEffect, useCallback } from 'react';
import type { ApiError, ApiMeta, ApiResponse } from '../types/api';

export interface UseApiQueryResult<T> {
  data: T | null;
  meta: ApiMeta | null;
  loading: boolean;
  error: ApiError | null;
  refetch: () => Promise<void>;
  setData: React.Dispatch<React.SetStateAction<T | null>>;
}

export function useApiQuery<T>(
  fetcher: () => Promise<ApiResponse<T>>,
  deps: unknown[] = []
): UseApiQueryResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [meta, setMeta] = useState<ApiMeta | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<ApiError | null>(null);

  const execute = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetcher();
      setData(res.data);
      setMeta(res.meta);
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    void execute();
  }, [execute]);

  return { data, meta, loading, error, refetch: execute, setData };
}

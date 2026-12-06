import { useState, useCallback } from 'react';
import type { ApiError, ApiResponse } from '../types/api';

export interface UseApiMutationResult<TData, TVariables> {
  mutate: (variables: TVariables) => Promise<ApiResponse<TData> | null>;
  isSubmitting: boolean;
  error: ApiError | null;
  reset: () => void;
}

export function useApiMutation<TData, TVariables>(
  mutationFn: (variables: TVariables) => Promise<ApiResponse<TData>>
): UseApiMutationResult<TData, TVariables> {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  const mutate = useCallback(
    async (variables: TVariables): Promise<ApiResponse<TData> | null> => {
      setIsSubmitting(true);
      setError(null);
      try {
        return await mutationFn(variables);
      } catch (err) {
        setError(err as ApiError);
        return null;
      } finally {
        setIsSubmitting(false);
      }
    },
    [mutationFn]
  );

  const reset = useCallback(() => {
    setError(null);
  }, []);

  return { mutate, isSubmitting, error, reset };
}

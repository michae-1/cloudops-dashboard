import { useCallback, useEffect, useState } from 'react';
import { getMetrics } from '../services/api';

export function useMetrics() {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const refreshMetrics = useCallback(async () => {
    try {
      const data = await getMetrics();
      setMetrics(data);
      setError(null);
      setLastUpdated(new Date());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const initialCheck = setTimeout(refreshMetrics, 0);
    const interval = setInterval(refreshMetrics, 10000);

    return () => {
      clearTimeout(initialCheck);
      clearInterval(interval);
    };
  }, [refreshMetrics]);

  return {
    metrics,
    loading,
    error,
    lastUpdated,
    refreshMetrics,
  };
}

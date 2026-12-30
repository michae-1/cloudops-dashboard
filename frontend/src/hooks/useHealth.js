import { useCallback, useEffect, useState } from 'react';

import {
  getApiHealth,
  getDatabaseHealth,
} from '../services/api';

export function useHealth() {
  const [api, setApi] = useState({
    status: 'checking',
    timestamp: null,
  });

  const [database, setDatabase] = useState({
    status: 'checking',
    timestamp: null,
  });

  const [lastChecked, setLastChecked] = useState(null);

  const checkHealth = useCallback(async () => {
    const [apiResult, databaseResult] = await Promise.allSettled([
      getApiHealth(),
      getDatabaseHealth(),
    ]);

    if (apiResult.status === 'fulfilled') {
      setApi({
        status: apiResult.value.status,
        timestamp: apiResult.value.timestamp,
      });
    } else {
      setApi({
        status: 'error',
        timestamp: null,
      });
    }

    if (databaseResult.status === 'fulfilled') {
      setDatabase({
        status: databaseResult.value.status,
        timestamp: databaseResult.value.timestamp,
      });
    } else {
      setDatabase({
        status: 'error',
        timestamp: null,
      });
    }

    setLastChecked(new Date().toLocaleTimeString());
  }, []);

  useEffect(() => {
    // Schedule the initial health check asynchronously.
    const initialCheck = setTimeout(() => {
      checkHealth();
    }, 0);

    // Repeat health checks every 15 seconds.
    const interval = setInterval(() => {
      checkHealth();
    }, 15000);

    // Clean up scheduled tasks when the component unmounts.
    return () => {
      clearTimeout(initialCheck);
      clearInterval(interval);
    };
  }, [checkHealth]);

  return {
    api,
    database,
    lastChecked,
    checkHealth,
  };
}
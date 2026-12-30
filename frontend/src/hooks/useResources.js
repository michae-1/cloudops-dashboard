
import { useCallback, useEffect, useState } from 'react';

import {
  getResources,
  createResource as createResourceApi,
  updateResource as updateResourceApi,
  deleteResource as deleteResourceApi,
} from '../services/api';

export function useResources() {
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refreshResources = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await getResources();
      setResources(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const createResource = async (resource) => {
    const result = await createResourceApi(resource);
    await refreshResources();
    return result;
  };

  const updateResource = async (id, updates) => {
    const result = await updateResourceApi(id, updates);
    await refreshResources();
    return result;
  };

  const deleteResource = async (id) => {
    const result = await deleteResourceApi(id);
    await refreshResources();
    return result;
  };

  useEffect(() => {
    const initialRefresh = setTimeout(() => {
      refreshResources();
    }, 0);

    return () => {
      clearTimeout(initialRefresh);
    };
  }, [refreshResources]);

  return {
    resources,
    loading,
    error,
    refreshResources,
    createResource,
    updateResource,
    deleteResource,
  };
}

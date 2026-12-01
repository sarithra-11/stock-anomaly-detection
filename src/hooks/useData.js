import { useState, useEffect, useCallback } from 'react';
import { startDataWorker } from '../utils/dataLoader';

export function useData() {
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState('Initializing analytics engine...');
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  const loadData = useCallback(() => {
    setLoading(true);
    setProgress(0);
    setError(null);
    setStage('Starting data worker...');

    const worker = startDataWorker(
      (prog, stg) => {
        setProgress(prog);
        if (stg) setStage(stg);
      },
      (payload) => {
        setData(payload);
        setLoading(false);
        setProgress(100);
      },
      (err) => {
        setError(err);
        setLoading(false);
      }
    );

    return () => {
      if (worker) worker.terminate();
    };
  }, []);

  useEffect(() => {
    const cleanup = loadData();
    return cleanup;
  }, [loadData]);

  return {
    loading,
    progress,
    stage,
    data,
    error,
    retry: loadData,
  };
}

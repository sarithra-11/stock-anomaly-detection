/**
 * DataLoader creates and manages the Web Worker to stream and aggregate
 * the market dataset without blocking the UI thread.
 */

export function startDataWorker(onProgress, onComplete, onError) {
  try {
    const worker = new Worker(
      new URL('../workers/dataWorker.js', import.meta.url),
      { type: 'module' }
    );

    worker.onmessage = (e) => {
      const { type, progress, stage, payload, error } = e.data;
      if (type === 'PROGRESS') {
        onProgress?.(progress, stage);
      } else if (type === 'COMPLETE') {
        onComplete?.(payload);
        worker.terminate();
      } else if (type === 'ERROR') {
        onError?.(error);
        worker.terminate();
      }
    };

    worker.onerror = (err) => {
      console.error('Worker error event:', err);
      onError?.(err.message || 'Worker error');
      worker.terminate();
    };

    worker.postMessage({ type: 'START_LOAD' });
    return worker;
  } catch (err) {
    console.error('Failed to spawn data worker:', err);
    onError?.(err.message || 'Failed to initialize worker');
    return null;
  }
}

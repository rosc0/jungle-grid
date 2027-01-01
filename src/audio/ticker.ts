const TICK_MS = 25;

/**
 * Calls back every 25ms. It runs in a worker, because browsers slow page timers to
 * about once a second in background tabs, which would make the beat stutter.
 */
export const startTicker = (onTick: () => void): (() => void) => {
  try {
    const source = `setInterval(() => postMessage(0), ${TICK_MS})`;
    const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
    const worker = new Worker(url);
    URL.revokeObjectURL(url);
    worker.onmessage = onTick;
    return () => worker.terminate();
  } catch {
    const timer = setInterval(onTick, TICK_MS);
    return () => clearInterval(timer);
  }
};

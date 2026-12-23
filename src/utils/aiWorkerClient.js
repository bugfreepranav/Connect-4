/**
 * Create a Web Worker for Hard minimax search, or return null if unavailable.
 */
export function createAiWorker() {
  if (typeof Worker === 'undefined') {
    return null;
  }
  try {
    return new Worker(new URL('../workers/aiWorker.js', import.meta.url));
  } catch {
    return null;
  }
}

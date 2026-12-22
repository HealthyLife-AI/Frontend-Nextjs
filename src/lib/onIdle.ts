/** Runs `task` when the page has nothing more urgent to do. Returns how to call it off. */
export function onIdle(task: () => void): () => void {
  if ("requestIdleCallback" in window) {
    const id = window.requestIdleCallback(task, { timeout: 3000 });
    return () => window.cancelIdleCallback(id);
  }
  const id = setTimeout(task, 1200);
  return () => clearTimeout(id);
}

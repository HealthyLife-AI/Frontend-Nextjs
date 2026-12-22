/**
 * The patient app's in-memory answers, so moving between tabs is instant:
 * a screen shows what is stored and refreshes it in the background. Memory
 * only (health data is never written to the device), and emptied on sign-in
 * and sign-out. No imports, so `npm test` runs it as is.
 */

/** `ended`: the nutritionist closed the follow-up, so trying again cannot help. */
export type QueryError = "offline" | "error" | "ended";

export type Entry<T> = { data?: T; error: QueryError | null; at: number };

type Result<T> = { ok: true; data: T } | { ok: false; status: number; error: { code?: string } };

const EMPTY: Entry<never> = { error: null, at: -Infinity };

export class QueryCache {
  private entries = new Map<string, Entry<unknown>>();
  private inflight = new Map<string, Promise<void>>();
  private listeners = new Set<() => void>();
  private now: () => number;

  constructor(now: () => number = Date.now) {
    this.now = now;
  }

  get<T>(key: string): Entry<T> {
    return (this.entries.get(key) as Entry<T> | undefined) ?? EMPTY;
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  /** Loads `key` unless a stored answer is younger than `maxAge` ms. Never rejects. */
  load<T>(key: string, loader: () => Promise<Result<T>>, maxAge: number): Promise<void> {
    const running = this.inflight.get(key);
    if (running) return running;
    const entry = this.get<T>(key);
    if (entry.error === null && this.now() - entry.at <= maxAge && maxAge > 0) return Promise.resolve();

    const run: Promise<void> = loader()
      .then((result): Entry<T> => {
        if (result.ok) return { data: result.data, error: null, at: this.now() };
        return { ...this.get<T>(key), error: result.error?.code === "follow_up_ended" ? "ended" : "error" };
      })
      .catch((): Entry<T> => ({ ...this.get<T>(key), error: "offline" }))
      .then((next) => {
        // Superseded by clear() (another patient) or set() (a newer local change).
        if (this.inflight.get(key) !== run) return;
        this.inflight.delete(key);
        this.put(key, next);
      });
    this.inflight.set(key, run);

    return run;
  }

  /**
   * Applies a local change at once, e.g. the entry just saved. Nothing to
   * change when the answer was never loaded (the screen that needs it will),
   * and its age stays, so the next screen still refreshes it.
   */
  set<T>(key: string, change: (current: T) => T): void {
    this.inflight.delete(key);
    const entry = this.get<T>(key);
    if (entry.data !== undefined) this.put(key, { ...entry, data: change(entry.data) });
  }

  clear(): void {
    this.entries.clear();
    this.inflight.clear();
    this.emit();
  }

  private put(key: string, entry: Entry<unknown>): void {
    this.entries.set(key, entry);
    this.emit();
  }

  private emit(): void {
    this.listeners.forEach((listener) => listener());
  }
}

/** The one store of the signed-in patient; PatientAuthProvider empties it on sign-in and sign-out. */
export const patientCache = new QueryCache();

/** Where each weight goes on the patient's chart. No imports, so `npm test` runs it as is. */

type Reading = { recorded_at: string; weight_kg: number };

/** By real date, not by index: an even spacing would hide a two-month gap. */
export function plotWeights<R extends Reading>(readings: R[], width: number, height: number): { points: (R & { x: number; y: number })[] } {
  const times = readings.map((r) => new Date(r.recorded_at).getTime());
  const weights = readings.map((r) => r.weight_kg);
  const [start, end] = [Math.min(...times), Math.max(...times)];
  const [low, high] = [Math.min(...weights), Math.max(...weights)];

  return {
    points: readings.map((r, i) => ({
      ...r,
      x: end === start ? width / 2 : ((times[i] - start) / (end - start)) * width,
      y: high === low ? height / 2 : height - ((r.weight_kg - low) / (high - low)) * height,
    })),
  };
}

// rng.js — a tiny seeded random generator so demo scenes and screenshots
// are deterministic, plus the small numeric helpers the game shares.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  // mulberry32: fast, good enough for fish, weather and splashes.
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const TAU = Math.PI * 2;

export function range(rng, lo, hi) {
  return lo + rng() * (hi - lo);
}

export function pickWeighted(rng, items, weightOf) {
  let total = 0;
  for (const item of items) total += Math.max(0, weightOf(item));
  if (total <= 0) return items[0];
  let roll = rng() * total;
  for (const item of items) {
    roll -= Math.max(0, weightOf(item));
    if (roll <= 0) return item;
  }
  return items[items.length - 1];
}

// Blend two #rrggbb colours; used for the dawn-to-dusk sky and water.
export function mixColor(hexA, hexB, t) {
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r = Math.round(lerp((a >> 16) & 255, (b >> 16) & 255, t));
  const g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, t));
  const bl = Math.round(lerp(a & 255, b & 255, t));
  return `rgb(${r},${g},${bl})`;
}

// Piecewise colour ramp: stops is [[position, hex], ...] sorted by position.
export function colorRamp(stops, t) {
  if (t <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) {
    if (t <= stops[i][0]) {
      const [p0, c0] = stops[i - 1];
      const [p1, c1] = stops[i];
      return mixColor(c0, c1, (t - p0) / Math.max(0.0001, p1 - p0));
    }
  }
  return stops[stops.length - 1][1];
}

export function formatCoins(n) {
  return Math.round(n).toLocaleString("en-US");
}

/**
 * Seeded Mulberry32 generator so ?seed=N reproduces identical
 * particles, bob phases, and deterministic preview screenshots.
 */
export function makeSeededRng(initialSeed) {
  let state = (initialSeed >>> 0) || 0x9e3779b9;
  return function nextFloat() {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

export function rngRange(rng, min, max) {
  return min + rng() * (max - min);
}

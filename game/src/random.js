// random.js — a tiny seeded generator (mulberry32) so every vault is the same
// maze for every player, screenshots are reproducible, and a run can be shared
// by its seed. No Math.random anywhere in level generation.

export function makeRandom(seed) {
  let state = (seed >>> 0) || 1;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range(min, max) { return min + next() * (max - min); },
    int(min, maxInclusive) { return min + Math.floor(next() * (maxInclusive - min + 1)); },
    pick(list) { return list[Math.floor(next() * list.length)]; },
    shuffle(list) {
      const copy = list.slice();
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    },
    chance(p) { return next() < p; },
  };
}

// The seed for a vault of a run: same run seed + level always builds the same maze.
export function levelSeed(runSeed, levelIndex) {
  return (runSeed * 2654435761 + (levelIndex + 1) * 40503) >>> 0;
}

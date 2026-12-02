// KEBUN CERIA — a tiny seeded random source so a staged screenshot or a
// self-test replays the same garden every time. Mulberry32: small, fast,
// good enough for weather rolls and weed spawns.
export function makeRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** An integer in [min, max] from the seeded source. */
export function randomInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** One element of `list`, picked by the seeded source. */
export function randomPick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

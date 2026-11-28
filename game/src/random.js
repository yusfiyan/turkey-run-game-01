// Deterministic random numbers from one seed, so a screenshot scene and a
// playtest replay the same world every time they are staged.
export function createRandom(seed) {
  let value = (seed >>> 0) || 1;
  return function random() {
    value ^= value << 13;
    value ^= value >>> 17;
    value ^= value << 5;
    value >>>= 0;
    return value / 4294967296;
  };
}

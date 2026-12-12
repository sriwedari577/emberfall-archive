// Seeded RNG: one small deterministic generator shared by map, draws and intents.
export function makeSeededRng(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function shuffleWithRng(items, rng) {
  const deck = items.slice();
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = deck[i];
    deck[i] = deck[j];
    deck[j] = tmp;
  }
  return deck;
}

export function pickFromRng(items, rng) {
  return items[Math.floor(rng() * items.length)];
}

export function seedFromQuery(search) {
  const params = new URLSearchParams(search);
  const raw = Number(params.get('seed'));
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 20261212;
}

export function randomInt(rng, maxExclusive) {
  return Math.floor(rng() * maxExclusive);
}

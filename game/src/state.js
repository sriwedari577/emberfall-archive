// Run state: one fresh run object per attempt, holding deck, map, gold and relics.
import { makeSeededRng } from './rng.js';
import { STARTER_DECK_IDS } from './cards.js';
import { makeMap } from './map.js';

let uidCounter = 1;

export function assignUids(cards) {
  cards.forEach((c) => { c.uid = uidCounter++; });
  return cards;
}

export function newRun(seed) {
  const rng = makeSeededRng(seed);
  // Starter deck: five Strikes, four Guards, plus Ember Lash and Kindling,
  // so the first hand already teaches damage, block, burn and draw.
  const deckCards = assignUids(STARTER_DECK_IDS.map((defId) => ({ uid: 0, defId, upgraded: false })));
  const run = {
    seed,
    rng,
    screen: 'title',
    hp: 70, maxHp: 70, gold: 30, block: 0, strength: 0, ward: 0,
    weak: 0, vulnerable: 0, energy: 3, maxEnergy: 3, turn: 1,
    deckCards,
    piles: { draw: deckCards.slice(), hand: [], discard: [], exhaust: [] },
    enemies: [],
    map: makeMap(rng),
    currentNode: null,
    relics: [],
    combatOver: false, defeated: false, victory: false,
    selectedUid: null, targetUid: null,
    caption: 'Choose a room on the map to begin the climb.',
    log: '',
    rewardChoices: [],
    shop: null,
    floaters: [],
    kills: 0, roomsCleared: 0,
  };
  return run;
}

export function resetRun(run, seed) {
  const fresh = newRun(seed);
  Object.keys(fresh).forEach((k) => { run[k] = fresh[k]; });
  return run;
}

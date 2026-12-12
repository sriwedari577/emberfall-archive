// Piles: draw deck, hand, discard and exhaust, with reshuffle rules.
import { shuffleWithRng } from './rng.js';

export function makePiles(deckCards, rng) {
  return {
    draw: shuffleWithRng(deckCards, rng),
    hand: [],
    discard: [],
    exhaust: [],
  };
}

export function drawCards(piles, count, rng) {
  const drawn = [];
  for (let i = 0; i < count; i++) {
    if (piles.draw.length === 0) {
      if (piles.discard.length === 0) break;
      piles.draw = shuffleWithRng(piles.discard, rng);
      piles.discard = [];
    }
    drawn.push(piles.draw.pop());
  }
  piles.hand.push(...drawn);
  return drawn;
}

export function discardHand(piles) {
  piles.discard.push(...piles.hand);
  piles.hand = [];
}

export function playCardFromHand(piles, uid) {
  const index = piles.hand.findIndex((c) => c.uid === uid);
  if (index === -1) return null;
  const card = piles.hand.splice(index, 1)[0];
  piles.discard.push(card);
  return card;
}

export function addCardToDeck(deckCards, defId, upgraded) {
  deckCards.push({ uid: 0, defId, upgraded: Boolean(upgraded) });
}

export function exhaustCardFromHand(piles, uid) {
  const index = piles.hand.findIndex((c) => c.uid === uid);
  if (index === -1) return null;
  const card = piles.hand.splice(index, 1)[0];
  piles.exhaust.push(card);
  return card;
}

export function countPiles(piles) {
  return { draw: piles.draw.length, hand: piles.hand.length, discard: piles.discard.length };
}

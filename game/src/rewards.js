// Rewards, relics, shop and rest: everything a run earns between combats.
import { CARD_DEFS } from './cards.js';

export const RELICS = {
  lantern: { id: 'lantern', name: 'Brass Lantern', text: 'Heal 4 HP after every combat.' },
  emberlens: { id: 'emberlens', name: 'Ember Lens', text: 'Your Burn applies +1 extra Burn.' },
  whetstone: { id: 'whetstone', name: 'Whetstone Quill', text: 'Start every combat with +1 Strength.' },
  sturdy: { id: 'sturdy', name: 'Sturdy Cover', text: 'Start every combat with 6 Block.' },
};

export function rewardCardChoices(rng) {
  const pool = Object.keys(CARD_DEFS).filter((id) => !['strike', 'guard'].includes(id));
  const shuffled = pool.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const t = shuffled[i]; shuffled[i] = shuffled[j]; shuffled[j] = t;
  }
  return shuffled.slice(0, 3);
}

export function goldForEncounter(enemies) {
  return enemies.reduce((sum, e) => sum + (e.gold || 10), 0);
}

export function applyPostCombatRewards(run) {
  const gold = run.enemies.reduce((sum, e) => sum + (e.goldReward || e.gold || 10), 0);
  run.gold += gold;
  if (run.relics.includes('lantern')) run.hp = Math.min(run.maxHp, run.hp + 4);
  return gold;
}

export function shopOffers(rng) {
  const pool = Object.keys(CARD_DEFS);
  const shuffled = pool.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const t = shuffled[i]; shuffled[i] = shuffled[j]; shuffled[j] = t;
  }
  const relicIds = Object.keys(RELICS);
  return {
    cards: shuffled.slice(0, 3).map((id) => ({ defId: id, price: 45 })),
    relic: { defId: relicIds[Math.floor(rng() * relicIds.length)], price: 120 },
    removePrice: 75,
  };
}

export function restHealAmount(run) {
  return Math.floor(run.maxHp * 0.3);
}

export function upgradeableCards(deckCards) {
  return deckCards.filter((c) => !c.upgraded);
}

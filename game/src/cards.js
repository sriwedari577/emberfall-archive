// Card catalogue: every card the game can ever offer, with its play effect data.
// Effects are applied by combat.js; this file only declares what each card does.
export const CARD_DEFS = {
  strike: { id: 'strike', name: 'Strike', kind: 'Attack', cost: 1, text: 'Deal 6 damage.', damage: 6 },
  guard: { id: 'guard', name: 'Guard', kind: 'Skill', cost: 1, text: 'Gain 5 Block.', block: 5 },
  emberlash: { id: 'emberlash', name: 'Ember Lash', kind: 'Attack', cost: 1, text: 'Deal 8 damage. Apply 2 Burn.', damage: 8, burn: 2 },
  kindling: { id: 'kindling', name: 'Kindling', kind: 'Skill', cost: 0, text: 'Draw 2 cards.', draw: 2 },
  lanternward: { id: 'lanternward', name: 'Lantern Ward', kind: 'Skill', cost: 2, text: 'Gain 12 Block.', block: 12 },
  cinderfan: { id: 'cinderfan', name: 'Cinder Fan', kind: 'Attack', cost: 1, text: 'Deal 3 damage to ALL enemies. Apply 1 Burn.', damage: 3, hitsAll: true, burn: 1 },
  focusflame: { id: 'focusflame', name: 'Focus Flame', kind: 'Power', cost: 1, text: 'Gain 2 Strength. Attacks hit harder.', strength: 2 },
  siphonpage: { id: 'siphonpage', name: 'Siphon Page', kind: 'Attack', cost: 1, text: 'Deal 4 damage. Heal 4 HP.', damage: 4, heal: 4 },
  smokeveil: { id: 'smokeveil', name: 'Smoke Veil', kind: 'Skill', cost: 1, text: 'Gain 8 Block. Apply Weak to a foe.', block: 8, weak: 1 },
  wildspark: { id: 'wildspark', name: 'Wild Spark', kind: 'Attack', cost: 0, text: 'Deal 3 damage.', damage: 3 },
  tomeslam: { id: 'tomeslam', name: 'Tome Slam', kind: 'Attack', cost: 2, text: 'Deal 14 damage.', damage: 14 },
  rekindle: { id: 'rekindle', name: 'Rekindle', kind: 'Skill', cost: 1, text: 'Gain 2 Energy. Draw 1 card.', energy: 2, draw: 1 },
  ashenmark: { id: 'ashenmark', name: 'Ashen Mark', kind: 'Attack', cost: 1, text: 'Deal 3 damage. Apply 3 Vulnerable.', damage: 3, vulnerable: 3 },
  phoenixrise: { id: 'phoenixrise', name: 'Phoenix Rise', kind: 'Attack', cost: 2, text: 'Deal 10 damage. Heal 6 HP.', damage: 10, heal: 6 },
  quilldart: { id: 'quilldart', name: 'Quill Dart', kind: 'Attack', cost: 1, text: 'Deal 4 damage twice.', damage: 4, hits: 2 },
  wardsigil: { id: 'wardsigil', name: 'Ward Sigil', kind: 'Power', cost: 1, text: 'At the start of each turn, gain 3 Block.', ward: 3 },
  blazestorm: { id: 'blazestorm', name: 'Blaze Storm', kind: 'Attack', cost: 2, text: 'Deal 5 damage to ALL enemies twice.', damage: 5, hitsAll: true, hits: 2 },
  emberfeast: { id: 'emberfeast', name: 'Ember Feast', kind: 'Attack', cost: 1, text: 'Deal 5 damage. +3 more per Burn on the foe.', damage: 5, burnBonus: 3 },
};

export const STARTER_DECK_IDS = [
  'strike', 'strike', 'strike', 'strike', 'strike',
  'guard', 'guard', 'guard', 'guard', 'emberlash', 'kindling',
];

export function makeCardInstance(defId, upgraded) {
  const def = CARD_DEFS[defId];
  return { uid: 0, defId, upgraded: Boolean(upgraded) };
}

export function cardDisplayName(card) {
  const def = CARD_DEFS[card.defId];
  return card.upgraded ? def.name + '+' : def.name;
}

export function cardDisplayText(card) {
  const def = CARD_DEFS[card.defId];
  if (!card.upgraded) return def.text;
  return def.text + ' (Upgraded: stronger.)';
}

export function upgradedCardStats(card) {
  const def = CARD_DEFS[card.defId];
  const stats = { damage: def.damage || 0, block: def.block || 0, cost: def.cost, draw: def.draw || 0 };
  if (card.upgraded) {
    if (stats.damage) stats.damage += 3;
    if (stats.block) stats.block += 3;
    if (stats.draw) stats.draw += 1;
  }
  return stats;
}

export function isAttackCard(card) {
  return CARD_DEFS[card.defId].kind === 'Attack';
}

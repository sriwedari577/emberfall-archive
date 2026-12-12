// Enemy catalogue and telegraphed intents: each foe shows its next move before it acts.
export const ENEMY_DEFS = {
  dustmite: { id: 'dustmite', name: 'Dust Mite', art: '🪲', hp: 18, gold: 9, kind: 'normal' },
  inkimp: { id: 'inkimp', name: 'Ink Imp', art: '🦑', hp: 24, gold: 11, kind: 'normal' },
  shelfgolem: { id: 'shelfgolem', name: 'Shelf Golem', art: '🗿', hp: 34, gold: 14, kind: 'normal' },
  candlewraith: { id: 'candlewraith', name: 'Candle Wraith', art: '🕯️', hp: 26, gold: 13, kind: 'normal' },
  archivistshade: { id: 'archivistshade', name: 'Archivist Shade', art: '👻', hp: 48, gold: 26, kind: 'elite' },
  emberhound: { id: 'emberhound', name: 'Ember Hound', art: '🐺', hp: 30, gold: 15, kind: 'normal' },
  inkwarden: { id: 'inkwarden', name: 'THE INK WARDEN', art: '🧙', hp: 72, gold: 60, kind: 'boss' },
};

export function makeEnemy(defId) {
  const def = ENEMY_DEFS[defId];
  return {
    defId, name: def.name, art: def.art, maxHp: def.hp, hp: def.hp, gold: def.gold,
    block: 0, burn: 0, vulnerable: 0, weak: 0, strength: 0,
    intent: null, alive: true, kind: def.kind,
  };
}

export function rollIntent(enemy, rng, turnNumber) {
  const roll = rng();
  if (enemy.defId === 'shelfgolem') {
    enemy.intent = roll < 0.45 ? { type: 'block', amount: 10, label: '🛡️ Block 10' } : { type: 'attack', amount: 9, label: '⚔️ Attack 9' };
  } else if (enemy.defId === 'inkimp') {
    enemy.intent = roll < 0.5 ? { type: 'attack', amount: 7, label: '⚔️ Attack 7' } : { type: 'debuff', amount: 1, label: '💀 Weaken You' };
  } else if (enemy.defId === 'candlewraith') {
    enemy.intent = roll < 0.6 ? { type: 'attack', amount: 6, hits: 2, label: '⚔️ Attack 6 ×2' } : { type: 'buff', amount: 2, label: '🔥 +2 Strength' };
  } else if (enemy.defId === 'archivistshade') {
    enemy.intent = turnNumber % 3 === 0
      ? { type: 'buff', amount: 3, label: '🔥 +3 Strength' }
      : { type: 'attack', amount: 12, label: '⚔️ Attack 12' };
  } else if (enemy.defId === 'inkwarden') {
    if (turnNumber % 3 === 0) enemy.intent = { type: 'debuff', amount: 1, label: '💀 Weaken + Vulnerable' };
    else if (turnNumber % 3 === 2) enemy.intent = { type: 'attackBlock', amount: 10, block: 12, label: '⚔️ Attack 10 + Block 12' };
    else enemy.intent = { type: 'attack', amount: 14, label: '⚔️ Attack 14' };
  } else if (enemy.defId === 'emberhound') {
    enemy.intent = roll < 0.6 ? { type: 'attack', amount: 8, label: '⚔️ Attack 8' } : { type: 'attack', amount: 4, hits: 2, label: '⚔️ Attack 4 ×2' };
  } else {
    enemy.intent = roll < 0.6 ? { type: 'attack', amount: 5, label: '⚔️ Attack 5' } : { type: 'block', amount: 6, label: '🛡️ Block 6' };
  }
  return enemy.intent;
}

export function intentCssClass(intent) {
  if (!intent) return 'intent';
  if (intent.type === 'block') return 'intent block';
  if (intent.type === 'buff') return 'intent buff';
  if (intent.type === 'debuff') return 'intent debuff';
  return 'intent';
}

export function encounterForNode(nodeKind, rng) {
  if (nodeKind === 'boss') return ['inkwarden'];
  if (nodeKind === 'elite') return ['archivistshade', 'shelfgolem'];
  const pool = [
    ['dustmite', 'dustmite'],
    ['inkimp', 'dustmite'],
    ['shelfgolem'],
    ['candlewraith', 'inkimp'],
    ['emberhound', 'dustmite'],
    ['candlewraith', 'emberhound'],
  ];
  return pool[Math.floor(rng() * pool.length)].slice();
}

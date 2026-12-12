// Combat rules: playing cards, block, statuses, enemy turns and victory checks.
// Pure rules over plain state objects; rendering lives in render.js.
import { CARD_DEFS, upgradedCardStats } from './cards.js';
import { rollIntent } from './enemies.js';

export function startCombat(run, enemyIds, makeEnemy) {
  run.enemies = enemyIds.map((id) => makeEnemy(id));
  run.turn = 1;
  run.energy = run.maxEnergy;
  run.block = 0;
  run.strength = run.relics.includes('whetstone') ? 1 : 0;
  run.ward = 0;
  run.combatOver = false;
  run.piles.draw = run.piles.draw.concat(run.piles.discard, run.piles.hand);
  run.piles.hand = [];
  run.piles.discard = [];
  run.piles.draw = shuffleDraw(run.piles.draw, run.rng);
  drawAtTurnStart(run, 5);
  run.enemies.forEach((e) => rollIntent(e, run.rng, run.turn));
  if (run.relics.includes('sturdy')) run.block += 6;
}

function shuffleDraw(cards, rng) {
  const out = cards.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const t = out[i]; out[i] = out[j]; out[j] = t;
  }
  return out;
}

export function drawAtTurnStart(run, count) {
  for (let i = 0; i < count; i++) {
    if (run.piles.draw.length === 0) {
      if (run.piles.discard.length === 0) break;
      run.piles.draw = shuffleDraw(run.piles.discard, run.rng);
      run.piles.discard = [];
    }
    run.piles.hand.push(run.piles.draw.pop());
  }
}

export function damageToEnemy(run, enemy, rawAmount) {
  let amount = rawAmount + run.strength;
  if (enemy.vulnerable > 0) amount = Math.floor(amount * 1.5);
  // Weak belongs to the player: a weakened Archivist hits softer. It must
  // never soften hits the player takes — that would make a debuff a gift.
  if (run.weak > 0) amount = Math.floor(amount * 0.75);
  let remaining = amount;
  if (enemy.block > 0) {
    const absorbed = Math.min(enemy.block, remaining);
    enemy.block -= absorbed;
    remaining -= absorbed;
  }
  enemy.hp -= remaining;
  if (enemy.hp <= 0) { enemy.hp = 0; enemy.alive = false; }
  return amount;
}

export function damageToPlayer(run, rawAmount) {
  let amount = rawAmount;
  if (run.vulnerable > 0) amount = Math.floor(amount * 1.5);
  let remaining = amount;
  if (run.block > 0) {
    const absorbed = Math.min(run.block, remaining);
    run.block -= absorbed;
    remaining -= absorbed;
  }
  run.hp -= remaining;
  if (run.hp <= 0) { run.hp = 0; run.defeated = true; }
  return amount;
}

export function playCard(run, card, target) {
  const def = CARD_DEFS[card.defId];
  const stats = upgradedCardStats(card);
  const events = [];
  if (run.energy < stats.cost) return { ok: false, events, reason: 'Not enough energy.' };
  run.energy -= stats.cost;
  const handIndex = run.piles.hand.findIndex((c) => c.uid === card.uid);
  if (handIndex >= 0) run.piles.hand.splice(handIndex, 1);
  run.piles.discard.push(card);

  if (def.hitsAll) {
    const hits = def.hits || 1;
    for (let h = 0; h < hits; h++) {
      run.enemies.filter((e) => e.alive).forEach((e) => {
        const dealt = damageToEnemy(run, e, stats.damage);
        if (def.burn) e.burn += def.burn + (run.relics.includes('emberlens') ? 1 : 0);
        events.push({ type: 'damage', target: e, amount: dealt });
      });
    }
  } else if (stats.damage > 0) {
    const foe = target && target.alive ? target : run.enemies.find((e) => e.alive);
    if (foe) {
      let bonus = 0;
      if (def.burnBonus && foe.burn > 0) bonus = def.burnBonus * foe.burn;
      const hits = def.hits || 1;
      for (let h = 0; h < hits; h++) {
        const dealt = damageToEnemy(run, foe, stats.damage + bonus);
        events.push({ type: 'damage', target: foe, amount: dealt });
      }
      if (def.burn) foe.burn += def.burn + (run.relics.includes('emberlens') ? 1 : 0);
      if (def.vulnerable) foe.vulnerable += def.vulnerable;
      if (def.weak) foe.weak += def.weak;
    }
  }
  if (stats.block > 0) { run.block += stats.block; events.push({ type: 'block', amount: stats.block }); }
  if (def.strength) { run.strength += def.strength + (card.upgraded ? 1 : 0); events.push({ type: 'power', text: `+${def.strength} Strength` }); }
  if (def.ward) { run.ward += def.ward + (card.upgraded ? 1 : 0); events.push({ type: 'power', text: `Ward Sigil: +${def.ward} Block each turn` }); }
  if (def.draw) drawAtTurnStart(run, def.draw + (card.upgraded ? 1 : 0));
  if (def.energy) { run.energy += def.energy; events.push({ type: 'energy', amount: def.energy }); }
  if (def.heal) { run.hp = Math.min(run.maxHp, run.hp + def.heal); events.push({ type: 'heal', amount: def.heal }); }
  if (def.weak && !stats.damage) {
    const foe = target && target.alive ? target : run.enemies.find((e) => e.alive);
    if (foe) foe.weak += def.weak;
  }
  if (run.enemies.every((e) => !e.alive)) run.combatOver = true;
  return { ok: true, events };
}

export function applyBurnTicks(run) {
  const events = [];
  run.enemies.filter((e) => e.alive && e.burn > 0).forEach((e) => {
    e.hp -= e.burn;
    events.push({ type: 'burn', target: e, amount: e.burn });
    if (e.hp <= 0) { e.hp = 0; e.alive = false; }
  });
  if (run.enemies.every((e) => !e.alive)) run.combatOver = true;
  return events;
}

export function endPlayerTurn(run) {
  const events = [];
  // Statuses the player already carried into this turn end are the ones
  // that expire now; statuses the foes apply while acting below survive
  // exactly one full round — Vulnerable amplifies the next round's hits,
  // Weak softens the next round's attacks — instead of cancelling at once.
  const expiringWeak = run.weak;
  const expiringVulnerable = run.vulnerable;
  run.piles.discard.push(...run.piles.hand);
  run.piles.hand = [];
  // Old enemy Block expires as the foes act; Block gained by this turn's
  // intents then survives the player's next turn, as the badge promises.
  run.enemies.forEach((enemy) => { if (enemy.alive) enemy.block = 0; });
  run.enemies.filter((e) => e.alive).forEach((enemy) => {
    const intent = enemy.intent;
    if (!intent) return;
    if (intent.type === 'attack' || intent.type === 'attackBlock') {
      const hits = intent.hits || 1;
      for (let h = 0; h < hits; h++) {
        const dealt = damageToPlayer(run, intent.amount + enemy.strength);
        events.push({ type: 'enemyHit', target: enemy, amount: dealt });
      }
    }
    if (intent.type === 'attackBlock' || intent.type === 'block') {
      enemy.block += intent.block || intent.amount || 0;
      events.push({ type: 'enemyBlock', target: enemy, amount: enemy.block });
    }
    if (intent.type === 'buff') { enemy.strength += intent.amount; events.push({ type: 'enemyBuff', target: enemy, amount: intent.amount }); }
    if (intent.type === 'debuff') {
      run.weak += 1;
      if (enemy.defId === 'inkwarden') run.vulnerable = (run.vulnerable || 0) + 1;
      events.push({ type: 'enemyDebuff', target: enemy });
    }
  });
  events.push(...applyBurnTicks(run));
  if (run.defeated || run.combatOver) return events;
  run.turn += 1;
  run.block = 0;
  run.energy = run.maxEnergy;
  run.weak = Math.max(0, run.weak - expiringWeak);
  run.vulnerable = Math.max(0, run.vulnerable - expiringVulnerable);
  if (run.ward > 0) run.block += run.ward;
  run.enemies.forEach((e) => { if (e.alive) { if (e.vulnerable > 0) e.vulnerable -= 1; if (e.weak > 0) e.weak -= 1; } });
  drawAtTurnStart(run, 5);
  run.enemies.forEach((e) => rollIntent(e, run.rng, run.turn));
  return events;
}

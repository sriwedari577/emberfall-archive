// Deterministic screenshot staging: ?shot= puts the real game in a real state.
// start = poster combat, play = mid-combat with effects, map = branching map, end = victory.
import { newRun, assignUids } from './state.js';
import { startCombat, playCard } from './combat.js';
import { makeEnemy, rollIntent } from './enemies.js';
import { rewardCardChoices } from './rewards.js';

export function applyShotStaging(run, search) {
  const params = new URLSearchParams(search);
  const shot = params.get('shot');
  if (!shot) return run;
  const seed = run.seed;
  if (shot === 'map') {
    run.screen = 'map';
    run.caption = 'Choose your road: combat, elite, rest, shop or treasure — every road ends at the Ink Warden.';
    run.hp = 58;
    run.gold = 64;
    run.relics = ['lantern'];
    run.roomsCleared = 2;
    // Show the two cleared rooms as cleared, with the third column open,
    // and the two reward cards those rooms earned already in the deck,
    // so the map, the floor line and the deck count tell one story.
    run.map.columns[0][0].done = true;
    run.map.columns[1][0].done = true;
    run.map.column = 2;
    const earned = assignUids(['emberlash', 'focusflame'].map((defId) => ({ uid: 0, defId, upgraded: false })));
    run.deckCards.push(...earned);
    run.piles.draw.push(...earned);
    return run;
  }
  if (shot === 'end') {
    run.screen = 'victory';
    run.victory = true;
    run.hp = 31;
    run.gold = 214;
    run.kills = 11;
    run.roomsCleared = 5;
    run.relics = ['lantern', 'emberlens', 'whetstone'];
    // A five-room run earns five reward cards: the finished deck holds
    // the starter eleven plus those five, matching the run report.
    const earned = assignUids(['emberlash', 'tomeslam', 'focusflame', 'siphonpage', 'blazestorm'].map((defId) => ({ uid: 0, defId, upgraded: false })));
    run.deckCards.push(...earned);
    return run;
  }
  if (shot === 'reward') {
    run.screen = 'reward';
    run.rewardChoices = rewardCardChoices(run.rng);
    run.gold = 96;
    run.caption = 'Victory! Choose 1 of 3 cards to add to your deck — deckbuilding is the run.';
    return run;
  }
  // Combat staging for start / play.
  const staged = newRun(seed);
  Object.keys(staged).forEach((k) => { run[k] = staged[k]; });
  run.screen = 'combat';
  run.gold = 48;
  run.relics = ['lantern'];
  startCombat(run, ['candlewraith', 'inkimp', 'dustmite'], makeEnemy);
  run.enemies.forEach((e) => { e.goldReward = 12; });
  if (shot === 'start') {
    // Force the exact staged hand and the Candle Wraith's intent, so the
    // cover caption describes a hand and an intent that are really there:
    // a Guard to plan Block with, Strikes to hit with, and Attack 6 x2.
    run.piles.draw.push(...run.piles.hand);
    run.piles.hand = [];
    const stagedIds = ['guard', 'strike', 'emberlash', 'kindling', 'strike'];
    stagedIds.forEach((defId, i) => {
      const card = run.piles.draw.find((c) => c.defId === defId) || { uid: 800 + i, defId, upgraded: false };
      run.piles.draw.splice(run.piles.draw.indexOf(card), 1);
      card.uid = 800 + i;
      run.piles.hand.push(card);
    });
    run.enemies[0].intent = { type: 'attack', amount: 6, hits: 2, label: '⚔️ Attack 6 ×2' };
    run.caption = 'Strike the Candle Wraith for 6 — its intent is Attack 6 ×2, so play Guard for 5 Block before you End Turn. Click a card, then a foe.';
    run.floaters = [];
    return run;
  }
  if (shot === 'play') {
    // Force the exact staged hand so the caption describes real plays:
    // Strike + Guard + Ember Lash, played through the real rules below.
    run.piles.draw.push(...run.piles.hand);
    run.piles.hand = [];
    const stagedIds = ['strike', 'guard', 'emberlash', 'kindling', 'strike'];
    stagedIds.forEach((defId, i) => {
      const card = run.piles.draw.find((c) => c.defId === defId) || { uid: 900 + i, defId, upgraded: false };
      run.piles.draw.splice(run.piles.draw.indexOf(card), 1);
      card.uid = 900 + i;
      run.piles.hand.push(card);
    });
    const strike = run.piles.hand.find((c) => c.defId === 'strike');
    const guard = run.piles.hand.find((c) => c.defId === 'guard');
    const foe = run.enemies[0];
    if (strike) playCard(run, strike, foe);
    if (guard) playCard(run, guard, foe);
    const ember = run.piles.hand.find((c) => c.defId === 'emberlash');
    if (ember) playCard(run, ember, run.enemies[1]);
    run.enemies.forEach((e) => rollIntent(e, run.rng, run.turn));
    run.caption = 'Ember Lash hit the Ink Imp for 8 + 2 Burn (HP 16/24) — Block 5 is up and Energy is spent, but Kindling costs 0. Draw, then End Turn (Space).';
    run.floaters = [{ text: '-8', x: 560, y: 150 }, { text: 'BURN 2', x: 700, y: 150 }];
  }
  return run;
}

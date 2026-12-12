// Game glue: owns the run, wires clicks/keys to combat rules, and re-renders.
// Emberfall Archive — a roguelike deckbuilder: 3 energy, 5-card hands, telegraphed
// enemy intents, a branching map of rooms, deckbuilding rewards, and a boss run-end.
import { newRun, assignUids } from './state.js';
import { seedFromQuery } from './rng.js';
import { startCombat, playCard, endPlayerTurn } from './combat.js';
import { makeEnemy, encounterForNode } from './enemies.js';
import { advanceMap } from './map.js';
import { rewardCardChoices, applyPostCombatRewards, shopOffers, restHealAmount, RELICS } from './rewards.js';
import { renderApp, announceStatus } from './render.js';
import { bindKeyboard, bindFirstClickAudio } from './input.js';
import { applyShotStaging } from './staging.js';
import { ensureAudio, toggleMuted, playCardSound, playHitSound, playBlockSound, playGoldSound, playTurnSound, playVictorySound, playDefeatSound } from './audio.js';

const app = document.getElementById('app');
const seed = seedFromQuery(window.location.search);
const run = newRun(seed);
applyShotStaging(run, window.location.search);
window.__emberfallRun = run;

function refresh() {
  renderApp(app, run, actions);
  announceStatus(run);
}

function checkCombatEnd() {
  if (run.defeated) {
    run.screen = 'defeat';
    playDefeatSound();
    refresh();
    return true;
  }
  if (run.combatOver && run.enemies.every((e) => !e.alive)) {
    const wasBoss = run.currentNode && run.currentNode.kind === 'boss';
    run.kills += run.enemies.length;
    const gold = applyPostCombatRewards(run);
    run.roomsCleared += 1;
    if (wasBoss) {
      run.victory = true;
      run.screen = 'victory';
      playVictorySound();
      refresh();
      return true;
    }
    if (run.currentNode && run.currentNode.kind === 'elite' && run.relics.length < 4) {
      const missing = Object.keys(RELICS).filter((id) => !run.relics.includes(id));
      if (missing.length) {
        run.relics.push(missing[0]);
        run.eliteRelicNote = `Elite slain! A relic: ${RELICS[missing[0]].name}. `;
      }
    }
    run.rewardChoices = rewardCardChoices(run.rng);
    run.screen = 'reward';
    run.caption = `${run.eliteRelicNote || ''}Victory! +${gold} gold. Choose 1 of 3 cards to add to your deck.`;
    run.eliteRelicNote = '';
    playGoldSound();
    refresh();
    return true;
  }
  return false;
}

function playSelectedCard(card, target) {
  const result = playCard(run, card, target);
  if (!result.ok) {
    run.caption = result.reason || 'That card cannot be played.';
    refresh();
    return;
  }
  run.selectedUid = null;
  playCardSound();
  result.events.forEach((ev) => {
    if (ev.type === 'damage') playHitSound();
    if (ev.type === 'block') playBlockSound();
  });
  const foe = target;
  run.caption = cardTextForCaption(card, foe);
  if (!checkCombatEnd()) refresh();
}

function cardTextForCaption(card, foe) {
  const names = { strike: 'Strike hits', emberlash: 'Ember Lash scorches', tomeslam: 'Tome Slam crashes into', cinderfan: 'Cinder Fan sweeps', ashenmark: 'Ashen Mark brands', quilldart: 'Quill Darts pierce', phoenixrise: 'Phoenix Rise blazes through', siphonpage: 'Siphon Page drains', wildspark: 'Wild Spark zaps', blazestorm: 'Blaze Storm engulfs', emberfeast: 'Ember Feast devours' };
  if (card.defId === 'guard' || card.defId === 'lanternward' || card.defId === 'smokeveil') return 'Block up — the next enemy hit lands on Block first. End Turn when ready.';
  if (card.defId === 'kindling' || card.defId === 'rekindle') return 'Cards drawn, options open. Play what the intents demand, then End Turn.';
  if (card.defId === 'focusflame' || card.defId === 'wardsigil') return 'A power takes hold — every later attack and turn is stronger. Press on.';
  const verb = names[card.defId] || 'The card strikes';
  return `${verb} ${foe ? foe.name : 'the foe'} — check its intent badge, then decide: more damage, or Block before you End Turn?`;
}

const actions = {
  onStart() {
    run.screen = 'map';
    run.caption = 'Choose your first room. Combat earns gold and a new card; treasure and rest make later fights winnable.';
    refresh();
  },
  onRestart() {
    const fresh = newRun(seed + run.roomsCleared + 1);
    Object.keys(fresh).forEach((k) => { run[k] = fresh[k]; });
    run.screen = 'map';
    run.caption = 'A new run, a new map, a new deck to build. Choose your first room.';
    refresh();
  },
  onMute() { toggleMuted(); refresh(); },
  onDeselect() { run.selectedUid = null; refresh(); },
  onMapNode(node) {
    const entered = advanceMap(run.map, node.id);
    if (!entered) return;
    run.currentNode = entered;
    run.floaters = [];
    if (entered.kind === 'rest') {
      run.screen = 'rest';
      run.caption = 'Rest site: heal 30% of max HP, or upgrade one card forever. Choose one, then move on.';
    } else if (entered.kind === 'shop') {
      run.shop = shopOffers(run.rng);
      run.screen = 'shop';
      run.caption = 'The Margin Shop: buy cards, a relic, or remove a weak card from your deck.';
    } else if (entered.kind === 'treasure') {
      run.gold += 55;
      const missing = Object.keys(RELICS).filter((id) => !run.relics.includes(id));
      if (missing.length) run.relics.push(missing[0]);
      run.roomsCleared += 1;
      playGoldSound();
      run.screen = 'map';
      run.caption = `Treasure! +55 gold${missing.length ? ` and a relic: ${RELICS[missing[0]].name}` : ''}. Choose the next room.`;
    } else {
      const ids = encounterForNode(entered.kind, run.rng);
      startCombat(run, ids, makeEnemy);
      run.enemies.forEach((e) => { e.goldReward = entered.kind === 'elite' ? 26 : 12; });
      run.screen = 'combat';
      run.caption = entered.kind === 'boss'
        ? 'THE INK WARDEN — the final room. Read every intent. Your whole deck was built for this fight.'
        : 'A fight! Read each intent badge, play cards, End Turn. Win to earn gold and a new card.';
    }
    refresh();
  },
  onCardClick(card) {
    if (run.screen !== 'combat') return;
    if (run.selectedUid === card.uid) { run.selectedUid = null; refresh(); return; }
    run.selectedUid = card.uid;
    const defKind = card.defId;
    const noTarget = ['guard', 'lanternward', 'kindling', 'rekindle', 'focusflame', 'wardsigil', 'smokeveil'].includes(defKind);
    if (noTarget) {
      playSelectedCard(card, null);
      return;
    }
    run.caption = 'Card chosen — now click a foe to hit it.';
    refresh();
  },
  onCardKey(card) {
    if (card.defId === 'guard' || card.defId === 'lanternward') { playSelectedCard(card, null); return; }
    const foe = run.enemies.find((e) => e.alive);
    playSelectedCard(card, foe);
  },
  onEnemyClick(enemy) {
    if (run.screen !== 'combat' || !enemy.alive) return;
    if (run.selectedUid === null) {
      run.caption = `${enemy.name}: intent ${enemy.intent ? enemy.intent.label : '—'}. Click a card first, then this foe.`;
      refresh();
      return;
    }
    const card = run.piles.hand.find((c) => c.uid === run.selectedUid);
    if (!card) { run.selectedUid = null; refresh(); return; }
    playSelectedCard(card, enemy);
  },
  onEndTurn() {
    if (run.screen !== 'combat') return;
    playTurnSound();
    const events = endPlayerTurn(run);
    events.forEach((ev) => { if (ev.type === 'enemyHit') playHitSound(); });
    run.selectedUid = null;
    run.floaters = [];
    run.caption = `Turn ${run.turn}: ${run.energy} Energy, fresh hand of 5. Read the new intents before you play.`;
    if (!checkCombatEnd()) refresh();
  },
  onRewardPick(defId) {
    const card = { uid: 0, defId, upgraded: false };
    assignUids([card]);
    run.deckCards.push(card);
    run.piles.draw.push(card);
    run.screen = 'map';
    run.caption = `Added to your deck. ${run.deckCards.length} cards now. Choose the next room — the boss is closer.`;
    refresh();
  },
  onRewardSkip() {
    run.screen = 'map';
    run.caption = 'Deck unchanged. Choose the next room.';
    refresh();
  },
  onShopBuyCard(offer) {
    if (run.gold < offer.price) { run.caption = 'Not enough gold for that card.'; refresh(); return; }
    run.gold -= offer.price;
    const card = { uid: 0, defId: offer.defId, upgraded: false };
    assignUids([card]);
    run.deckCards.push(card);
    playGoldSound();
    run.caption = 'Bought! It joins your deck for the next fight.';
    refresh();
  },
  onShopBuyRelic(offer) {
    if (run.gold < offer.price) { run.caption = 'Not enough gold for that relic.'; refresh(); return; }
    if (run.relics.includes(offer.defId)) { run.caption = 'You already carry that relic.'; refresh(); return; }
    run.gold -= offer.price;
    run.relics.push(offer.defId);
    playGoldSound();
    run.caption = `${RELICS[offer.defId].name} acquired: ${RELICS[offer.defId].text}`;
    refresh();
  },
  onShopRemove() {
    if (run.gold < run.shop.removePrice) { run.caption = 'Not enough gold to remove a card.'; refresh(); return; }
    const removable = run.deckCards.find((c) => c.defId === 'strike' || c.defId === 'guard');
    if (!removable) { run.caption = 'No basic card left to remove.'; refresh(); return; }
    run.gold -= run.shop.removePrice;
    run.deckCards.splice(run.deckCards.indexOf(removable), 1);
    run.caption = 'A basic card leaves the deck — your best cards come up more often.';
    refresh();
  },
  onLeaveShop() { run.screen = 'map'; run.caption = 'Back on the stair. Choose the next room.'; refresh(); },
  onRestHeal() {
    run.hp = Math.min(run.maxHp, run.hp + restHealAmount(run));
    run.screen = 'map';
    run.caption = `Rested: HP ${run.hp}/${run.maxHp}. Choose the next room.`;
    refresh();
  },
  onRestUpgrade() {
    const target = run.deckCards.find((c) => !c.upgraded);
    if (!target) { run.caption = 'Every card is already upgraded.'; refresh(); return; }
    target.upgraded = true;
    run.screen = 'map';
    run.caption = 'A card is upgraded forever — stronger every time you draw it. Choose the next room.';
    refresh();
  },
  onLeaveRest() { run.screen = 'map'; run.caption = 'You leave the hearth. Choose the next room.'; refresh(); },
};

bindKeyboard(run, actions);
bindFirstClickAudio(ensureAudio);
refresh();

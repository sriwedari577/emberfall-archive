// Rendering: builds the DOM for every screen from the run state. No canvas art;
// big DOM cards, enemy intent badges and the map are what stay legible when shrunk.
import { CARD_DEFS, cardDisplayName, cardDisplayText, upgradedCardStats } from './cards.js';
import { intentCssClass } from './enemies.js';
import { RELICS } from './rewards.js';
import { availableNodes, mapProgressText } from './map.js';
import { isMuted } from './audio.js';

export function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

export function renderTopbar(app, run, onMute) {
  const bar = el('div', 'topbar');
  bar.appendChild(el('span', 'title', '🔥 EMBERFALL ARCHIVE'));
  bar.appendChild(el('span', 'pill', ''));
  const hp = bar.lastChild;
  hp.innerHTML = `❤️ HP <b>${run.hp}/${run.maxHp}</b>` + (run.block > 0 ? ` &nbsp;🛡️ Block <b>${run.block}</b>` : '');
  const gold = el('span', 'pill');
  gold.innerHTML = `💰 Gold <b>${run.gold}</b>`;
  bar.appendChild(gold);
  const deck = el('span', 'pill');
  deck.innerHTML = `🂡 Deck <b>${run.deckCards.length}</b> cards`;
  bar.appendChild(deck);
  const relic = el('span', 'pill relicrow', 'Relics: ' + (run.relics.length ? run.relics.map((id) => RELICS[id].name).join(' · ') : 'none yet'));
  bar.appendChild(relic);
  const mute = el('button', 'pill', isMuted() ? 'Sound: OFF' : 'Sound: ON');
  mute.addEventListener('click', onMute);
  bar.appendChild(mute);
  app.appendChild(bar);
  return bar;
}

export function renderCaption(app, run) {
  const cap = el('div', 'caption');
  cap.innerHTML = '';
  const strong = document.createElement('b');
  strong.textContent = '▶ ';
  cap.appendChild(strong);
  cap.appendChild(document.createTextNode(run.caption));
  app.appendChild(cap);
  return cap;
}

export function renderEnemies(app, run, onEnemyClick) {
  const row = el('div', 'enemies');
  run.enemies.forEach((enemy) => {
    const box = el('div', 'enemy' + (enemy.alive ? '' : ' dead') + (run.targetUid === enemy.uid ? ' targeted' : ''));
    box.dataset.enemyId = enemy.defId;
    const intent = el('div', intentCssClass(enemy.intent), enemy.alive && enemy.intent ? enemy.intent.label : '💀 Defeated');
    box.appendChild(intent);
    box.appendChild(el('div', 'art', enemy.art));
    box.appendChild(el('div', 'ename', enemy.name));
    const hpbar = el('div', 'hpbar');
    const fill = el('div', 'hpfill');
    fill.style.width = Math.max(0, (enemy.hp / enemy.maxHp) * 100) + '%';
    hpbar.appendChild(fill);
    box.appendChild(hpbar);
    box.appendChild(el('div', 'hptext', `HP ${enemy.hp}/${enemy.maxHp}` + (enemy.block > 0 ? `  🛡️ ${enemy.block}` : '')));
    const statuses = [];
    if (enemy.burn) statuses.push(`🔥 Burn ${enemy.burn}`);
    if (enemy.vulnerable) statuses.push(`💥 Vulnerable ${enemy.vulnerable}`);
    if (enemy.weak) statuses.push(`🕸️ Weak ${enemy.weak}`);
    if (enemy.strength) statuses.push(`💪 Str ${enemy.strength}`);
    box.appendChild(el('div', 'statusrow', statuses.join('  ·  ')));
    box.addEventListener('click', () => onEnemyClick(enemy));
    row.appendChild(box);
  });
  app.appendChild(row);
  return row;
}

export function renderCardElement(card, index, callbacks) {
  const def = CARD_DEFS[card.defId];
  const stats = upgradedCardStats(card);
  const cardEl = el('div', 'card' + (card.upgraded ? ' upgraded' : ''));
  cardEl.dataset.cardUid = String(card.uid);
  const cost = el('div', 'cost', String(stats.cost));
  cardEl.appendChild(cost);
  cardEl.appendChild(el('div', 'cname', cardDisplayName(card)));
  cardEl.appendChild(el('div', 'ctype', def.kind.toUpperCase()));
  cardEl.appendChild(el('div', 'ctext', cardDisplayText(card)));
  cardEl.appendChild(el('div', 'ckey', `[${index + 1}]`));
  if (callbacks) cardEl.addEventListener('click', () => callbacks.onCardClick(card));
  return cardEl;
}

export function renderCombatScreen(app, run, callbacks) {
  const screen = el('div', 'screen');
  app.appendChild(screen);
  renderTopbar(screen, run, callbacks.onMute);
  const energyPill = el('div', 'pill');
  energyPill.innerHTML = `⚡ ENERGY <span class="energyBig">${run.energy}/${run.maxEnergy}</span> &nbsp; Turn ${run.turn} &nbsp; ${mapProgressText(run.map)}`;
  screen.appendChild(energyPill);
  renderCaption(screen, run);
  renderEnemies(screen, run, callbacks.onEnemyClick);
  const mid = el('div', 'midrow');
  screen.appendChild(mid);
  const panel = el('div', 'playerPanel');
  panel.appendChild(el('div', 'who', '📖 The Archivist'));
  const hpbar = el('div', 'hpbar');
  const fill = el('div', 'hpfill');
  fill.style.width = Math.max(0, (run.hp / run.maxHp) * 100) + '%';
  hpbar.appendChild(fill);
  panel.appendChild(hpbar);
  panel.appendChild(el('div', '', `HP ${run.hp} / ${run.maxHp}`));
  panel.appendChild(el('div', '', `🛡️ Block ${run.block}   💪 Strength ${run.strength}`));
  const statusBits = [];
  if (run.weak > 0) statusBits.push(`🕸️ Weak ${run.weak}`);
  if (run.vulnerable > 0) statusBits.push(`💥 Vulnerable ${run.vulnerable}`);
  panel.appendChild(el('div', '', statusBits.join('   ') || 'No debuffs — clean slate.'));
  panel.appendChild(el('div', 'logline', run.log));
  mid.appendChild(panel);
  const handzone = el('div', 'handzone');
  handzone.appendChild(el('div', 'handlabel', `YOUR HAND — click a card, then click a foe  •  Keys 1–7 play cards  •  Space / E ends turn`));
  const hand = el('div', 'hand');
  run.piles.hand.forEach((card, i) => {
    const cardEl = renderCardElement(card, i, callbacks);
    if (card.uid === run.selectedUid) cardEl.classList.add('selected');
    if (upgradedCardStats(card).cost > run.energy) cardEl.classList.add('unplayable');
    hand.appendChild(cardEl);
  });
  if (run.piles.hand.length === 0) hand.appendChild(el('div', 'handlabel', 'Hand empty — end your turn to draw.'));
  handzone.appendChild(hand);
  mid.appendChild(handzone);
  const side = el('div', 'sidecol');
  const drawBox = el('div', 'pilebox');
  drawBox.innerHTML = `Draw pile<b>${run.piles.draw.length}</b>`;
  side.appendChild(drawBox);
  const discBox = el('div', 'pilebox');
  discBox.innerHTML = `Discard pile<b>${run.piles.discard.length}</b>`;
  side.appendChild(discBox);
  const endBtn = el('button', 'endturn', 'END TURN ⏎');
  endBtn.addEventListener('click', callbacks.onEndTurn);
  side.appendChild(endBtn);
  mid.appendChild(side);
  run.floaters.forEach((f) => {
    const floater = el('div', 'floatnum', f.text);
    floater.style.left = f.x + 'px';
    floater.style.top = f.y + 'px';
    screen.appendChild(floater);
  });
  return screen;
}

export function renderMapScreen(app, run, callbacks) {
  const screen = el('div', 'screen');
  app.appendChild(screen);
  renderTopbar(screen, run, callbacks.onMute);
  screen.appendChild(el('h2', 'screentitle', '🗺️ THE BURNING STAIR — Choose Your Next Room'));
  renderCaption(screen, run);
  screen.appendChild(el('div', 'hint', mapProgressText(run.map) + '  •  Each column is one room. The boss waits at the top.'));
  const grid = el('div', 'mapgrid');
  run.map.columns.forEach((column, colIndex) => {
    const col = el('div', 'mapcol');
    column.forEach((node) => {
      const isAvailable = colIndex === run.map.column;
      const nodeEl = el('button', 'mapnode' + (isAvailable ? ' available' : '') + (node.done ? ' done' : '') + (node.kind === 'boss' ? ' boss' : ''));
      nodeEl.innerHTML = '';
      nodeEl.appendChild(el('div', 'micon', node.icon));
      nodeEl.appendChild(el('div', '', node.label));
      nodeEl.appendChild(el('div', '', node.done ? '✓ Cleared' : (isAvailable ? '▶ ENTER' : 'ahead')));
      if (isAvailable) nodeEl.addEventListener('click', () => callbacks.onMapNode(node));
      col.appendChild(nodeEl);
    });
    grid.appendChild(col);
  });
  screen.appendChild(grid);
  screen.appendChild(el('div', 'hint', 'Combat earns gold and a new card · Elites drop relics · Rest heals or upgrades · Shops sell cards and relics · Treasure gives gold and a relic.'));
  return screen;
}

export function renderRewardScreen(app, run, callbacks) {
  const screen = el('div', 'screen');
  app.appendChild(screen);
  renderTopbar(screen, run, callbacks.onMute);
  screen.appendChild(el('h2', 'screentitle', '🏆 Victory! Choose 1 of 3 Cards'));
  renderCaption(screen, run);
  const row = el('div', 'choicerow');
  run.rewardChoices.forEach((defId) => {
    const card = { uid: 0, defId, upgraded: false };
    const cardEl = renderCardElement(card, 0, null);
    cardEl.addEventListener('click', () => callbacks.onRewardPick(defId));
    row.appendChild(cardEl);
  });
  const skip = el('button', 'bigbtn', 'Skip — keep my deck');
  skip.addEventListener('click', callbacks.onRewardSkip);
  row.appendChild(skip);
  screen.appendChild(row);
  screen.appendChild(el('div', 'hint', 'Deckbuilding: every card you add shapes every later fight. Synergies: Burn + Ember Feast, Vulnerable + Tome Slam, Draw + Rekindle.'));
  return screen;
}

export function renderTitleScreen(app, run, callbacks) {
  const screen = el('div', 'screen');
  app.appendChild(screen);
  screen.appendChild(el('div', 'bigtitle', '🔥 EMBERFALL ARCHIVE 🔥'));
  screen.appendChild(el('div', 'subtitle', 'Build a deck. Climb the burning library. Slay the Ink Warden.'));
  const rules = el('div', 'rulesbox');
  rules.innerHTML = '<b>HOW TO PLAY:</b> Each turn you get <b>3 Energy</b> and draw <b>5 cards</b>. Click a card, then click a foe. ' +
    'Enemies show their <b>intent</b> — attack, block, buff or debuff — before they act, so plan Block and Weak around it. ' +
    'After each fight, choose <b>1 of 3 cards</b> to grow your deck. Climb the <b>branching map</b>: combat, elites, rest sites, shops and treasure, ' +
    'until the <b>boss</b> at the top. <b>Mouse + keyboard:</b> click cards/foes, keys 1–7 play cards, Space/E ends turn.';
  const center = el('div', 'centercol');
  center.appendChild(rules);
  const start = el('button', 'bigbtn', '▶ BEGIN THE CLIMB');
  start.addEventListener('click', callbacks.onStart);
  center.appendChild(start);
  center.appendChild(el('div', 'hint', 'An original game: lanterns, ink and ash. No network, no downloads — synthesized sound only.'));
  screen.appendChild(center);
  return screen;
}

export function renderEndScreen(app, run, callbacks) {
  const screen = el('div', 'screen');
  app.appendChild(screen);
  renderTopbar(screen, run, callbacks.onMute);
  const won = run.victory;
  screen.appendChild(el('div', 'bigtitle', won ? '👑 THE ARCHIVE IS SAVED!' : '📕 THE ARCHIVE BURNS…'));
  screen.appendChild(el('div', 'subtitle', won
    ? 'The Ink Warden falls. Your deck — every card you chose — did it.'
    : 'The Archivist falls, but the library remembers. Try a new run: new draws, new map, new deck.'));
  const stats = el('div', 'rulesbox');
  stats.innerHTML = `<b>Run report:</b> Rooms cleared <b>${run.roomsCleared}</b> · Foes defeated <b>${run.kills}</b> · Gold <b>${run.gold}</b> · Deck <b>${run.deckCards.length}</b> cards · Relics <b>${run.relics.map((id) => RELICS[id].name).join(', ') || 'none'}</b>`;
  const center = el('div', 'centercol');
  center.appendChild(stats);
  const deckBox = el('div', 'rulesbox deckrecap');
  deckBox.innerHTML = '';
  const deckTitle = document.createElement('b');
  deckTitle.textContent = 'The deck that finished the run: ';
  deckBox.appendChild(deckTitle);
  deckBox.appendChild(document.createTextNode(run.deckCards.map((c) => cardDisplayName(c)).join(' · ') || 'No cards.'));
  const relicLine = document.createElement('div');
  relicLine.textContent = run.relics.length
    ? 'Relics carried: ' + run.relics.map((id) => `${RELICS[id].name} — ${RELICS[id].text}`).join(' · ')
    : 'No relics carried — elites and treasure drop them on the next climb.';
  deckBox.appendChild(relicLine);
  center.appendChild(deckBox);
  const again = el('button', 'bigbtn', won ? '▶ NEW RUN' : '▶ TRY AGAIN');
  again.addEventListener('click', callbacks.onRestart);
  center.appendChild(again);
  screen.appendChild(center);
  return screen;
}

export function renderShopScreen(app, run, callbacks) {
  const screen = el('div', 'screen');
  app.appendChild(screen);
  renderTopbar(screen, run, callbacks.onMute);
  screen.appendChild(el('h2', 'screentitle', '🛒 The Margin Shop — spend gold, leave stronger'));
  renderCaption(screen, run);
  const row = el('div', 'shoprow');
  run.shop.cards.forEach((offer) => {
    const item = el('div', 'shopitem');
    const card = { uid: 0, defId: offer.defId, upgraded: false };
    item.appendChild(renderCardElement(card, 0, null));
    const buy = el('button', 'bigbtn', `Buy — ${offer.price} gold`);
    buy.style.fontSize = '18px';
    buy.addEventListener('click', () => callbacks.onShopBuyCard(offer));
    item.appendChild(buy);
    row.appendChild(item);
  });
  const relicItem = el('div', 'shopitem');
  const relic = RELICS[run.shop.relic.defId];
  relicItem.innerHTML = '';
  relicItem.appendChild(el('div', 'micon', '✨'));
  relicItem.appendChild(el('div', '', relic.name));
  relicItem.appendChild(el('div', '', relic.text));
  const buyRelic = el('button', 'bigbtn', `Buy relic — ${run.shop.relic.price} gold`);
  buyRelic.style.fontSize = '18px';
  buyRelic.addEventListener('click', () => callbacks.onShopBuyRelic(run.shop.relic));
  relicItem.appendChild(buyRelic);
  row.appendChild(relicItem);
  const removeItem = el('div', 'shopitem');
  removeItem.appendChild(el('div', 'micon', '✂️'));
  removeItem.appendChild(el('div', '', 'Remove a card from your deck'));
  removeItem.appendChild(el('div', '', 'Thin the deck. Draw your best cards more often.'));
  const removeBtn = el('button', 'bigbtn', `Remove — ${run.shop.removePrice} gold`);
  removeBtn.style.fontSize = '18px';
  removeBtn.addEventListener('click', callbacks.onShopRemove);
  removeItem.appendChild(removeBtn);
  row.appendChild(removeItem);
  screen.appendChild(row);
  const leave = el('button', 'bigbtn', 'Leave shop → Map');
  leave.addEventListener('click', callbacks.onLeaveShop);
  const center = el('div', 'centercol');
  center.appendChild(leave);
  screen.appendChild(center);
  return screen;
}

export function renderRestScreen(app, run, callbacks) {
  const screen = el('div', 'screen');
  app.appendChild(screen);
  renderTopbar(screen, run, callbacks.onMute);
  screen.appendChild(el('h2', 'screentitle', '🔥 Rest Site — catch your breath by the hearth'));
  renderCaption(screen, run);
  const row = el('div', 'restrow');
  const heal = el('button', 'bigbtn', `Rest — heal ${Math.floor(run.maxHp * 0.3)} HP`);
  heal.addEventListener('click', callbacks.onRestHeal);
  row.appendChild(heal);
  const upgrade = el('button', 'bigbtn', 'Upgrade a card (stronger forever)');
  upgrade.addEventListener('click', callbacks.onRestUpgrade);
  row.appendChild(upgrade);
  screen.appendChild(row);
  screen.appendChild(el('div', 'hint', 'Upgrading: pick the card you play most — Strike+ and Guard+ carry whole runs.'));
  const upgradeList = el('div', 'choicerow');
  run.deckCards.filter((c) => !c.upgraded).slice(0, 6).forEach((card) => {
    upgradeList.appendChild(renderCardElement(card, 0, null));
  });
  screen.appendChild(upgradeList);
  const leave = el('button', 'bigbtn', 'Leave → Map');
  leave.addEventListener('click', callbacks.onLeaveRest);
  const center = el('div', 'centercol');
  center.appendChild(leave);
  screen.appendChild(center);
  return screen;
}

export function renderApp(app, run, callbacks) {
  app.innerHTML = '';
  if (run.screen === 'combat') return renderCombatScreen(app, run, callbacks);
  if (run.screen === 'map') return renderMapScreen(app, run, callbacks);
  if (run.screen === 'reward') return renderRewardScreen(app, run, callbacks);
  if (run.screen === 'shop') return renderShopScreen(app, run, callbacks);
  if (run.screen === 'rest') return renderRestScreen(app, run, callbacks);
  if (run.screen === 'victory' || run.screen === 'defeat') return renderEndScreen(app, run, callbacks);
  return renderTitleScreen(app, run, callbacks);
}

export function announceStatus(run) {
  const status = document.getElementById('status');
  if (status) status.textContent = `${run.caption} HP ${run.hp} of ${run.maxHp}. Energy ${run.energy}.`;
}

// Keyboard input: number keys play hand cards, Space/E ends the turn, M mutes.
export function bindKeyboard(run, actions) {
  document.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key;
    if (key === 'm' || key === 'M') { actions.onMute(); return; }
    if (key === 'Escape' && actions.onDeselect) { actions.onDeselect(); return; }
    if (run.screen !== 'combat') {
      if (key === 'Enter' && run.screen === 'title') actions.onStart();
      return;
    }
    if (key === ' ' || key === 'e' || key === 'E') {
      event.preventDefault();
      actions.onEndTurn();
      return;
    }
    const num = Number(key);
    if (num >= 1 && num <= 7) {
      const card = run.piles.hand[num - 1];
      if (card) actions.onCardKey(card);
    }
  });
}

export function bindFirstClickAudio(ensureAudio) {
  document.addEventListener('pointerdown', () => ensureAudio(), { once: true });
}

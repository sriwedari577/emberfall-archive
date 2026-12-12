// Branching map: four floors of rooms plus a boss at the top of the tower.
// Each column offers 3 rooms; the player picks one per column, then climbs.
export const NODE_KINDS = ['combat', 'elite', 'rest', 'shop', 'treasure'];

export function makeMap(rng) {
  const columns = [];
  const floorKinds = [
    ['combat', 'combat', 'treasure'],
    ['combat', 'elite', 'rest'],
    ['combat', 'shop', 'combat'],
    ['elite', 'rest', 'shop'],
  ];
  floorKinds.forEach((kinds, colIndex) => {
    const nodes = kinds.map((kind, rowIndex) => ({
      id: `c${colIndex}r${rowIndex}`,
      column: colIndex, row: rowIndex, kind,
      icon: nodeIcon(kind), label: nodeLabel(kind), done: false,
    }));
    columns.push(nodes);
  });
  columns.push([{ id: 'boss', column: 4, row: 1, kind: 'boss', icon: '👑', label: 'INK WARDEN — BOSS', done: false }]);
  return { columns, column: 0, bossDefeated: false };
}

export function nodeIcon(kind) {
  if (kind === 'combat') return '⚔️';
  if (kind === 'elite') return '💀';
  if (kind === 'rest') return '🔥';
  if (kind === 'shop') return '🛒';
  if (kind === 'treasure') return '💎';
  return '👑';
}

export function nodeLabel(kind) {
  if (kind === 'combat') return 'Combat';
  if (kind === 'elite') return 'Elite';
  if (kind === 'rest') return 'Rest Site';
  if (kind === 'shop') return 'Shop';
  if (kind === 'treasure') return 'Treasure';
  return 'Boss';
}

export function availableNodes(map) {
  if (map.column >= map.columns.length) return [];
  return map.columns[map.column];
}

export function advanceMap(map, nodeId) {
  const node = map.columns.flat().find((n) => n.id === nodeId);
  if (!node) return null;
  node.done = true;
  map.column += 1;
  return node;
}

export function mapProgressText(map) {
  if (map.column >= map.columns.length - 1) return 'Final floor — the Ink Warden waits at the top of the stair.';
  return `Floor ${Math.min(map.column + 1, 5)} of 5 — the road ahead ends at the Ink Warden.`;
}

// Seeded reef-maze generation: recursive backtracker, braided loops,
// dead-end pearls, tide gates on chokepoints and patrolling currents.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const key = (x, y) => x + "," + y;
export const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function generateMaze(level) {
  const { cols, rows } = level;
  const rng = makeRng(level.seed);
  const walls = new Set();
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) walls.add(key(x, y));
  const stack = [[1, 1]];
  walls.delete(key(1, 1));
  while (stack.length) {
    const [cx, cy] = stack[stack.length - 1];
    const options = DIRS
      .map(([dx, dy]) => [cx + dx * 2, cy + dy * 2, cx + dx, cy + dy])
      .filter(([nx, ny]) => nx > 0 && ny > 0 && nx < cols - 1 && ny < rows - 1 && walls.has(key(nx, ny)));
    if (!options.length) { stack.pop(); continue; }
    const [nx, ny, mx, my] = options[Math.floor(rng() * options.length)];
    walls.delete(key(mx, my));
    walls.delete(key(nx, ny));
    stack.push([nx, ny]);
  }
  // Braid: knock extra loops so tide gates can reroute instead of trapping.
  let braided = 0;
  for (let y = 2; y < rows - 2 && braided < cols; y++) {
    for (let x = 2; x < cols - 2 && braided < cols; x++) {
      if (!walls.has(key(x, y))) continue;
      const horiz = !walls.has(key(x - 1, y)) && !walls.has(key(x + 1, y));
      const vert = !walls.has(key(x, y - 1)) && !walls.has(key(x, y + 1));
      if ((horiz || vert) && rng() < 0.16) { walls.delete(key(x, y)); braided++; }
    }
  }
  const start = { x: 1, y: 1 };
  const exit = { x: cols - 2, y: rows - 2 };
  walls.delete(key(exit.x, exit.y));
  const open = [];
  for (let y = 1; y < rows - 1; y++)
    for (let x = 1; x < cols - 1; x++)
      if (!walls.has(key(x, y))) open.push({ x, y });
  const degree = (c) => DIRS.filter(([dx, dy]) => !walls.has(key(c.x + dx, c.y + dy))).length;
  const far = (c) => Math.abs(c.x - start.x) + Math.abs(c.y - start.y);
  const deadEnds = open
    .filter((c) => degree(c) === 1 && far(c) > 6 && !(c.x === exit.x && c.y === exit.y))
    .sort((a, b) => far(b) - far(a));
  const pearls = [];
  for (const c of deadEnds) {
    if (pearls.length >= level.pearls) break;
    if (pearls.some((p) => Math.abs(p.x - c.x) + Math.abs(p.y - c.y) < 5)) continue;
    pearls.push({ x: c.x, y: c.y, taken: false });
  }
  for (const c of open.slice().sort((a, b) => far(b) - far(a))) {
    if (pearls.length >= level.pearls) break;
    if (far(c) < 8 || (c.x === exit.x && c.y === exit.y)) continue;
    if (pearls.some((p) => Math.abs(p.x - c.x) + Math.abs(p.y - c.y) < 4)) continue;
    pearls.push({ x: c.x, y: c.y, taken: false });
  }
  const junctions = open
    .filter((c) => degree(c) >= 3 && far(c) > 7 && !(c.x === exit.x && c.y === exit.y))
    .filter((c) => !pearls.some((p) => p.x === c.x && p.y === c.y));
  const gates = [];
  for (let i = 0; i < junctions.length && gates.length < level.gates; i += 2) {
    const c = junctions[Math.floor(rng() * junctions.length)];
    if (gates.some((g) => Math.abs(g.x - c.x) + Math.abs(g.y - c.y) < 6)) continue;
    gates.push({ x: c.x, y: c.y, closed: gates.length % 2 === 0 });
  }
  const currents = [];
  const patrolSpots = open.filter((c) => degree(c) >= 2 && far(c) > 10);
  for (let i = 0; i < level.currents && patrolSpots.length; i++) {
    const c = patrolSpots[Math.floor(rng() * patrolSpots.length)];
    currents.push({ x: c.x, y: c.y, homeX: c.x, homeY: c.y, phase: i * 3, dir: i % 2 ? 1 : -1 });
  }
  return { cols, rows, walls, start, exit, pearls, gates, currents, open };
}

export function findPath(maze, from, to, blocked) {
  const prev = new Map([[key(from.x, from.y), null]]);
  const queue = [from];
  while (queue.length) {
    const cur = queue.shift();
    if (cur.x === to.x && cur.y === to.y) break;
    for (const [dx, dy] of DIRS) {
      const nx = cur.x + dx, ny = cur.y + dy, k = key(nx, ny);
      if (prev.has(k) || maze.walls.has(k) || (blocked && blocked.has(k))) continue;
      prev.set(k, cur);
      queue.push({ x: nx, y: ny });
    }
  }
  if (!prev.has(key(to.x, to.y))) return null;
  const path = [];
  let cur = to;
  while (cur) { path.unshift(cur); cur = prev.get(key(cur.x, cur.y)); }
  return path;
}
export function nearestPearl(maze, from) {
  let best = null, bestLen = Infinity;
  for (const p of maze.pearls) {
    if (p.taken) continue;
    const path = findPath(maze, from, p, null);
    if (path && path.length < bestLen) { best = p; bestLen = path.length; }
  }
  return best ? { pearl: best, steps: bestLen - 1 } : null;
}

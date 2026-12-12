// Tideglass Cartographer III — rules, scoring, levels, input, shot staging.
// Chart 4 reef mazes: 36 pearls open each golden EXIT conch, 18 tide gates
// flip every 12 steps, 6 currents patrol and shove, sonar rings pearls.
import { LEVELS, RULES, BANNERS } from "./config.js";
import { generateMaze, findPath, nearestPearl, key, DIRS } from "./maze.js";
import { drawGame } from "./render.js";
import { sfx } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const shot = params.get("shot");

const s = {
  levelIdx: 0, level: LEVELS[0], maze: null,
  player: { x: 1, y: 1 }, explored: new Set(), trail: [],
  steps: 0, timeSec: 0, score: 0, oxygen: RULES.startOxygen,
  pearlsLeft: 0, totalPearls: 0, combo: 0, comboFrac: 0, lastPearlStep: -99,
  sonarPings: 0, sonar: null, banner: null, particles: [],
  message: "Gather every pearl to open the EXIT conch.",
  won: false, oxygenBonus: 0, chartPct: 0, queue: [],
};
let tick = 0;
let startedAt = performance.now();
let frozenTime = null;

function banner(text, sub) { s.banner = { text, sub, at: tick }; }
function burst(x, y, color) {
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    s.particles.push({
      x, y, dx: Math.cos(a) * 6, dy: Math.sin(a) * 6,
      vx: Math.cos(a) * 1.6, vy: Math.sin(a) * 1.6 - 0.5,
      r: 2 + (i % 4), color, life: 42,
    });
  }
}
function loadLevel(idx, keepScore) {
  s.levelIdx = idx;
  s.level = LEVELS[idx];
  s.maze = generateMaze(s.level);
  s.player = { ...s.maze.start };
  s.explored = new Set([key(1, 1)]);
  s.trail = [{ ...s.player }];
  s.steps = 0;
  s.oxygen = RULES.startOxygen;
  s.pearlsLeft = s.level.pearls;
  s.combo = 0; s.comboFrac = 0; s.lastPearlStep = -99;
  s.sonar = null; s.banner = null; s.particles = []; s.queue = [];
  s.won = false; s.oxygenBonus = 0;
  if (!keepScore) { s.score = 0; s.totalPearls = 0; s.sonarPings = 0; }
  startedAt = performance.now();
  frozenTime = null;
  s.message = "Maze " + (idx + 1) + ": " + s.level.name + " — " + s.level.pearls + " pearls hidden in dead ends.";
  updateChart();
}
function updateChart() {
  s.chartPct = Math.round((s.explored.size / Math.max(1, s.maze.open.length)) * 100);
}
function blockedGates() {
  return new Set(s.maze.gates.filter((g) => g.closed).map((g) => key(g.x, g.y)));
}
function moveCurrents() {
  for (const c of s.maze.currents) {
    const options = DIRS
      .map(([dx, dy]) => ({ x: c.x + dx, y: c.y + dy }))
      .filter((n) => !s.maze.walls.has(key(n.x, n.y)));
    if (!options.length) continue;
    const pick = options[(s.steps + c.phase) % options.length];
    c.x = pick.x; c.y = pick.y;
  }
}
function stepTo(nx, ny, silent) {
  if (s.won) return false;
  if (s.maze.walls.has(key(nx, ny))) return false;
  if (blockedGates().has(key(nx, ny))) {
    s.message = "A closed tide gate blocks that corridor — it flips soon.";
    if (!silent) sfx.gate();
    return false;
  }
  s.player = { x: nx, y: ny };
  s.steps++;
  s.explored.add(key(nx, ny));
  s.trail.push({ x: nx, y: ny });
  if (s.trail.length > 260) s.trail.shift();
  const degree = DIRS.filter(([dx, dy]) => !s.maze.walls.has(key(nx + dx, ny + dy))).length;
  const pearl = s.maze.pearls.find((p) => !p.taken && p.x === nx && p.y === ny);
  if (pearl) {
    pearl.taken = true;
    s.pearlsLeft--;
    s.totalPearls++;
    s.combo = s.steps - s.lastPearlStep <= RULES.comboWindowSteps ? s.combo + 1 : 1;
    s.lastPearlStep = s.steps;
    const gained = RULES.pearlScore + (s.combo - 1) * RULES.comboBonus;
    s.score += gained;
    burst(nx, ny, s.combo > 1 ? "#ff8fab" : "#ffd60a");
    if (s.pearlsLeft === 0) {
      banner(BANNERS.exitOpen, "reach the golden conch");
      s.message = "Every pearl charted — the EXIT conch is open!";
      if (!silent) sfx.open();
    } else if (s.combo > 1) {
      banner(BANNERS.combo, "x" + s.combo + "  +" + gained);
      s.message = "Combo x" + s.combo + " — pearl chained for +" + gained + ".";
      if (!silent) sfx.pearl(s.combo);
    } else {
      banner(BANNERS.pearl, "+" + gained + "  •  " + s.pearlsLeft + " left");
      s.message = "Pearl charted +" + gained + " — " + s.pearlsLeft + " still hidden.";
      if (!silent) sfx.pearl(1);
    }
  } else if (degree === 1 && !(nx === s.maze.exit.x && ny === s.maze.exit.y)) {
    s.oxygen = Math.max(0, s.oxygen - RULES.deadEndCost);
    s.message = "Dead end — the chart ink costs " + RULES.deadEndCost + " oxygen.";
  }
  if (s.steps % RULES.gateFlipEvery === 0 && s.maze.gates.length) {
    for (const g of s.maze.gates) g.closed = !g.closed;
    banner(BANNERS.gate, s.level.gates + " gates reroute the reef");
    s.message = "Tide gates flip — corridors reroute under your ink.";
    if (!silent) sfx.gate();
  }
  if (s.steps % 4 === 0) moveCurrents();
  const hit = s.maze.currents.find((c) => c.x === nx && c.y === ny);
  if (hit) {
    s.oxygen = Math.max(0, s.oxygen - RULES.currentCost);
    s.combo = 0;
    banner(BANNERS.current, "-" + RULES.currentCost + " oxygen");
    s.message = "A patrolling current shoves you — combo lost.";
    burst(nx, ny, "#2fd4c4");
    if (!silent) sfx.shove();
  }
  if (nx === s.maze.exit.x && ny === s.maze.exit.y) {
    if (s.pearlsLeft === 0) {
      s.won = true;
      s.oxygenBonus = s.oxygen * RULES.oxygenBonusEach;
      s.score += RULES.exitScore + s.oxygenBonus;
      banner(BANNERS.win, s.level.name + " inked");
      s.message = "Chart complete — press Enter for the next maze.";
      burst(nx, ny, "#ffd60a");
      if (!silent) sfx.win();
    } else {
      s.message = "The EXIT conch is sealed — " + s.pearlsLeft + " pearls remain.";
    }
  }
  if (s.oxygen <= 0 && !s.won) {
    s.oxygen = 40;
    s.score = Math.max(0, s.score - 200);
    s.message = "Oxygen refilled by a rescue bubble (-200 score).";
    banner("RESCUE BUBBLE", "-200 score");
  }
  s.comboFrac = s.combo > 0
    ? Math.max(0, 1 - (s.steps - s.lastPearlStep) / RULES.comboWindowSteps) : 0;
  updateChart();
  return true;
}
function sonar() {
  const found = nearestPearl(s.maze, s.player);
  if (!found || s.won) return;
  s.oxygen = Math.max(0, s.oxygen - RULES.sonarCost);
  s.sonarPings++;
  s.sonar = { x: found.pearl.x, y: found.pearl.y, at: tick };
  banner(BANNERS.sonar, "nearest pearl " + found.steps + " steps away");
  s.message = "Sonar ring: nearest pearl is " + found.steps + " steps away.";
  sfx.sonar();
}
function walkPath(path, maxSteps) {
  if (!path) return 0;
  let moved = 0;
  for (const cell of path.slice(1)) {
    if (moved >= maxSteps) break;
    if (!stepTo(cell.x, cell.y, true)) {
      // staging only: a closed gate flips with the tide, then the walk goes on
      for (const g of s.maze.gates) g.closed = !g.closed;
      if (!stepTo(cell.x, cell.y, true)) break;
    }
    moved++;
  }
  return moved;
}
function autoWalk(totalSteps) {
  let budget = totalSteps;
  while (budget > 0 && !s.won) {
    const found = nearestPearl(s.maze, s.player);
    const target = found ? found.pearl : s.maze.exit;
    const path = findPath(s.maze, s.player, target, blockedGates())
      || findPath(s.maze, s.player, target, null);
    if (!path || path.length < 2) break;
    const moved = walkPath(path, budget);
    if (!moved) break;
    budget -= moved;
  }
}
function stageShot(name) {
  if (name === "start") {
    loadLevel(0, false);
    autoWalk(44);
    s.oxygen = 88;
    sonarSilent();
    s.timeSec = 38;
  } else if (name === "play") {
    loadLevel(1, false);
    s.score = 1240; s.totalPearls = 6;
    autoWalk(112);
    s.oxygen = 74;
    sonarSilent();
    s.timeSec = 96;
  } else if (name === "deep") {
    loadLevel(2, false);
    s.score = 3180; s.totalPearls = 14;
    autoWalk(118);
    s.oxygen = 61;
    sonarSilent();
    s.timeSec = 171;
  } else if (name === "win") {
    loadLevel(3, false);
    s.score = 5420; s.totalPearls = 24;
    autoWalk(4000);
    s.timeSec = 264;
  }
  frozenTime = s.timeSec;
  // settle particles into a lively mid-burst for the still frame
  for (const pt of s.particles) { pt.dx *= 3.2; pt.dy *= 3.2; }
}
function sonarSilent() {
  const found = nearestPearl(s.maze, s.player);
  if (!found) return;
  s.sonarPings++;
  s.sonar = { x: found.pearl.x, y: found.pearl.y, at: 34 };
  banner(BANNERS.sonar, "nearest pearl " + found.steps + " steps away");
}

window.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  const moves = {
    arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1],
    arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0],
  };
  if (moves[k]) {
    e.preventDefault();
    s.queue = [];
    if (stepTo(s.player.x + moves[k][0], s.player.y + moves[k][1])) sfx.step();
  } else if (k === " ") { e.preventDefault(); sonar(); }
  else if (k === "r") loadLevel(s.levelIdx, true);
  else if (k === "enter" && s.won && s.levelIdx < 3) loadLevel(s.levelIdx + 1, true);
});
canvas.addEventListener("click", (e) => {
  const rect = canvas.getBoundingClientRect();
  const mx = (e.clientX - rect.left) * (1280 / rect.width);
  const my = (e.clientY - rect.top) * (720 / rect.height);
  const cell = Math.min(880 / s.maze.cols, 600 / s.maze.rows);
  const ox = 24 + (880 - cell * s.maze.cols) / 2;
  const oy = 84 + (600 - cell * s.maze.rows) / 2;
  const tx = Math.floor((mx - ox) / cell), ty = Math.floor((my - oy) / cell);
  if (tx < 0 || ty < 0 || tx >= s.maze.cols || ty >= s.maze.rows) return;
  const path = findPath(s.maze, s.player, { x: tx, y: ty }, blockedGates());
  if (path) s.queue = path.slice(1);
});

loadLevel(0, false);
if (shot) stageShot(shot);
let lastQueueAt = 0;
function frame(now) {
  tick = shot ? 60 : tick + 1;
  if (frozenTime === null) s.timeSec = (now - startedAt) / 1000;
  else s.timeSec = frozenTime;
  if (s.queue.length && now - lastQueueAt > 85) {
    lastQueueAt = now;
    const next = s.queue.shift();
    if (!stepTo(next.x, next.y)) s.queue = [];
    else sfx.step();
  }
  if (!shot) {
    for (const pt of s.particles) { pt.dx += pt.vx; pt.dy += pt.vy; pt.life--; }
    s.particles = s.particles.filter((pt) => pt.life > 0);
  }
  if (s.banner && !shot && tick - s.banner.at > 260) s.banner = null;
  drawGame(ctx, s, tick);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

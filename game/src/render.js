// Canvas renderer: saturated glass-reef maze, ink trail, filling chart
// minimap, dense HUD panel, event banner, bubbles and pearl sparkles.
import { PALETTE as P, LEVELS, TOTALS, RULES } from "./config.js";
import { key } from "./maze.js";

function hash(x, y) {
  let h = (x * 374761393 + y * 668265263) ^ 0x5bf03635;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function chip(ctx, x, y, label, value, color) {
  rr(ctx, x, y, 132, 40, 10);
  ctx.fillStyle = "rgba(6,42,74,0.82)"; ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = P.foam; ctx.font = "bold 11px system-ui, sans-serif";
  ctx.fillText(label, x + 10, y + 15);
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 18px system-ui, sans-serif";
  ctx.fillText(value, x + 10, y + 34);
}
function bar(ctx, x, y, w, frac, color, label, value) {
  ctx.fillStyle = P.foam; ctx.font = "bold 12px system-ui, sans-serif";
  ctx.fillText(label, x, y - 5);
  ctx.fillStyle = "#ffffff"; ctx.textAlign = "right";
  ctx.fillText(value, x + w, y - 5); ctx.textAlign = "left";
  rr(ctx, x, y, w, 16, 8); ctx.fillStyle = "rgba(255,255,255,0.18)"; ctx.fill();
  rr(ctx, x, y, Math.max(16, w * Math.min(1, Math.max(0, frac))), 16, 8);
  ctx.fillStyle = color; ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 1;
  rr(ctx, x, y, w, 16, 8); ctx.stroke();
}

export function drawGame(ctx, s, tick) {
  const W = 1280, H = 720;
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, "#0b7ea4"); grad.addColorStop(0.55, P.lagoon); grad.addColorStop(1, P.deep);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  // light rays + rising bubbles fill every corner
  ctx.fillStyle = "rgba(255,255,210,0.07)";
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.moveTo(90 + i * 180, 0); ctx.lineTo(210 + i * 180, 0);
    ctx.lineTo(90 + i * 180, H); ctx.lineTo(-30 + i * 180, H);
    ctx.closePath(); ctx.fill();
  }
  for (let i = 0; i < 70; i++) {
    const bx = hash(i, 7) * W;
    const by = H - ((hash(i, 13) * H + tick * (0.25 + hash(i, 3) * 0.6)) % H);
    ctx.beginPath();
    ctx.arc(bx, by, 2 + hash(i, 5) * 5, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(220,255,250,0.5)"; ctx.lineWidth = 1.4; ctx.stroke();
  }
  // header
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 34px system-ui, sans-serif";
  ctx.fillText("TIDEGLASS CARTOGRAPHER III", 24, 42);
  ctx.fillStyle = P.sand; ctx.font = "bold 16px system-ui, sans-serif";
  ctx.fillText(TOTALS.mazes + " reef mazes  •  " + TOTALS.pearls + " pearls  •  " +
    TOTALS.gates + " tide gates  •  " + TOTALS.currents + " currents", 24, 66);
  const mm = String(Math.floor(s.timeSec / 60)).padStart(2, "0");
  const ss = String(Math.floor(s.timeSec % 60)).padStart(2, "0");
  chip(ctx, 700, 14, "SCORE", String(s.score), P.gold);
  chip(ctx, 844, 14, "TIME", mm + ":" + ss, P.aqua);
  chip(ctx, 988, 14, "STEPS", String(s.steps), P.pink);
  chip(ctx, 1132, 14, "LEVEL", (s.levelIdx + 1) + " / 4", P.amber);

  // maze board
  const bx = 24, by = 84, bw = 880, bh = 600;
  rr(ctx, bx - 6, by - 6, bw + 12, bh + 12, 18);
  ctx.fillStyle = "rgba(255,243,214,0.95)"; ctx.fill();
  const cell = Math.min(bw / s.maze.cols, bh / s.maze.rows);
  const ox = bx + (bw - cell * s.maze.cols) / 2;
  const oy = by + (bh - cell * s.maze.rows) / 2;
  const cx = (x) => ox + x * cell, cy = (y) => oy + y * cell;
  for (let y = 0; y < s.maze.rows; y++) {
    for (let x = 0; x < s.maze.cols; x++) {
      const k = key(x, y), px = cx(x), py = cy(y), r = hash(x, y);
      if (s.maze.walls.has(k)) {
        ctx.fillStyle = r > 0.72 ? P.coral : (r > 0.4 ? "#ff7e67" : P.coralDark);
        rr(ctx, px + 1, py + 1, cell - 2, cell - 2, Math.min(7, cell / 3)); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.35)";
        ctx.beginPath(); ctx.arc(px + cell * (0.3 + r * 0.4), py + cell * 0.32, cell * 0.11, 0, Math.PI * 2); ctx.fill();
        if (r > 0.86) { // seaweed tuft on the reef wall
          ctx.strokeStyle = "#1faa72"; ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(px + cell / 2, py + cell * 0.9);
          ctx.quadraticCurveTo(px + cell * 0.3, py + cell * 0.45, px + cell * (0.45 + 0.14 * Math.sin(tick / 18 + x)), py + cell * 0.12);
          ctx.stroke();
        }
      } else {
        const seen = s.explored.has(k);
        ctx.fillStyle = seen ? (r > 0.5 ? "#ffd98a" : "#ffcf70") : (r > 0.5 ? "#8fe8dd" : "#6fd8cf");
        ctx.fillRect(px, py, cell, cell);
        if (r > 0.8) {
          ctx.fillStyle = "rgba(255,255,255,0.55)";
          ctx.beginPath(); ctx.arc(px + cell * r, py + cell * (1 - r), 2.2, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
  }
  // ink trail of the route walked
  if (s.trail.length > 1) {
    ctx.strokeStyle = P.violet; ctx.lineWidth = Math.max(3, cell * 0.22);
    ctx.lineJoin = "round"; ctx.lineCap = "round";
    ctx.beginPath();
    s.trail.forEach((c, i) => {
      const px = cx(c.x) + cell / 2, py = cy(c.y) + cell / 2;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke();
  }
  // tide gates
  for (const g of s.maze.gates) {
    const px = cx(g.x), py = cy(g.y);
    ctx.fillStyle = g.closed ? P.violet : "rgba(123,94,167,0.35)";
    rr(ctx, px + 2, py + 2, cell - 4, cell - 4, 6); ctx.fill();
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2;
    ctx.beginPath();
    if (g.closed) { ctx.moveTo(px + 5, py + cell / 2); ctx.lineTo(px + cell - 5, py + cell / 2); }
    else { ctx.moveTo(px + cell / 2, py + 5); ctx.lineTo(px + cell / 2, py + cell - 5); }
    ctx.stroke();
  }
  // pearls with glow pulse
  for (const p of s.maze.pearls) {
    if (p.taken) continue;
    const px = cx(p.x) + cell / 2, py = cy(p.y) + cell / 2;
    const pulse = 1 + 0.16 * Math.sin(tick / 9 + p.x * 2 + p.y);
    const glow = ctx.createRadialGradient(px, py, 1, px, py, cell * 0.85);
    glow.addColorStop(0, "rgba(255,246,200,0.95)"); glow.addColorStop(1, "rgba(255,246,200,0)");
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(px, py, cell * 0.85, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff8e6";
    ctx.beginPath(); ctx.arc(px, py, cell * 0.3 * pulse, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = P.amber; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.fillStyle = P.pink;
    ctx.beginPath(); ctx.arc(px - cell * 0.1, py - cell * 0.1, cell * 0.09, 0, Math.PI * 2); ctx.fill();
  }
  // exit conch
  const ex = cx(s.maze.exit.x) + cell / 2, ey = cy(s.maze.exit.y) + cell / 2;
  const open = s.pearlsLeft === 0;
  const eGlow = ctx.createRadialGradient(ex, ey, 2, ex, ey, cell * 1.25);
  eGlow.addColorStop(0, open ? "rgba(255,214,10,0.95)" : "rgba(160,170,190,0.55)");
  eGlow.addColorStop(1, "rgba(255,214,10,0)");
  ctx.fillStyle = eGlow;
  ctx.beginPath(); ctx.arc(ex, ey, cell * 1.25, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = open ? P.gold : "#9fb3c8";
  ctx.beginPath(); ctx.arc(ex, ey, cell * 0.42, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#8a5a00"; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.strokeStyle = "#fff3c4"; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(ex, ey, cell * 0.26, 0.4, 4.6); ctx.stroke();
  ctx.beginPath(); ctx.arc(ex, ey, cell * 0.13, 2.2, 6.8); ctx.stroke();
  ctx.fillStyle = P.ink; ctx.font = "900 " + Math.max(10, cell * 0.42) + "px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("EXIT", ex, ey - cell * 0.58);
  ctx.textAlign = "left";
  // patrolling currents: spinning whirlpools
  for (const c of s.maze.currents) {
    const px = cx(c.x) + cell / 2, py = cy(c.y) + cell / 2;
    ctx.fillStyle = "#0b5e7a";
    ctx.beginPath(); ctx.arc(px, py, cell * 0.46, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3;
    for (let a = 0; a < 3; a++) {
      ctx.beginPath();
      ctx.arc(px, py, cell * (0.16 + a * 0.13), tick / 7 + a * 2.1, tick / 7 + a * 2.1 + 3.6);
      ctx.stroke();
    }
    ctx.fillStyle = P.teal;
    ctx.beginPath(); ctx.arc(px, py, cell * 0.13, 0, Math.PI * 2); ctx.fill();
  }
  // sonar ring
  if (s.sonar && tick - s.sonar.at < 90) {
    const t = (tick - s.sonar.at) / 90;
    const px = cx(s.sonar.x) + cell / 2, py = cy(s.sonar.y) + cell / 2;
    ctx.strokeStyle = "rgba(255,214,10," + (1 - t).toFixed(2) + ")";
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(px, py, 8 + t * cell * 3.2, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "rgba(47,212,196," + (1 - t).toFixed(2) + ")";
    ctx.beginPath(); ctx.arc(px, py, 8 + t * cell * 2.1, 0, Math.PI * 2); ctx.stroke();
  }
  // sparkle particles
  for (const pt of s.particles) {
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(cx(pt.x) + cell / 2 + pt.dx, cy(pt.y) + cell / 2 + pt.dy, pt.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // cartographer with lamp halo
  const px = cx(s.player.x) + cell / 2, py = cy(s.player.y) + cell / 2;
  const halo = ctx.createRadialGradient(px, py, 2, px, py, cell * 1.5);
  halo.addColorStop(0, "rgba(255,255,190,0.85)"); halo.addColorStop(1, "rgba(255,255,190,0)");
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(px, py, cell * 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#1d6fb8";
  ctx.beginPath(); ctx.arc(px, py, cell * 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = "#ffe0bd";
  ctx.beginPath(); ctx.arc(px, py - cell * 0.08, cell * 0.22, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = P.amber;
  ctx.beginPath(); ctx.arc(px, py - cell * 0.24, cell * 0.24, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(px + cell * 0.3, py + cell * 0.18, cell * 0.11, 0, Math.PI * 2); ctx.fill();

  // event banner across the board top
  if (s.banner) {
    const label = s.banner.text + (s.banner.sub ? "  —  " + s.banner.sub : "");
    ctx.font = "900 25px system-ui, sans-serif";
    const tw = ctx.measureText(label).width + 44;
    rr(ctx, bx + (bw - tw) / 2, by + 12, tw, 46, 23);
    ctx.fillStyle = "rgba(6,42,74,0.92)"; ctx.fill();
    ctx.strokeStyle = P.gold; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = "#ffffff"; ctx.textAlign = "center";
    ctx.fillText(label, bx + bw / 2, by + 43);
    ctx.textAlign = "left";
  }

  // right HUD panel
  const hx = 924, hw = 332;
  rr(ctx, hx, 84, hw, 600, 18);
  ctx.fillStyle = "rgba(6,42,74,0.88)"; ctx.fill();
  ctx.strokeStyle = P.aqua; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = P.sand; ctx.font = "900 21px system-ui, sans-serif";
  ctx.fillText(s.level.name.toUpperCase(), hx + 18, 116);
  ctx.fillStyle = P.foam; ctx.font = "bold 13px system-ui, sans-serif";
  ctx.fillText("Maze " + (s.levelIdx + 1) + " of 4  •  " + s.maze.cols + "x" + s.maze.rows +
    "  •  chart " + s.chartPct + "% inked", hx + 18, 136);
  // filling chart minimap
  const mw = hw - 36, mh = 196;
  const mc = Math.min(mw / s.maze.cols, mh / s.maze.rows);
  const mox = hx + 18 + (mw - mc * s.maze.cols) / 2, moy = 148;
  rr(ctx, hx + 12, 142, hw - 24, mh + 12, 12);
  ctx.fillStyle = P.paper; ctx.fill();
  for (let y = 0; y < s.maze.rows; y++) {
    for (let x = 0; x < s.maze.cols; x++) {
      const k = key(x, y);
      if (s.maze.walls.has(k)) ctx.fillStyle = "#c96f5a";
      else if (s.explored.has(k)) ctx.fillStyle = P.amber;
      else ctx.fillStyle = "#bfe6dd";
      ctx.fillRect(mox + x * mc, moy + y * mc, Math.max(1, mc - 0.6), Math.max(1, mc - 0.6));
    }
  }
  ctx.fillStyle = P.gold;
  ctx.beginPath(); ctx.arc(mox + (s.maze.exit.x + 0.5) * mc, moy + (s.maze.exit.y + 0.5) * mc, 5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#8a5a00"; ctx.lineWidth = 1.6; ctx.stroke();
  for (const p of s.maze.pearls) {
    if (p.taken) continue;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(mox + (p.x + 0.5) * mc, moy + (p.y + 0.5) * mc, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = P.amber; ctx.stroke();
  }
  ctx.fillStyle = "#1d6fb8";
  ctx.beginPath(); ctx.arc(mox + (s.player.x + 0.5) * mc, moy + (s.player.y + 0.5) * mc, 5.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = P.ink; ctx.font = "bold 11px system-ui, sans-serif";
  ctx.fillText("PAPER CHART — fills amber as you walk", hx + 18, 142 + mh + 26);
  // meters
  const taken = s.level.pearls - s.pearlsLeft;
  bar(ctx, hx + 18, 392, hw - 36, s.oxygen / RULES.startOxygen,
    s.oxygen > 35 ? P.aqua : P.coral, "OXYGEN", s.oxygen + " / " + RULES.startOxygen);
  bar(ctx, hx + 18, 438, hw - 36, taken / s.level.pearls, P.gold,
    "PEARLS THIS MAZE", taken + " / " + s.level.pearls + "  (" + s.totalPearls + "/" + TOTALS.pearls + " total)");
  bar(ctx, hx + 18, 484, hw - 36, s.comboFrac, P.pink,
    "COMBO x" + Math.max(1, s.combo), s.combo > 1 ? "+" + (s.combo * RULES.comboBonus) + " next pearl" : "chain pearls fast");
  // status chips row: gates, sonar, currents
  const flipIn = RULES.gateFlipEvery - (s.steps % RULES.gateFlipEvery);
  const rows = [
    ["TIDE GATES", s.level.gates + " flip in " + flipIn + " steps", P.violet],
    ["SONAR PINGS", s.sonarPings + " used  •  Space = " + RULES.sonarCost + " O2", P.teal],
    ["CURRENTS", s.level.currents + " patrolling  •  touch = -" + RULES.currentCost + " O2", P.coral],
  ];
  rows.forEach(([label, value, color], i) => {
    const y = 512 + i * 34;
    rr(ctx, hx + 18, y, hw - 36, 28, 9);
    ctx.fillStyle = "rgba(255,255,255,0.1)"; ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(hx + 34, y + 14, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.font = "bold 13px system-ui, sans-serif";
    ctx.fillText(label + ":  " + value, hx + 48, y + 18);
  });
  // level ladder
  LEVELS.forEach((lv, i) => {
    const x = hx + 18 + i * 76, y = 624;
    rr(ctx, x, y, 68, 42, 10);
    ctx.fillStyle = i < s.levelIdx ? "#1faa72" : (i === s.levelIdx ? P.amber : "rgba(255,255,255,0.14)");
    ctx.fill();
    ctx.fillStyle = i === s.levelIdx ? P.ink : "#ffffff";
    ctx.font = "900 15px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("M" + (i + 1), x + 34, y + 18);
    ctx.font = "bold 11px system-ui, sans-serif";
    ctx.fillText(lv.pearls + " pearls", x + 34, y + 34);
    ctx.textAlign = "left";
  });
  // footer controls strip
  ctx.fillStyle = "rgba(6,42,74,0.85)";
  rr(ctx, 24, 692, 1232, 24, 12); ctx.fill();
  ctx.fillStyle = P.foam; ctx.font = "bold 13px system-ui, sans-serif";
  ctx.fillText("WASD / arrows / click a corridor to walk   •   Space sonar   •   R restart maze   •   Enter next maze   •   " + s.message, 40, 708);
  if (s.won) {
    ctx.fillStyle = "rgba(6,42,74,0.55)"; ctx.fillRect(0, 0, W, H);
    rr(ctx, 340, 238, 600, 240, 24);
    ctx.fillStyle = P.paper; ctx.fill();
    ctx.strokeStyle = P.gold; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = P.ink; ctx.textAlign = "center";
    ctx.font = "900 44px system-ui, sans-serif";
    ctx.fillText("CHART COMPLETE!", W / 2, 312);
    ctx.font = "bold 21px system-ui, sans-serif";
    ctx.fillText(s.totalPearls + " pearls  •  " + s.steps + " steps  •  " + mm + ":" + ss, W / 2, 352);
    ctx.fillText("Final score " + s.score + "  •  oxygen bonus +" + s.oxygenBonus, W / 2, 386);
    ctx.fillStyle = P.coralDark; ctx.font = "900 19px system-ui, sans-serif";
    ctx.fillText(s.levelIdx < 3 ? "Press Enter for the next reef maze" : "All 4 reef mazes charted — you win!", W / 2, 432);
    ctx.textAlign = "left";
  }
}

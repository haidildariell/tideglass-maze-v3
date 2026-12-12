// Tideglass Cartographer III — level table, costs and palette.
// Four reef mazes, 36 pearls, 18 tide gates and 6 patrolling currents.
export const LEVELS = [
  { name: "Shallows Chart", cols: 21, rows: 15, pearls: 6, gates: 3, currents: 1, seed: 1201 },
  { name: "Coral Atlas", cols: 25, rows: 17, pearls: 8, gates: 4, currents: 1, seed: 2407 },
  { name: "Amber Deep", cols: 29, rows: 19, pearls: 10, gates: 5, currents: 2, seed: 3613 },
  { name: "Conch Throne", cols: 33, rows: 21, pearls: 12, gates: 6, currents: 2, seed: 4829 },
];
export const TOTALS = { mazes: 4, pearls: 36, gates: 18, currents: 6 };
export const RULES = {
  startOxygen: 100,
  deadEndCost: 4,
  sonarCost: 3,
  currentCost: 7,
  gateFlipEvery: 12,
  pearlScore: 150,
  comboWindowSteps: 18,
  comboBonus: 40,
  exitScore: 600,
  oxygenBonusEach: 5,
};
export const PALETTE = {
  deep: "#062a4a",
  lagoon: "#0b5e7a",
  teal: "#0e9bb5",
  aqua: "#2fd4c4",
  foam: "#c9fff2",
  sand: "#ffe3a3",
  amber: "#ffb703",
  coral: "#ff6b5e",
  coralDark: "#d64541",
  pink: "#ff8fab",
  violet: "#7b5ea7",
  ink: "#12324f",
  paper: "#fff3d6",
  gold: "#ffd60a",
};
export const BANNERS = {
  pearl: "PEARL CHARTED",
  combo: "COMBO CURRENT",
  gate: "TIDE GATES FLIP",
  sonar: "SONAR PING",
  current: "CURRENT SHOVE",
  exitOpen: "EXIT CONCH OPEN",
  win: "CHART COMPLETE",
};

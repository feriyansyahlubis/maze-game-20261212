// config.js — every tunable number and colour of The Last Lantern in one place:
// the canvas size, the eight vaults (size, features, palette), speeds and scoring.
// Nothing here draws or decides; the other modules read these tables.

export const VIEW = { width: 1280, height: 800, hudHeight: 74 };

// One entry per vault. The maze grows, then tools and threats arrive one at a
// time so each new idea is learned before the next lands: stars, then the brass
// key and its gate, then a patrolling warden, then lantern oil that runs down.
export const LEVELS = [
  { name: 'The Drowned Stair', cols: 15, rows: 11, braid: 0.34, gate: false, wardens: 0, stars: 3, oil: false,
    theme: { floorA: '#16233d', floorB: '#131e35', wall: '#3d5a80', wallTop: '#6f9fd8', fog: '#05070f' } },
  { name: 'Salt and Cinder', cols: 17, rows: 13, braid: 0.22, gate: true, wardens: 0, stars: 4, oil: false,
    theme: { floorA: '#1d2138', floorB: '#181c30', wall: '#4a4e7d', wallTop: '#8b90c9', fog: '#06060f' } },
  { name: 'The Warden\u2019s Round', cols: 19, rows: 13, braid: 0.26, gate: true, wardens: 1, stars: 4, oil: false,
    theme: { floorA: '#122a2c', floorB: '#0f2326', wall: '#2f6b66', wallTop: '#5fb3a4', fog: '#040b0c' } },
  { name: 'Oil and Ember', cols: 21, rows: 15, braid: 0.28, gate: true, wardens: 1, stars: 5, oil: true,
    theme: { floorA: '#2a1e22', floorB: '#23181d', wall: '#7d4a3d', wallTop: '#c98a5f', fog: '#0d0508' } },
  { name: 'The Violet Deep', cols: 23, rows: 15, braid: 0.30, gate: true, wardens: 2, stars: 5, oil: true,
    theme: { floorA: '#211636', floorB: '#1b112e', wall: '#5b3d80', wallTop: '#9a6fd8', fog: '#07040f' } },
  { name: 'Moss over Marble', cols: 25, rows: 17, braid: 0.32, gate: true, wardens: 2, stars: 6, oil: true,
    theme: { floorA: '#16281c', floorB: '#122117', wall: '#3d6b4a', wallTop: '#74b384', fog: '#050d07' } },
  { name: 'The Sunken Choir', cols: 27, rows: 19, braid: 0.18, gate: true, wardens: 3, stars: 6, oil: true,
    theme: { floorA: '#14283d', floorB: '#10202f', wall: '#38618a', wallTop: '#6aa8d8', fog: '#04090f' } },
  { name: 'The Last Lantern', cols: 31, rows: 21, braid: 0.36, gate: true, wardens: 3, stars: 8, oil: true,
    theme: { floorA: '#241a10', floorB: '#1d150d', wall: '#7d5f2f', wallTop: '#d8a94e', fog: '#0d0803' } },
];

export const PLAYER = {
  walkCellsPerSecond: 6.4,
  sprintCellsPerSecond: 9.6,
  startFlames: 3,          // lantern flames = lives; a warden's touch snuffs one
  startFlares: 2,          // flare charges per vault (Space: stun + reveal)
  hitPenaltySeconds: 15,   // added to the clock when a warden catches you
  sightRadiusCells: 3.4,   // how far the lantern marks the map as explored
};

export const WARDEN = {
  patrolCellsPerSecond: 2.6,
  chaseCellsPerSecond: 3.7,  // slower than a walk, so a keeper who sees one can break away
  senseRadiusCells: 4,       // path distance at which a warden starts hunting
  stunSeconds: 5,
};

export const OIL = {
  start: 100,
  drainPerSecond: 0.55,    // a full lantern lasts about three minutes
  sprintDrainBonus: 1.1,
  flaskRefill: 45,
  dimBelow: 35,            // under this the lantern glow visibly shrinks
};

export const SCORE = {
  star: 150,
  key: 100,
  gate: 100,
  flask: 40,
  vaultBase: 1000,
  perSecondUnderPar: 12,
  perStepUnderPar: 4,
  untouchedBonus: 400,
  flameBonus: 250,         // per flame still lit at the beacon
};

// Warm lantern light against cool stone; the exit is always beacon-gold so the
// way out is findable in every palette.
export const INK = {
  parchment: '#f3e5c3',
  dimText: '#9fb2cc',
  gold: '#ffc94d',
  goldDeep: '#e08a1e',
  keyGold: '#ffd76a',
  starCyan: '#7fe7dc',
  wardenViolet: '#b78cff',
  danger: '#ff6b5e',
  panel: 'rgba(10, 15, 30, 0.88)',
  panelEdge: 'rgba(255, 201, 77, 0.55)',
  trail: 'rgba(255, 190, 90, 0.5)',
};

export function formatTime(seconds) {
  const total = Math.max(0, seconds);
  const minutes = Math.floor(total / 60);
  const rest = total - minutes * 60;
  const whole = Math.floor(rest);
  const tenth = Math.floor((rest - whole) * 10);
  return `${String(minutes).padStart(2, '0')}:${String(whole).padStart(2, '0')}.${tenth}`;
}

export function formatScore(score) {
  return Math.round(score).toLocaleString('en-US');
}

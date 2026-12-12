// game-state.js — the rules of The Last Lantern: run and vault lifecycle,
// keeper movement (held keys or a clicked route), pickups, the gate, lantern
// oil, flares, being caught, scoring and grades. Rendering and sound only read
// this state; events are queued here and drained by main.js each frame.

import { LEVELS, OIL, PLAYER, SCORE, VIEW } from './config.js';
import { generateMaze } from './maze-generator.js';
import { DIRS, directionBetween, findPath } from './pathfinding.js';
import { levelSeed, makeRandom } from './random.js';
import { makeWardens, updateWardens } from './sentries.js';

// Where the maze sits on the canvas: under the HUD, square cells, with the
// right-hand column kept clear for the map panel so nothing ever hides a
// corridor, the key, or the beacon.
export const MAP_COLUMN_X = VIEW.width - 268;
export function mazeLayout(maze) {
  const areaW = MAP_COLUMN_X - 40;
  const areaH = VIEW.height - VIEW.hudHeight - 32;
  const cell = Math.floor(Math.min(areaW / maze.cols, areaH / maze.rows));
  return {
    cell,
    ox: Math.round(20 + (areaW - cell * maze.cols) / 2),
    oy: VIEW.hudHeight + Math.round((VIEW.height - VIEW.hudHeight - cell * maze.rows) / 2),
  };
}

export function cellCentre(layout, cell) {
  return { x: layout.ox + (cell.x + 0.5) * layout.cell, y: layout.oy + (cell.y + 0.5) * layout.cell };
}

export function createGame(runSeed = 20261212) {
  const game = {
    runSeed,
    screen: 'title', // title | playing | paused | levelComplete | gameOver | victory
    showHelp: false,
    levelIndex: 0,
    unlocked: 1,
    maze: null,
    layout: null,
    player: null,
    wardens: [],
    explored: null,
    exploredCount: 0,
    time: 0,
    steps: 0,
    score: 0,
    levelStartScore: 0,
    flames: PLAYER.startFlames,
    flares: PLAYER.startFlares,
    hasKey: false,
    oil: OIL.start,
    hits: 0,
    starsFound: 0,
    route: [],            // clicked path still to walk
    hoverCell: null,
    hoverRoute: [],
    toast: null,          // { text, age, life }
    events: [],           // drained by main.js for sound + particles
    shake: 0,
    flash: 0,
    invulnerable: 0,
    bumpCooldown: 0,
    parTime: 0,
    lastResult: null,     // score breakdown of the finished vault
    totals: { time: 0, steps: 0, stars: 0, score: 0 },
    rng: makeRandom(runSeed ^ 0x9e3779b9),
    clock: 0,             // always-running clock for animation
  };
  loadLevel(game, 0, { keepScreen: true });
  return game;
}

export function loadLevel(game, levelIndex, options = {}) {
  const level = LEVELS[levelIndex];
  game.levelIndex = levelIndex;
  game.maze = generateMaze(level, makeRandom(levelSeed(game.runSeed, levelIndex)));
  game.layout = mazeLayout(game.maze);
  game.player = {
    x: game.maze.start.x + 0.5,
    y: game.maze.start.y + 0.5,
    cell: { ...game.maze.start },
    target: null,       // cell centre being walked to
    facing: 1,          // east
    moving: false,
    walkPhase: 0,
  };
  game.wardens = makeWardens(game.maze);
  game.explored = new Uint8Array(game.maze.cols * game.maze.rows);
  game.exploredCount = 0;
  game.time = 0;
  game.steps = 0;
  game.flames = PLAYER.startFlames;
  game.flares = PLAYER.startFlares;
  game.hasKey = false;
  game.oil = OIL.start;
  game.hits = 0;
  game.starsFound = 0;
  game.route = [];
  game.hoverRoute = [];
  game.invulnerable = 0;
  game.levelStartScore = game.score;
  game.parTime = (game.maze.parSteps / PLAYER.walkCellsPerSecond) * 1.75;
  markExplored(game, PLAYER.sightRadiusCells);
  if (!options.keepScreen) game.screen = 'playing';
  setToast(game, objectiveText(game), 4.5);
}

export function startRun(game, levelIndex = 0) {
  game.score = 0;
  game.totals = { time: 0, steps: 0, stars: 0, score: 0 };
  loadLevel(game, levelIndex);
}

export function objectiveText(game) {
  const { maze } = game;
  if (maze.gate && !maze.gate.open && !game.hasKey) return 'Find the brass key — the gate bars the way';
  if (maze.gate && !maze.gate.open && game.hasKey) return 'You hold the brass key — open the barred gate';
  return 'Reach the beacon — follow the golden light';
}

export function setToast(game, text, life = 3) {
  game.toast = { text, age: 0, life };
}

function emit(game, type, cell) {
  game.events.push({ type, cell: cell ? { ...cell } : { ...game.player.cell } });
}

export function markExplored(game, radius) {
  const { maze, player } = game;
  const cx = Math.floor(player.x);
  const cy = Math.floor(player.y);
  const reach = Math.ceil(radius);
  for (let y = cy - reach; y <= cy + reach; y++) {
    for (let x = cx - reach; x <= cx + reach; x++) {
      if (x < 0 || y < 0 || x >= maze.cols || y >= maze.rows) continue;
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy > radius * radius) continue;
      const i = y * maze.cols + x;
      if (!game.explored[i]) {
        game.explored[i] = 1;
        game.exploredCount++;
      }
    }
  }
}

export function exploredPercent(game) {
  return Math.round((game.exploredCount / (game.maze.cols * game.maze.rows)) * 100);
}

// Lantern glow radius in cells: generous while oil lasts, pinched when dry.
export function lanternRadius(game) {
  const level = LEVELS[game.levelIndex];
  if (!level.oil) return 4.6;
  const t = Math.max(0, Math.min(1, game.oil / OIL.dimBelow));
  return 2.3 + 2.3 * t;
}

function tryOpenGate(game, fromCell, dir) {
  const gate = game.maze.gate;
  if (!gate || gate.open) return false;
  const isGateEdge =
    (gate.x === fromCell.x && gate.y === fromCell.y && gate.dir === dir) ||
    (gate.x + DIRS[gate.dir].dx === fromCell.x &&
      gate.y + DIRS[gate.dir].dy === fromCell.y &&
      DIRS[gate.dir].opposite === DIRS[dir].wall);
  if (!isGateEdge) return false;
  if (game.hasKey) {
    gate.open = true;
    game.hasKey = false;
    game.score += SCORE.gate;
    setToast(game, 'The gate grinds open', 3);
    emit(game, 'gate', fromCell);
    return true;
  }
  if (game.bumpCooldown <= 0) {
    game.bumpCooldown = 0.9;
    game.shake = Math.max(game.shake, 0.18);
    setToast(game, 'Barred shut — you need the brass key', 2.6);
    emit(game, 'bump', fromCell);
  }
  return false;
}

// Decide the next cell to walk into: a held direction wins, then the clicked
// route. Returns true when a target was set.
function chooseNextCell(game, heldDir) {
  const { maze, player } = game;
  const from = player.cell;
  // Drop route cells already stood upon (e.g. the cell beyond a just-opened
  // gate), or the thread would point at the keeper's own feet forever.
  while (game.route.length > 0 &&
         game.route[0].x === from.x && game.route[0].y === from.y) {
    game.route.shift();
  }
  const attempts = [];
  if (heldDir >= 0) attempts.push(heldDir);
  if (game.route.length > 0) {
    const dir = directionBetween(from, game.route[0]);
    if (dir >= 0 && dir !== heldDir) attempts.push(dir);
  }
  for (const dir of attempts) {
    if (maze.canCross(from.x, from.y, dir)) {
      player.target = { x: from.x + DIRS[dir].dx, y: from.y + DIRS[dir].dy };
      player.facing = dir;
      if (game.route.length > 0 &&
          game.route[0].x === player.target.x && game.route[0].y === player.target.y) {
        game.route.shift();
      }
      return true;
    }
    if (tryOpenGate(game, from, dir)) {
      player.target = { x: from.x + DIRS[dir].dx, y: from.y + DIRS[dir].dy };
      player.facing = dir;
      if (game.route.length > 0 &&
          game.route[0].x === player.target.x && game.route[0].y === player.target.y) {
        game.route.shift();
      }
      return true;
    }
  }
  if (heldDir >= 0 && game.bumpCooldown <= 0) {
    // Walked into plain stone: a soft thud and a nudge of shake, throttled.
    game.bumpCooldown = 0.45;
    game.shake = Math.max(game.shake, 0.1);
    emit(game, 'bump', from);
  }
  return false;
}

function arriveAtCell(game) {
  const { maze, player } = game;
  // Turning back into the cell you just left is not a new step.
  if (player.target.x === player.cell.x && player.target.y === player.cell.y) {
    player.target = null;
    return;
  }
  player.cell = { ...player.target };
  player.target = null;
  game.steps++;
  markExplored(game, PLAYER.sightRadiusCells);

  if (maze.key && !maze.key.taken && maze.key.x === player.cell.x && maze.key.y === player.cell.y) {
    maze.key.taken = true;
    game.hasKey = true;
    game.score += SCORE.key;
    setToast(game, 'Brass key in hand — now the gate', 3.2);
    emit(game, 'key', player.cell);
  }
  for (const star of maze.stars) {
    if (!star.taken && star.x === player.cell.x && star.y === player.cell.y) {
      star.taken = true;
      game.starsFound++;
      game.score += SCORE.star;
      setToast(game, `Tide-star gathered  +${SCORE.star}`, 2.2);
      emit(game, 'star', player.cell);
    }
  }
  for (const flask of maze.flasks) {
    if (!flask.taken && flask.x === player.cell.x && flask.y === player.cell.y) {
      flask.taken = true;
      game.oil = Math.min(OIL.start, game.oil + OIL.flaskRefill);
      game.score += SCORE.flask;
      setToast(game, 'Lantern oil topped up', 2.2);
      emit(game, 'flask', player.cell);
    }
  }
  if (player.cell.x === maze.exit.x && player.cell.y === maze.exit.y) {
    finishLevel(game);
  }
}

export function finishLevel(game) {
  const timeBonus = Math.max(0, Math.round((game.parTime - game.time) * SCORE.perSecondUnderPar));
  const stepBonus = Math.max(0, (game.maze.parSteps - game.steps) * SCORE.perStepUnderPar);
  const untouched = game.hits === 0 ? SCORE.untouchedBonus : 0;
  const flameBonus = game.flames * SCORE.flameBonus;
  const vaultScore = SCORE.vaultBase + timeBonus + stepBonus + untouched + flameBonus;
  game.score += vaultScore;
  const pace = game.time / Math.max(1, game.parTime);
  const grade = pace <= 0.72 && game.hits === 0 ? 'S'
    : pace <= 0.95 ? 'A'
    : pace <= 1.3 ? 'B'
    : 'C';
  game.lastResult = {
    vaultScore, timeBonus, stepBonus, untouched, flameBonus, grade,
    time: game.time, steps: game.steps, stars: game.starsFound,
    starsTotal: game.maze.stars.length, explored: exploredPercent(game),
  };
  game.totals.time += game.time;
  game.totals.steps += game.steps;
  game.totals.stars += game.starsFound;
  game.totals.score = game.score;
  game.unlocked = Math.max(game.unlocked, Math.min(LEVELS.length, game.levelIndex + 2));
  emit(game, 'beacon', game.maze.exit);
  game.screen = game.levelIndex >= LEVELS.length - 1 ? 'victory' : 'levelComplete';
}

export function useFlare(game) {
  if (game.screen !== 'playing' || game.flares <= 0) return;
  game.flares--;
  game.flash = 1;
  markExplored(game, 7.5);
  for (const warden of game.wardens) {
    const dx = warden.x - game.player.x;
    const dy = warden.y - game.player.y;
    if (dx * dx + dy * dy <= 36) warden.stun = Math.max(warden.stun, 4);
  }
  setToast(game, 'Flare! The vault is revealed, wardens recoil', 2.6);
  emit(game, 'flare', game.player.cell);
}

export function caughtByWarden(game) {
  game.flames--;
  game.hits++;
  game.time += PLAYER.hitPenaltySeconds;
  game.shake = 0.55;
  game.flash = Math.max(game.flash, 0.55);
  emit(game, 'caught', game.player.cell);
  if (game.flames <= 0) {
    game.screen = 'gameOver';
    emit(game, 'gameOver', game.player.cell);
    return;
  }
  setToast(game, `A warden snuffs a flame! +${PLAYER.hitPenaltySeconds}s — back to the stair`, 3.4);
  game.player.x = game.maze.start.x + 0.5;
  game.player.y = game.maze.start.y + 0.5;
  game.player.cell = { ...game.maze.start };
  game.player.target = null;
  game.route = [];
  game.invulnerable = 2.5;
  for (const warden of game.wardens) warden.stun = Math.max(warden.stun, 2);
  markExplored(game, PLAYER.sightRadiusCells);
}

// Click-to-walk: route from the keeper's cell to the clicked one. If the gate
// is shut and the key is held, the route may pass through it (it opens on
// arrival); without the key the route honestly stops at the bars.
export function routeTo(game, goal) {
  const { maze, player } = game;
  const from = player.target || player.cell;
  let path = findPath(maze, from, goal);
  if (!path && maze.gate && !maze.gate.open && game.hasKey) {
    maze.gate.open = true;
    path = findPath(maze, from, goal);
    maze.gate.open = false;
  }
  return path;
}

export function updateGame(game, dt, input) {
  game.clock += dt;
  game.shake = Math.max(0, game.shake - dt * 1.6);
  game.flash = Math.max(0, game.flash - dt * 1.8);
  game.bumpCooldown = Math.max(0, game.bumpCooldown - dt);
  if (game.toast) {
    game.toast.age += dt;
    if (game.toast.age > game.toast.life) game.toast = null;
  }
  if (game.screen !== 'playing') return;

  game.time += dt;
  game.invulnerable = Math.max(0, game.invulnerable - dt);

  const level = LEVELS[game.levelIndex];
  if (level.oil) {
    const drain = OIL.drainPerSecond + (input.sprint && game.player.moving ? OIL.sprintDrainBonus : 0);
    game.oil = Math.max(0, game.oil - drain * dt);
  }

  const player = game.player;
  const speed = input.sprint ? PLAYER.sprintCellsPerSecond : PLAYER.walkCellsPerSecond;
  let remaining = speed * dt;
  let guard = 0;
  while (remaining > 0 && guard++ < 4 && game.screen === 'playing') {
    if (!player.target) {
      if (!chooseNextCell(game, input.heldDir)) break;
    }
    // Reversing mid-corridor is instant: the keeper just turns around.
    if (input.heldDir >= 0 && player.target) {
      const back = { x: player.target.x + DIRS[input.heldDir].dx, y: player.target.y + DIRS[input.heldDir].dy };
      if (back.x === player.cell.x && back.y === player.cell.y &&
          (Math.abs(player.x - (player.cell.x + 0.5)) > 0.02 || Math.abs(player.y - (player.cell.y + 0.5)) > 0.02)) {
        player.target = { ...player.cell };
        player.facing = input.heldDir;
        game.route = [];
      }
    }
    const tx = player.target.x + 0.5;
    const ty = player.target.y + 0.5;
    const dx = tx - player.x;
    const dy = ty - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= remaining) {
      player.x = tx;
      player.y = ty;
      remaining -= dist;
      player.moving = true;
      arriveAtCell(game);
    } else {
      player.x += (dx / dist) * remaining;
      player.y += (dy / dist) * remaining;
      remaining = 0;
      player.moving = true;
    }
  }
  if (!player.target) player.moving = false;
  if (player.moving) {
    player.walkPhase += dt * (input.sprint ? 13 : 9.5);
    if (Math.random() < dt * 2.2) emit(game, 'footstep', player.cell);
  }

  updateWardens(game, dt);
}

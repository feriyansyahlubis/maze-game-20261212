// shots.js — staged scenes for the entry screenshots (?shot=cover and
// friends). Each scene drives the real game state to a representative moment
// — mid-run with the map half-filled, key in hand before the gate, the title,
// the victory — and lets the normal renderer draw it. Nothing here is used in
// ordinary play.

import { loadLevel, markExplored, routeTo, setToast } from './game-state.js';
import { findPath } from './pathfinding.js';

// Walk the lantern along a route so explored ground and the minimap fill
// exactly as they would in play.
function exploreAlong(game, cells) {
  for (const cell of cells) {
    game.player.x = cell.x + 0.5;
    game.player.y = cell.y + 0.5;
    game.player.cell = { ...cell };
    markExplored(game, 3.4);
  }
}

function placeKeeper(game, cell, facing = 1) {
  game.player.x = cell.x + 0.5;
  game.player.y = cell.y + 0.5;
  game.player.cell = { ...cell };
  game.player.target = null;
  game.player.facing = facing;
  game.player.moving = true;
  game.player.walkPhase = 2.1;
  markExplored(game, 3.4);
}

function placeWarden(warden, cell, chasing) {
  if (!warden) return;
  warden.x = cell.x + 0.5;
  warden.y = cell.y + 0.5;
  warden.cell = { ...cell };
  warden.target = null;
  warden.path = [];
  warden.chasing = chasing;
}

export function applyShot(game, name) {
  if (name === 'cover') {
    // Mid-run in the Violet Deep: key spent, gate open, a warden on the
    // keeper's heels, route to the beacon threaded in gold, map half inked.
    game.score = 8940;
    loadLevel(game, 4);
    const { maze } = game;
    maze.key.taken = true;
    maze.gate.open = true;
    const toKey = findPath(maze, maze.start, maze.key) || [];
    // Stand the keeper well inside the frame, route threading on to the exit.
    let at = Math.floor(maze.solution.length * 0.74);
    for (let i = Math.floor(maze.solution.length * 0.62); i < maze.solution.length - 6; i++) {
      const cell = maze.solution[i];
      if (cell.x >= 3 && cell.x <= maze.cols - 4 && cell.y >= 2 && cell.y <= maze.rows - 3) {
        at = i;
        break;
      }
    }
    const keeperCell = maze.solution[at];
    const keyToKeeper = findPath(maze, maze.key, keeperCell) || [];
    exploreAlong(game, [...toKey, ...keyToKeeper]);
    placeKeeper(game, keeperCell, 3);
    game.route = routeTo(game, maze.exit) || [];
    // Both wardens inside the frame: one hunting close behind the keeper,
    // one patrolling the far corridors.
    const behind = maze.solution[Math.max(0, at - 12)];
    placeWarden(game.wardens[0], behind, true);
    placeWarden(game.wardens[1], maze.solution[Math.floor(maze.solution.length * 0.3)], false);
    maze.stars.forEach((star, i) => { star.taken = i < 2; });
    game.starsFound = 2;
    game.steps = toKey.length + keyToKeeper.length;
    game.time = Math.round((game.steps / 6.3) * 10) / 10;
    game.flares = 1;
    game.oil = 64;
    setToast(game, 'Gate open — the beacon is close', 99);
    game.toast.age = 1;
    game.screen = 'playing';
  } else if (name === 'gate') {
    // Moss over Marble: brass key in hand, the barred gate mid-frame ahead,
    // a warden hunting behind. (This vault's gate sits in the middle of the
    // maze, where the doorway and its lock read clearly.)
    game.score = 11260;
    loadLevel(game, 5);
    const { maze } = game;
    maze.key.taken = true;
    game.hasKey = true;
    const toKey = findPath(maze, maze.start, maze.key) || [];
    // The gate bars the solution; stand three steps before it.
    let gateAt = maze.solution.findIndex(
      (cell) => cell.x === maze.gate.x && cell.y === maze.gate.y,
    );
    if (gateAt < 4) gateAt = Math.floor(maze.solution.length * 0.55);
    const keeperCell = maze.solution[Math.max(0, gateAt - 3)];
    maze.gate.open = true;
    const keyToKeeper = findPath(maze, maze.key, keeperCell) || [];
    maze.gate.open = false;
    exploreAlong(game, [...toKey, ...keyToKeeper]);
    placeKeeper(game, keeperCell, 0);
    game.route = routeTo(game, maze.solution[Math.min(maze.solution.length - 1, gateAt + 4)]) || [];
    placeWarden(game.wardens[0], maze.solution[Math.max(0, gateAt - 9)], true);
    placeWarden(game.wardens[1], maze.solution[Math.floor(maze.solution.length * 0.35)], false);
    maze.stars.forEach((star, i) => { star.taken = i < 2; });
    game.starsFound = 2;
    game.steps = toKey.length + keyToKeeper.length;
    game.time = Math.round((game.steps / 6.9) * 10) / 10;
    game.flares = 1;
    game.oil = 76;
    setToast(game, 'Brass key in hand — now the gate', 99);
    game.toast.age = 1;
    game.screen = 'playing';
  } else if (name === 'title') {
    loadLevel(game, 4);
    game.explored.fill(1);
    game.exploredCount = game.maze.cols * game.maze.rows;
    game.unlocked = 8;
    game.screen = 'title';
    game.toast = null;
  } else if (name === 'victory') {
    game.score = 18920;
    loadLevel(game, 7);
    game.explored.fill(1);
    game.exploredCount = game.maze.cols * game.maze.rows;
    game.maze.key.taken = true;
    game.maze.gate.open = true;
    placeKeeper(game, game.maze.exit, 2);
    game.player.moving = false;
    game.totals = { time: 298.6, steps: 1548, stars: 31, score: 18920 };
    game.time = 58.4;
    game.steps = 438;
    game.screen = 'victory';
    game.toast = null;
  }
}

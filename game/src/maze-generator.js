// maze-generator.js — builds one vault: a seeded maze (recursive backtracker,
// then braided so loops exist), with the exit at the far end of the longest
// route, a brass key hidden in a dead end, a locked gate across the true path,
// tide-stars in other dead ends, oil flasks, and warden spawn points.
// Everything is placed by distance fields, never by guessing, so a vault is
// always solvable and the key is always reachable before the gate.

import { DIRS, cellIndex, distanceField, findPath, inBounds } from './pathfinding.js';

function carvePassages(cols, rows, rng) {
  const walls = new Uint8Array(cols * rows).fill(15);
  const visited = new Uint8Array(cols * rows);
  const stack = [{ x: 0, y: rows - 1 }];
  visited[cellIndex({ cols }, 0, rows - 1)] = 1;
  while (stack.length > 0) {
    const cell = stack[stack.length - 1];
    const options = [];
    for (let i = 0; i < 4; i++) {
      const nx = cell.x + DIRS[i].dx;
      const ny = cell.y + DIRS[i].dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (!visited[ny * cols + nx]) options.push(i);
    }
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const dir = rng.pick(options);
    const nx = cell.x + DIRS[dir].dx;
    const ny = cell.y + DIRS[dir].dy;
    walls[cell.y * cols + cell.x] &= ~DIRS[dir].wall;
    walls[ny * cols + nx] &= ~DIRS[dir].opposite;
    visited[ny * cols + nx] = 1;
    stack.push({ x: nx, y: ny });
  }
  return walls;
}

// Knock through a share of dead-end walls so the vault has loops: a wrong turn
// can be escaped without retracing every step, and wardens can be dodged.
function braidLoops(cols, rows, walls, braid, rng) {
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      const open = 4 - [1, 2, 4, 8].filter((bit) => walls[i] & bit).length;
      if (open !== 1 || !rng.chance(braid)) continue;
      const candidates = [];
      for (let d = 0; d < 4; d++) {
        if (!(walls[i] & DIRS[d].wall)) continue;
        const nx = x + DIRS[d].dx;
        const ny = y + DIRS[d].dy;
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        candidates.push(d);
      }
      if (candidates.length === 0) continue;
      const dir = rng.pick(candidates);
      const nx = x + DIRS[dir].dx;
      const ny = y + DIRS[dir].dy;
      walls[i] &= ~DIRS[dir].wall;
      walls[ny * cols + nx] &= ~DIRS[dir].opposite;
    }
  }
}

function deadEnds(cols, rows, walls) {
  const ends = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      const open = 4 - [1, 2, 4, 8].filter((bit) => walls[i] & bit).length;
      if (open === 1) ends.push({ x, y });
    }
  }
  return ends;
}

function buildMaze(level, rng, braid) {
  const { cols, rows } = level;
  const walls = carvePassages(cols, rows, rng);
  braidLoops(cols, rows, walls, braid, rng);

  const maze = {
    cols,
    rows,
    walls,
    start: { x: 0, y: rows - 1 },
    exit: { x: cols - 1, y: 0 },
    gate: null,
    key: null,
    stars: [],
    flasks: [],
    wardenSpawns: [],
    solution: [],
    parSteps: 0,
    // The single passability rule every system shares: no wall, and the gate
    // edge (from either side) is shut until the brass key opens it.
    canCross(x, y, dir) {
      if (walls[y * cols + x] & DIRS[dir].wall) return false;
      const gate = this.gate;
      if (gate && !gate.open) {
        if (gate.x === x && gate.y === y && gate.dir === dir) return false;
        const gx = gate.x + DIRS[gate.dir].dx;
        const gy = gate.y + DIRS[gate.dir].dy;
        if (gx === x && gy === y && DIRS[gate.dir].opposite === DIRS[dir].wall) return false;
      }
      return true;
    },
  };

  // Exit: the reachable cell farthest from the start — the longest honest walk.
  const fromStart = distanceField(maze, maze.start);
  let best = -1;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const d = fromStart[y * cols + x];
      if (d > best) {
        best = d;
        maze.exit = { x, y };
      }
    }
  }
  maze.solution = findPath(maze, maze.start, maze.exit) || [];
  maze.parSteps = maze.solution.length;

  const used = new Set([`${maze.start.x},${maze.start.y}`, `${maze.exit.x},${maze.exit.y}`]);
  const ends = rng.shuffle(deadEnds(cols, rows, walls))
    .filter((c) => !used.has(`${c.x},${c.y}`));

  if (level.gate && maze.solution.length > 12) {
    // The gate must truly bar the way: with braided loops in the vault, only
    // a "bridge" edge — one whose removal strands the exit — will do. Try
    // edges on the true path from a little past halfway outward until one
    // separates the keeper from the beacon.
    const preferred = maze.solution.length * rng.range(0.5, 0.66);
    const order = maze.solution
      .map((cell, i) => i)
      .filter((i) => i >= 4 && i < maze.solution.length - 2)
      .sort((a, b) => Math.abs(a - preferred) - Math.abs(b - preferred));
    let placed = null;
    for (const at of order) {
      const before = maze.solution[at - 1] || maze.start;
      const after = maze.solution[at];
      let dir = 0;
      for (let i = 0; i < 4; i++) {
        if (before.x + DIRS[i].dx === after.x && before.y + DIRS[i].dy === after.y) dir = i;
      }
      const shut = new Set([
        `${before.x},${before.y},${dir}`,
        `${after.x},${after.y},${DIRS.findIndex((d) => d.wall === DIRS[dir].opposite)}`,
      ]);
      const reachable = distanceField(maze, maze.start, shut);
      if (reachable[maze.exit.y * cols + maze.exit.x] !== -1) continue; // a loop slips past
      let reachableCount = 0;
      for (const d of reachable) if (d >= 0) reachableCount++;
      if (reachableCount < cols * rows * 0.22) continue; // too little vault before the gate
      placed = { before, after, dir, shut, reachable };
      break;
    }
    if (placed) {
      const { before, dir, shut, reachable } = placed;
      maze.gate = { x: before.x, y: before.y, dir, open: false };

      // Key: a dead end on the keeper's side of the gate, off the true path
      // if the vault allows. The whole errand — start to key to beacon —
      // should run about a third longer than the true path: a real detour
      // that rewards exploring, never a backtracking expedition across the
      // whole vault (the farthest dead end can double a big vault's length).
      const onSolution = new Set(maze.solution.map((c) => `${c.x},${c.y}`));
      maze.gate.open = true;
      const fromExit = distanceField(maze, maze.exit);
      maze.gate.open = false;
      const targetRoute = maze.solution.length * 1.3;
      const keyScore = (c) => {
        const total = reachable[c.y * cols + c.x] + fromExit[c.y * cols + c.x];
        return -Math.abs(total - targetRoute) +
          (onSolution.has(`${c.x},${c.y}`) ? 0 : 10);
      };
      let keyCandidates = ends.filter((c) => {
        const d = reachable[c.y * cols + c.x];
        return d > 4 && fromExit[c.y * cols + c.x] > 0;
      });
      if (keyCandidates.length === 0) {
        keyCandidates = ends.filter((c) => reachable[c.y * cols + c.x] > 4);
      }
      keyCandidates.sort((a, b) => keyScore(b) - keyScore(a));
      const keyCell = keyCandidates[0] || maze.solution[2];
      maze.key = { x: keyCell.x, y: keyCell.y, taken: false };
      used.add(`${keyCell.x},${keyCell.y}`);
      // Par covers the detour: start -> key -> exit with the gate open.
      const toKey = findPath(maze, maze.start, maze.key, shut) || [];
      maze.gate.open = true;
      const keyToExit = findPath(maze, maze.key, maze.exit) || [];
      maze.gate.open = false;
      maze.parSteps = toKey.length + keyToExit.length;
    }
  }

  // Tide-stars reward exploring dead ends; spread them by preferring far ones.
  const starCells = ends
    .filter((c) => !used.has(`${c.x},${c.y}`))
    .sort((a, b) => fromStart[b.y * cols + b.x] - fromStart[a.y * cols + a.x]);
  for (const cell of starCells.slice(0, level.stars)) {
    maze.stars.push({ x: cell.x, y: cell.y, taken: false });
    used.add(`${cell.x},${cell.y}`);
  }

  // Oil flasks sit mid-vault, off the start, where a dimming lantern needs them.
  if (level.oil) {
    const flaskCells = [];
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const d = fromStart[y * cols + x];
        if (d > maze.parSteps * 0.3 && !used.has(`${x},${y}`)) flaskCells.push({ x, y, d });
      }
    }
    for (const cell of rng.shuffle(flaskCells).slice(0, 2)) {
      maze.flasks.push({ x: cell.x, y: cell.y, taken: false });
      used.add(`${cell.x},${cell.y}`);
    }
  }

  // Wardens wake far from the start and spread apart from each other.
  let spawnPool = [];
  for (const threshold of [maze.parSteps * 0.4, maze.parSteps * 0.25, 10]) {
    spawnPool = [];
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        if (fromStart[y * cols + x] > threshold && !used.has(`${x},${y}`)) {
          spawnPool.push({ x, y });
        }
      }
    }
    if (spawnPool.length >= level.wardens * 3) break;
  }
  for (const cell of rng.shuffle(spawnPool)) {
    if (maze.wardenSpawns.length >= level.wardens) break;
    const spread = maze.wardenSpawns.every(
      (s) => Math.abs(s.x - cell.x) + Math.abs(s.y - cell.y) > Math.max(cols, rows) / 3,
    );
    if (spread) maze.wardenSpawns.push(cell);
  }
  while (maze.wardenSpawns.length < level.wardens && spawnPool.length > 0) {
    maze.wardenSpawns.push(spawnPool.pop());
  }

  return maze;
}

// A vault with a gate needs a bridge edge for the gate to bar; a heavily
// braided maze sometimes has none in the right place. Rebuild with fewer
// loops until one does — still fully deterministic for a given seed.
export function generateMaze(level, rng) {
  let maze = buildMaze(level, rng, level.braid);
  for (let attempt = 1; level.gate && !maze.gate && attempt <= 8; attempt++) {
    maze = buildMaze(level, rng, level.braid * Math.pow(0.5, attempt));
  }
  return maze;
}

export { inBounds };

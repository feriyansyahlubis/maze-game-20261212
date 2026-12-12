// pathfinding.js — breadth-first search over the maze grid. One job: answer
// "how far / which way" for the click-to-walk route, the wardens' hunting,
// placing the exit and key, and the par time. Walls and the locked gate are
// read through maze.canCross so every caller agrees on what is passable.

export const DIRS = [
  { name: 'north', dx: 0, dy: -1, wall: 1, opposite: 4 },
  { name: 'east', dx: 1, dy: 0, wall: 2, opposite: 8 },
  { name: 'south', dx: 0, dy: 1, wall: 4, opposite: 1 },
  { name: 'west', dx: -1, dy: 0, wall: 8, opposite: 2 },
];

export function cellIndex(maze, x, y) {
  return y * maze.cols + x;
}

export function inBounds(maze, x, y) {
  return x >= 0 && y >= 0 && x < maze.cols && y < maze.rows;
}

// Distances from one cell to everywhere reachable; -1 where unreachable.
// `blockedEdge` optionally names one extra impassable edge (the locked gate),
// as "x,y,dirIndex" keys in a Set, so placement can ask "reachable without
// opening the gate?" before the gate exists in play.
export function distanceField(maze, start, blockedEdges = null) {
  const dist = new Int32Array(maze.cols * maze.rows).fill(-1);
  const queue = [start];
  dist[cellIndex(maze, start.x, start.y)] = 0;
  for (let head = 0; head < queue.length; head++) {
    const cell = queue[head];
    const d = dist[cellIndex(maze, cell.x, cell.y)];
    for (let i = 0; i < 4; i++) {
      if (!maze.canCross(cell.x, cell.y, i)) continue;
      if (blockedEdges && blockedEdges.has(`${cell.x},${cell.y},${i}`)) continue;
      const nx = cell.x + DIRS[i].dx;
      const ny = cell.y + DIRS[i].dy;
      if (!inBounds(maze, nx, ny)) continue;
      const ni = cellIndex(maze, nx, ny);
      if (dist[ni] !== -1) continue;
      dist[ni] = d + 1;
      queue.push({ x: nx, y: ny });
    }
  }
  return dist;
}

// The shortest route from start to goal as a list of cells (goal last, start
// excluded), or null when there is none. Used for click-to-walk and wardens.
export function findPath(maze, start, goal, blockedEdges = null) {
  if (start.x === goal.x && start.y === goal.y) return [];
  const cameFrom = new Int32Array(maze.cols * maze.rows).fill(-2);
  const queue = [start];
  cameFrom[cellIndex(maze, start.x, start.y)] = -1;
  for (let head = 0; head < queue.length; head++) {
    const cell = queue[head];
    for (let i = 0; i < 4; i++) {
      if (!maze.canCross(cell.x, cell.y, i)) continue;
      if (blockedEdges && blockedEdges.has(`${cell.x},${cell.y},${i}`)) continue;
      const nx = cell.x + DIRS[i].dx;
      const ny = cell.y + DIRS[i].dy;
      if (!inBounds(maze, nx, ny)) continue;
      const ni = cellIndex(maze, nx, ny);
      if (cameFrom[ni] !== -2) continue;
      cameFrom[ni] = cellIndex(maze, cell.x, cell.y);
      if (nx === goal.x && ny === goal.y) {
        const path = [];
        let at = ni;
        while (at !== -1 && at !== cellIndex(maze, start.x, start.y)) {
          path.push({ x: at % maze.cols, y: Math.floor(at / maze.cols) });
          at = cameFrom[at];
        }
        return path.reverse();
      }
      queue.push({ x: nx, y: ny });
    }
  }
  return null;
}

// Which compass direction steps from one cell to an adjacent one (or -1).
export function directionBetween(from, to) {
  for (let i = 0; i < 4; i++) {
    if (from.x + DIRS[i].dx === to.x && from.y + DIRS[i].dy === to.y) return i;
  }
  return -1;
}

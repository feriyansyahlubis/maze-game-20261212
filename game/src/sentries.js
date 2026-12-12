// sentries.js — the wardens: violet shades that drift the vault on patrol and
// hunt when the keeper's lantern comes within scent. They pathfind honestly
// through the same corridors (and are stopped by the same locked gate), move
// slower than a sprint, and recoil from flares — a threat you out-think and
// out-run, never a wall of unavoidable damage.

import { WARDEN } from './config.js';
import { distanceField, findPath } from './pathfinding.js';

export function makeWardens(maze) {
  return maze.wardenSpawns.map((spawn, i) => ({
    x: spawn.x + 0.5,
    y: spawn.y + 0.5,
    cell: { ...spawn },
    target: null,
    path: [],
    stun: 0,
    alert: 0,
    chasing: false,
    repathIn: i * 0.13,
    wailCooldown: 0,
    phase: i * 1.7,
  }));
}

function pickPatrolCell(game, warden) {
  const { maze, rng } = game;
  for (let tries = 0; tries < 24; tries++) {
    const cell = { x: rng.int(0, maze.cols - 1), y: rng.int(0, maze.rows - 1) };
    const path = findPath(maze, warden.cell, cell);
    if (path && path.length >= 6) return path;
  }
  return [];
}

export function updateWardens(game, dt) {
  const { maze, player } = game;
  if (game.wardens.length === 0) return;
  // One distance field from the keeper answers every warden's "can I scent
  // them, and how far" — cheaper and fairer than per-warden guesses.
  const scent = distanceField(maze, player.cell);

  for (const warden of game.wardens) {
    warden.phase += dt * 2.4;
    warden.wailCooldown = Math.max(0, warden.wailCooldown - dt);
    if (warden.stun > 0) {
      warden.stun -= dt;
      continue;
    }

    warden.repathIn -= dt;
    const scentDist = scent[warden.cell.y * maze.cols + warden.cell.x];
    const hunting = scentDist >= 0 && scentDist <= WARDEN.senseRadiusCells;
    if (hunting && !warden.chasing) {
      // The hunt is telegraphed: the warden rears up and wails for a beat
      // before it moves, so a keeper who is watching can break away.
      warden.alert = 0.55;
      if (warden.wailCooldown <= 0) {
        warden.wailCooldown = 5;
        game.events.push({ type: 'wardenNear', cell: { ...warden.cell } });
      }
    }
    warden.chasing = hunting;
    if (warden.alert > 0) {
      warden.alert -= dt;
      const adx = warden.x - player.x;
      const ady = warden.y - player.y;
      if (game.invulnerable <= 0 && adx * adx + ady * ady < 0.22) {
        game.events.push({ type: 'caughtCheck', cell: { ...warden.cell } });
      }
      continue;
    }

    if (warden.repathIn <= 0) {
      warden.repathIn = hunting ? 0.35 : 1.2;
      if (hunting) {
        const path = findPath(maze, warden.cell, player.cell);
        if (path) warden.path = path;
      } else if (warden.path.length === 0) {
        warden.path = pickPatrolCell(game, warden);
      }
    }

    const speed = hunting ? WARDEN.chaseCellsPerSecond : WARDEN.patrolCellsPerSecond;
    let remaining = speed * dt;
    let guard = 0;
    while (remaining > 0 && guard++ < 4) {
      if (!warden.target) {
        if (warden.path.length === 0) break;
        warden.target = warden.path.shift();
      }
      const tx = warden.target.x + 0.5;
      const ty = warden.target.y + 0.5;
      const dx = tx - warden.x;
      const dy = ty - warden.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= remaining) {
        warden.x = tx;
        warden.y = ty;
        warden.cell = { ...warden.target };
        warden.target = null;
        remaining -= dist;
      } else {
        warden.x += (dx / dist) * remaining;
        warden.y += (dy / dist) * remaining;
        remaining = 0;
      }
    }

    const dx = warden.x - player.x;
    const dy = warden.y - player.y;
    // A touch, not a proximity field: slipping past at a junction is possible.
    if (game.invulnerable <= 0 && dx * dx + dy * dy < 0.22) {
      game.events.push({ type: 'caughtCheck', cell: { ...warden.cell } });
    }
  }
}

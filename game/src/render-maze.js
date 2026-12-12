// render-maze.js — draws the vault itself: chequered stone floor, walls that
// brighten where the lantern has been, the barred gate, the beacon exit, and
// the darkness the lantern pushes back. Unexplored stone stays faintly visible
// (a maze you can read) while explored ground is warm and clear (a map that
// fills as you go); the minimap in render-hud.js shows only what is explored.

import { INK, LEVELS, VIEW } from './config.js';
import { DIRS } from './pathfinding.js';

export function drawBackdrop(ctx, game) {
  const theme = LEVELS[game.levelIndex].theme;
  const gradient = ctx.createRadialGradient(
    VIEW.width / 2, VIEW.height / 2, 120,
    VIEW.width / 2, VIEW.height / 2, VIEW.width * 0.72,
  );
  gradient.addColorStop(0, '#101a30');
  gradient.addColorStop(1, theme.fog);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function isExplored(game, x, y) {
  const { maze } = game;
  if (x < 0 || y < 0 || x >= maze.cols || y >= maze.rows) return false;
  return game.explored[y * maze.cols + x] === 1;
}

export function drawFloor(ctx, game) {
  const { maze, layout } = game;
  const theme = LEVELS[game.levelIndex].theme;
  const { cell, ox, oy } = layout;

  // A stone plinth under the whole vault so the maze reads as one carved slab.
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = theme.floorB;
  roundRect(ctx, ox - 10, oy - 10, cell * maze.cols + 20, cell * maze.rows + 20, 14);
  ctx.fill();
  ctx.restore();

  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const px = ox + x * cell;
      const py = oy + y * cell;
      ctx.fillStyle = (x + y) % 2 === 0 ? theme.floorA : theme.floorB;
      ctx.fillRect(px, py, cell, cell);
      if (isExplored(game, x, y)) {
        // Ground the lantern has touched keeps a warm memory of the light.
        ctx.fillStyle = 'rgba(255, 196, 110, 0.13)';
        ctx.fillRect(px, py, cell, cell);
      } else {
        ctx.fillStyle = 'rgba(2, 4, 10, 0.42)';
        ctx.fillRect(px, py, cell, cell);
      }
    }
  }

  // The keeper's starting stair, so "back to the stair" has a visible home.
  const sx = ox + (maze.start.x + 0.5) * cell;
  const sy = oy + (maze.start.y + 0.5) * cell;
  ctx.strokeStyle = 'rgba(159, 178, 204, 0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const w = cell * (0.62 - i * 0.16);
    ctx.strokeRect(sx - w / 2, sy - w / 2 + i * 2, w, w * 0.7);
  }
}

function wallSegment(ctx, x1, y1, x2, y2, width, colour) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

export function drawWalls(ctx, game) {
  const { maze, layout } = game;
  const theme = LEVELS[game.levelIndex].theme;
  const { cell, ox, oy } = layout;
  const thick = Math.max(5, cell * 0.24);

  const segments = [];
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const walls = maze.walls[y * maze.cols + x];
      const px = ox + x * cell;
      const py = oy + y * cell;
      if (walls & 1) segments.push({ x1: px, y1: py, x2: px + cell, y2: py, near: isExplored(game, x, y) || isExplored(game, x, y - 1) });
      if (walls & 8) segments.push({ x1: px, y1: py, x2: px, y2: py + cell, near: isExplored(game, x, y) || isExplored(game, x - 1, y) });
      if (x === maze.cols - 1 && (walls & 2)) segments.push({ x1: px + cell, y1: py, x2: px + cell, y2: py + cell, near: isExplored(game, x, y) });
      if (y === maze.rows - 1 && (walls & 4)) segments.push({ x1: px, y1: py + cell, x2: px + cell, y2: py + cell, near: isExplored(game, x, y) });
    }
  }

  // Shadow pass, stone pass, lit top edge — walls read as raised carved stone.
  for (const s of segments) {
    ctx.globalAlpha = s.near ? 0.55 : 0.3;
    wallSegment(ctx, s.x1, s.y1 + thick * 0.32, s.x2, s.y2 + thick * 0.32, thick, 'rgba(0,0,0,0.8)');
  }
  for (const s of segments) {
    ctx.globalAlpha = s.near ? 1 : 0.42;
    wallSegment(ctx, s.x1, s.y1, s.x2, s.y2, thick, theme.wall);
  }
  for (const s of segments) {
    ctx.globalAlpha = s.near ? 0.95 : 0.4;
    wallSegment(ctx, s.x1, s.y1 - thick * 0.22, s.x2, s.y2 - thick * 0.22, thick * 0.42, theme.wallTop);
  }
  ctx.globalAlpha = 1;
}

export function drawGate(ctx, game) {
  const { maze, layout } = game;
  if (!maze.gate || maze.gate.open) return;
  const { cell, ox, oy } = layout;
  const gate = maze.gate;
  const cx = ox + (gate.x + 0.5 + DIRS[gate.dir].dx * 0.5) * cell;
  const cy = oy + (gate.y + 0.5 + DIRS[gate.dir].dy * 0.5) * cell;
  const vertical = DIRS[gate.dir].dx !== 0; // gate across an east/west step stands vertical
  const half = cell * 0.52;

  ctx.save();
  ctx.translate(cx, cy);
  if (!vertical) ctx.rotate(Math.PI / 2);
  // A barred gate that reads at thumbnail size: a dark iron frame filling
  // the doorway, five upright bars, two crossbars, and a brass lock.
  const depth = cell * 0.34;
  ctx.fillStyle = 'rgba(8, 10, 18, 0.88)';
  ctx.fillRect(-depth / 2, -half, depth, half * 2);
  ctx.strokeStyle = '#565f73';
  ctx.lineWidth = Math.max(3, cell * 0.1);
  ctx.lineCap = 'round';
  ctx.strokeRect(-depth / 2, -half, depth, half * 2);
  ctx.strokeStyle = '#aeb9cc';
  ctx.lineWidth = Math.max(2.6, cell * 0.075);
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(-depth * 0.32, i * half * 0.42);
    ctx.lineTo(depth * 0.32, i * half * 0.42);
    ctx.stroke();
  }
  // Uprights run the long way of the doorway.
  ctx.strokeStyle = '#c7d2e4';
  for (const off of [-depth * 0.32, 0, depth * 0.32]) {
    ctx.beginPath();
    ctx.moveTo(off, -half);
    ctx.lineTo(off, half);
    ctx.stroke();
  }
  const lockGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, cell * 0.5);
  lockGlow.addColorStop(0, 'rgba(255, 201, 77, 0.55)');
  lockGlow.addColorStop(1, 'rgba(255, 201, 77, 0)');
  ctx.fillStyle = lockGlow;
  ctx.beginPath();
  ctx.arc(0, 0, cell * 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = INK.gold;
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(7, cell * 0.19), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7a5210';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#3a2405';
  ctx.beginPath();
  ctx.arc(0, -cell * 0.035, Math.max(2.6, cell * 0.065), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-cell * 0.032, 0, cell * 0.064, cell * 0.13);
  ctx.restore();

  // A GATE label, like EXIT and KEY, so the goal chain reads at a glance.
  ctx.font = `700 ${Math.max(10, cell * 0.26)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const labelW = ctx.measureText('GATE').width + 12;
  const labelY = cy - half - Math.max(11, cell * 0.3);
  ctx.fillStyle = 'rgba(20, 24, 38, 0.92)';
  roundRect(ctx, cx - labelW / 2, labelY - 9, labelW, 18, 9);
  ctx.fill();
  ctx.strokeStyle = 'rgba(174, 185, 204, 0.8)';
  ctx.lineWidth = 1.2;
  roundRect(ctx, cx - labelW / 2, labelY - 9, labelW, 18, 9);
  ctx.stroke();
  ctx.fillStyle = '#dbe5f5';
  ctx.fillText('GATE', cx, labelY + 1);
}

export function drawBeaconExit(ctx, game) {
  const { maze, layout, clock } = game;
  const { cell, ox, oy } = layout;
  const cx = ox + (maze.exit.x + 0.5) * cell;
  const cy = oy + (maze.exit.y + 0.5) * cell;
  const pulse = 0.82 + Math.sin(clock * 3.2) * 0.18;

  // A shaft of beacon light, visible across the vault: the way out, marked.
  const beam = ctx.createLinearGradient(cx, cy - cell * 3.4, cx, cy);
  beam.addColorStop(0, 'rgba(255, 201, 77, 0)');
  beam.addColorStop(1, `rgba(255, 201, 77, ${0.34 * pulse})`);
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(cx - cell * 0.16, cy);
  ctx.lineTo(cx + cell * 0.16, cy);
  ctx.lineTo(cx + cell * 0.55, cy - cell * 3.4);
  ctx.lineTo(cx - cell * 0.55, cy - cell * 3.4);
  ctx.closePath();
  ctx.fill();

  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, cell * 1.5 * pulse);
  glow.addColorStop(0, 'rgba(255, 220, 130, 0.85)');
  glow.addColorStop(0.45, 'rgba(255, 180, 60, 0.32)');
  glow.addColorStop(1, 'rgba(255, 180, 60, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, cell * 1.5 * pulse, 0, Math.PI * 2);
  ctx.fill();

  // The arched beacon door itself.
  const w = cell * 0.58;
  const h = cell * 0.78;
  ctx.fillStyle = '#5a3a10';
  archPath(ctx, cx, cy + h / 2, w + 7, h + 7);
  ctx.fill();
  const doorGlow = ctx.createLinearGradient(cx, cy - h / 2, cx, cy + h / 2);
  doorGlow.addColorStop(0, '#ffe9a8');
  doorGlow.addColorStop(1, INK.goldDeep);
  ctx.fillStyle = doorGlow;
  archPath(ctx, cx, cy + h / 2, w, h);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90, 58, 16, 0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy - h / 2 + 4);
  ctx.lineTo(cx, cy + h / 2);
  ctx.stroke();

  // EXIT label so the goal is unambiguous even in a thumbnail.
  ctx.font = `700 ${Math.max(11, cell * 0.3)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const labelW = ctx.measureText('EXIT').width + 14;
  const labelY = cy - h / 2 - Math.max(12, cell * 0.34);
  ctx.fillStyle = 'rgba(58, 36, 5, 0.92)';
  roundRect(ctx, cx - labelW / 2, labelY - 10, labelW, 20, 10);
  ctx.fill();
  ctx.strokeStyle = INK.gold;
  ctx.lineWidth = 1.4;
  roundRect(ctx, cx - labelW / 2, labelY - 10, labelW, 20, 10);
  ctx.stroke();
  ctx.fillStyle = INK.gold;
  ctx.fillText('EXIT', cx, labelY + 1);
}

function archPath(ctx, cx, baseY, w, h) {
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, baseY);
  ctx.lineTo(cx - w / 2, baseY - h + w / 2);
  ctx.arc(cx, baseY - h + w / 2, w / 2, Math.PI, 0);
  ctx.lineTo(cx + w / 2, baseY);
  ctx.closePath();
}

export function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.arcTo(x + w, y, x + w, y + radius, radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.arcTo(x + w, y + h, x + w - radius, y + h, radius);
  ctx.lineTo(x + radius, y + h);
  ctx.arcTo(x, y + h, x, y + h - radius, radius);
  ctx.lineTo(x, y + radius);
  ctx.arcTo(x, y, x + radius, y, radius);
  ctx.closePath();
}

// Darkness with a lantern-shaped hole, plus warm light spilling on the stone.
// Drawn on an offscreen layer so the hole can be cut with destination-out.
let darknessLayer = null;
export function drawLanternDarkness(ctx, game, radiusCells) {
  const { layout, player } = game;
  if (!darknessLayer) {
    darknessLayer = document.createElement('canvas');
    darknessLayer.width = VIEW.width;
    darknessLayer.height = VIEW.height;
  }
  const layer = darknessLayer.getContext('2d');
  const px = layout.ox + player.x * layout.cell;
  const py = layout.oy + player.y * layout.cell;
  const radius = radiusCells * layout.cell;
  const flicker = 1 + Math.sin(game.clock * 11) * 0.012 + Math.sin(game.clock * 23.7) * 0.01;

  layer.clearRect(0, 0, VIEW.width, VIEW.height);
  layer.fillStyle = 'rgba(3, 5, 14, 0.34)';
  layer.fillRect(0, 0, VIEW.width, VIEW.height);
  layer.globalCompositeOperation = 'destination-out';
  const hole = layer.createRadialGradient(px, py, radius * 0.25, px, py, radius * flicker);
  hole.addColorStop(0, 'rgba(0,0,0,1)');
  hole.addColorStop(0.72, 'rgba(0,0,0,0.88)');
  hole.addColorStop(1, 'rgba(0,0,0,0)');
  layer.fillStyle = hole;
  layer.beginPath();
  layer.arc(px, py, radius * flicker, 0, Math.PI * 2);
  layer.fill();
  layer.globalCompositeOperation = 'source-over';
  ctx.drawImage(darknessLayer, 0, 0);

  // Warm spill of lamplight on the floor around the keeper.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const spill = ctx.createRadialGradient(px, py, 4, px, py, radius * 0.92 * flicker);
  spill.addColorStop(0, 'rgba(255, 190, 90, 0.34)');
  spill.addColorStop(0.6, 'rgba(255, 160, 60, 0.13)');
  spill.addColorStop(1, 'rgba(255, 160, 60, 0)');
  ctx.fillStyle = spill;
  ctx.beginPath();
  ctx.arc(px, py, radius * 0.92 * flicker, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (game.flash > 0) {
    ctx.fillStyle = `rgba(255, 240, 200, ${game.flash * 0.4})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
}

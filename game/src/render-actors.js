// render-actors.js — the living things and the treasures: the hooded lantern
// keeper, the violet wardens, the brass key, tide-stars, oil flasks, and the
// dotted route the keeper is about to walk. All shapes are drawn in code —
// no sprites — so the art is the game's own.

import { INK } from './config.js';

function cellXY(game, x, y) {
  return {
    x: game.layout.ox + x * game.layout.cell,
    y: game.layout.oy + y * game.layout.cell,
  };
}

// The clicked route (and its hover preview) as a dotted golden thread.
export function drawRoute(ctx, game) {
  const { layout, player } = game;
  const drawThread = (cells, alpha, width) => {
    if (!cells || cells.length === 0) return;
    ctx.save();
    ctx.strokeStyle = `rgba(255, 201, 77, ${alpha})`;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.setLineDash([1, layout.cell * 0.34]);
    ctx.beginPath();
    const start = cellXY(game, player.x, player.y);
    ctx.moveTo(start.x, start.y);
    if (player.target) {
      const t = cellXY(game, player.target.x + 0.5, player.target.y + 0.5);
      ctx.lineTo(t.x, t.y);
    }
    for (const cell of cells) {
      const p = cellXY(game, cell.x + 0.5, cell.y + 0.5);
      ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
    const end = cells[cells.length - 1];
    const ep = cellXY(game, end.x + 0.5, end.y + 0.5);
    ctx.setLineDash([]);
    ctx.strokeStyle = `rgba(255, 201, 77, ${alpha + 0.25})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ep.x, ep.y, layout.cell * 0.3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  };
  if (game.screen === 'playing') {
    drawThread(game.hoverRoute, 0.4, Math.max(3, layout.cell * 0.11));
    drawThread(game.route, 0.75, Math.max(3.5, layout.cell * 0.13));
  }
  if (game.hoverCell && game.screen === 'playing') {
    const p = cellXY(game, game.hoverCell.x, game.hoverCell.y);
    ctx.strokeStyle = 'rgba(255, 231, 170, 0.65)';
    ctx.lineWidth = 2;
    ctx.strokeRect(p.x + 2, p.y + 2, layout.cell - 4, layout.cell - 4);
  }
}

export function drawPickups(ctx, game) {
  const { maze, layout, clock } = game;
  const cell = layout.cell;

  for (const star of maze.stars) {
    if (star.taken) continue;
    const p = cellXY(game, star.x + 0.5, star.y + 0.5);
    const bob = Math.sin(clock * 2.6 + star.x * 1.3 + star.y) * cell * 0.05;
    drawSparkle(ctx, p.x, p.y + bob, cell * 0.3, INK.starCyan, clock * 1.4 + star.x);
  }

  for (const flask of maze.flasks) {
    if (flask.taken) continue;
    const p = cellXY(game, flask.x + 0.5, flask.y + 0.5);
    const bob = Math.sin(clock * 2.2 + flask.x) * cell * 0.04;
    ctx.save();
    ctx.translate(p.x, p.y + bob);
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, cell * 0.55);
    glow.addColorStop(0, 'rgba(255, 170, 70, 0.5)');
    glow.addColorStop(1, 'rgba(255, 170, 70, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, cell * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a5a24';
    ctx.fillRect(-cell * 0.07, -cell * 0.3, cell * 0.14, cell * 0.14);
    ctx.fillStyle = '#e08a1e';
    ctx.beginPath();
    ctx.arc(0, cell * 0.06, cell * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.arc(-cell * 0.06, 0, cell * 0.07, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (maze.key && !maze.key.taken) {
    const p = cellXY(game, maze.key.x + 0.5, maze.key.y + 0.5);
    const bob = Math.sin(clock * 3) * cell * 0.06;
    ctx.save();
    ctx.translate(p.x, p.y + bob);
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, cell * 0.85);
    glow.addColorStop(0, 'rgba(255, 215, 106, 0.65)');
    glow.addColorStop(1, 'rgba(255, 215, 106, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, cell * 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(-0.6 + Math.sin(clock * 2) * 0.12);
    drawKeyShape(ctx, cell * 0.34, INK.keyGold);
    ctx.restore();
    // A small KEY label, like EXIT, so the goal chain reads at a glance.
    ctx.font = `700 ${Math.max(10, cell * 0.26)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const w = ctx.measureText('KEY').width + 12;
    const ly = p.y - cell * 0.52;
    ctx.fillStyle = 'rgba(58, 36, 5, 0.9)';
    ctx.beginPath();
    ctx.roundRect(p.x - w / 2, ly - 9, w, 18, 9);
    ctx.fill();
    ctx.fillStyle = INK.keyGold;
    ctx.fillText('KEY', p.x, ly + 1);
  }
}

export function drawKeyShape(ctx, size, colour) {
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.lineWidth = Math.max(2.5, size * 0.22);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-size * 0.55, 0, size * 0.42, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-size * 0.15, 0);
  ctx.lineTo(size * 0.95, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(size * 0.55, 0);
  ctx.lineTo(size * 0.55, size * 0.42);
  ctx.moveTo(size * 0.92, 0);
  ctx.lineTo(size * 0.92, size * 0.55);
  ctx.stroke();
}

function drawSparkle(ctx, x, y, size, colour, spin) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(spin * 0.35);
  const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, size * 1.7);
  glow.addColorStop(0, 'rgba(127, 231, 220, 0.55)');
  glow.addColorStop(1, 'rgba(127, 231, 220, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, size * 1.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colour;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const r = i % 2 === 0 ? size : size * 0.34;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#eafffb';
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// The keeper: teal cloak, cream hood, and the lantern swinging at their side.
export function drawKeeper(ctx, game) {
  const { layout, player, clock } = game;
  const cell = layout.cell;
  const p = cellXY(game, player.x, player.y);
  const bob = player.moving ? Math.abs(Math.sin(player.walkPhase)) * cell * 0.07 : Math.sin(clock * 2) * cell * 0.02;
  // Facing reads in all four directions: west mirrors east, south shows the
  // face front-on, and north shows the back of the hood with no face at all.
  const flip = player.facing === 3 ? -1 : 1;
  const facingNorth = player.facing === 0;
  const facingSouth = player.facing === 2;
  const blink = game.invulnerable > 0 && Math.floor(clock * 10) % 2 === 0;

  ctx.save();
  ctx.translate(p.x, p.y);
  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(0, cell * 0.36, cell * 0.3, cell * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();
  if (blink) ctx.globalAlpha = 0.45;
  ctx.scale(flip, 1);
  ctx.translate(0, -bob);

  const s = cell;
  // Cloak: a bell of deep teal with a gold clasp.
  const cloak = ctx.createLinearGradient(0, -s * 0.42, 0, s * 0.4);
  cloak.addColorStop(0, '#1f7a72');
  cloak.addColorStop(1, '#0e3d42');
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.44);
  ctx.quadraticCurveTo(s * 0.34, -s * 0.3, s * 0.36, s * 0.34);
  ctx.quadraticCurveTo(s * 0.18, s * 0.42, 0, s * 0.36);
  ctx.quadraticCurveTo(-s * 0.18, s * 0.42, -s * 0.36, s * 0.34);
  ctx.quadraticCurveTo(-s * 0.34, -s * 0.3, 0, -s * 0.44);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 201, 77, 0.75)';
  ctx.lineWidth = Math.max(1.6, s * 0.045);
  ctx.beginPath();
  ctx.moveTo(-s * 0.3, s * 0.3);
  ctx.quadraticCurveTo(0, s * 0.42, s * 0.3, s * 0.3);
  ctx.stroke();

  // Hood and face in shadow, eyes catching the lamplight. Heading north the
  // hood's back and its seam are all you see; heading south the face turns
  // to you, eyes wider apart.
  ctx.fillStyle = '#f3e5c3';
  ctx.beginPath();
  ctx.arc(0, -s * 0.3, s * 0.21, 0, Math.PI * 2);
  ctx.fill();
  if (facingNorth) {
    ctx.strokeStyle = 'rgba(146, 118, 72, 0.85)';
    ctx.lineWidth = Math.max(1.6, s * 0.04);
    ctx.beginPath();
    ctx.arc(0, -s * 0.3, s * 0.13, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.5);
    ctx.lineTo(0, -s * 0.16);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#20303e';
    ctx.beginPath();
    ctx.arc(facingSouth ? 0 : s * 0.03, -s * 0.28, s * 0.155, 0, Math.PI * 2);
    ctx.fill();
    const eyeSpread = facingSouth ? s * 0.07 : s * 0.055;
    const eyeShift = facingSouth ? 0 : s * 0.025;
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(eyeShift + eyeSpread, -s * 0.3, Math.max(1.8, s * 0.04), 0, Math.PI * 2);
    ctx.arc(eyeShift - eyeSpread, -s * 0.3, Math.max(1.8, s * 0.04), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = INK.gold;
  ctx.beginPath();
  ctx.arc(0, -s * 0.08, Math.max(2.4, s * 0.06), 0, Math.PI * 2);
  ctx.fill();

  // The lantern, swinging with the walk: tucked behind heading north, held
  // out front heading south, at the keeper's side heading east or west.
  const swing = player.moving ? Math.sin(player.walkPhase) * 0.4 : Math.sin(clock * 1.8) * 0.12;
  const lanternHome = facingNorth ? { x: 0.3, y: 0.2 }
    : facingSouth ? { x: 0.34, y: 0.18 }
    : { x: 0.42, y: 0.08 };
  const lx = s * lanternHome.x + Math.sin(swing) * s * 0.1;
  const ly = s * lanternHome.y + Math.cos(swing) * s * 0.04;
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = Math.max(1.8, s * 0.04);
  ctx.beginPath();
  ctx.moveTo(s * 0.2, -s * 0.05);
  ctx.lineTo(lx, ly - s * 0.14);
  ctx.stroke();
  const lampGlow = ctx.createRadialGradient(lx, ly, 1, lx, ly, s * 0.62);
  lampGlow.addColorStop(0, 'rgba(255, 224, 150, 0.95)');
  lampGlow.addColorStop(0.4, 'rgba(255, 180, 70, 0.45)');
  lampGlow.addColorStop(1, 'rgba(255, 180, 70, 0)');
  ctx.fillStyle = lampGlow;
  ctx.beginPath();
  ctx.arc(lx, ly, s * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2c14';
  ctx.beginPath();
  ctx.roundRect(lx - s * 0.11, ly - s * 0.15, s * 0.22, s * 0.3, s * 0.05);
  ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.roundRect(lx - s * 0.075, ly - s * 0.1, s * 0.15, s * 0.2, s * 0.04);
  ctx.fill();
  ctx.fillStyle = '#fff6d8';
  ctx.beginPath();
  ctx.ellipse(lx, ly + s * 0.01, s * 0.04, s * 0.075, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// A warden: a tall violet shade with a tattered hem and two cold eyes.
// Eyes flare white when it has scented the keeper.
export function drawWardens(ctx, game) {
  const { layout } = game;
  const cell = layout.cell;
  for (const warden of game.wardens) {
    const p = cellXY(game, warden.x, warden.y);
    const hover = Math.sin(warden.phase) * cell * 0.06;
    ctx.save();
    ctx.translate(p.x, p.y + hover);
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(0, cell * 0.4 - hover, cell * 0.28, cell * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();

    const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, cell * 0.85);
    aura.addColorStop(0, warden.chasing ? 'rgba(255, 107, 94, 0.4)' : 'rgba(150, 100, 255, 0.34)');
    aura.addColorStop(1, 'rgba(150, 100, 255, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, cell * 0.85, 0, Math.PI * 2);
    ctx.fill();

    const s = cell;
    const body = ctx.createLinearGradient(0, -s * 0.5, 0, s * 0.42);
    body.addColorStop(0, warden.stun > 0 ? '#7a68a3' : '#8b5cf6');
    body.addColorStop(1, 'rgba(67, 38, 120, 0.95)');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.52);
    ctx.quadraticCurveTo(s * 0.36, -s * 0.42, s * 0.34, s * 0.1);
    // Tattered hem: a row of wavering points.
    const points = 5;
    for (let i = 0; i <= points; i++) {
      const px = s * 0.34 - (i / points) * s * 0.68;
      const py = s * (0.34 + ((i % 2 === 0) ? 0.1 : -0.02) + Math.sin(warden.phase * 2 + i) * 0.03);
      ctx.lineTo(px, py);
    }
    ctx.quadraticCurveTo(-s * 0.36, -s * 0.42, 0, -s * 0.52);
    ctx.fill();
    // A pale rim so the shade's silhouette survives a thumbnail.
    ctx.strokeStyle = warden.chasing ? 'rgba(255, 150, 135, 0.85)' : 'rgba(205, 180, 255, 0.7)';
    ctx.lineWidth = Math.max(1.8, s * 0.045);
    ctx.stroke();

    // Cold eyes, big enough to read across the vault; white-hot while
    // hunting, dimmed while stunned, each with a bright core.
    const eyeColour = warden.stun > 0 ? '#8f86ad' : warden.chasing ? '#ffffff' : '#e6d4ff';
    ctx.fillStyle = eyeColour;
    ctx.shadowColor = warden.chasing ? '#ff6b5e' : '#b78cff';
    ctx.shadowBlur = warden.chasing ? 16 : 10;
    ctx.beginPath();
    ctx.ellipse(-s * 0.13, -s * 0.29, s * 0.085, s * 0.135, 0.25, 0, Math.PI * 2);
    ctx.ellipse(s * 0.13, -s * 0.29, s * 0.085, s * 0.135, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = warden.stun > 0 ? '#6d6488' : '#2a1450';
    ctx.beginPath();
    ctx.ellipse(-s * 0.13, -s * 0.29, s * 0.032, s * 0.07, 0.25, 0, Math.PI * 2);
    ctx.ellipse(s * 0.13, -s * 0.29, s * 0.032, s * 0.07, -0.25, 0, Math.PI * 2);
    ctx.fill();
    if (warden.chasing && warden.stun <= 0) {
      // The hunt, announced: a red mark over the shade.
      ctx.fillStyle = '#ff6b5e';
      ctx.font = `800 ${Math.max(15, s * 0.42)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', 0, -s * 0.72);
    }
    if (warden.stun > 0) {
      ctx.fillStyle = '#ffe9a8';
      ctx.font = `700 ${Math.max(12, s * 0.34)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('✦', Math.sin(warden.phase * 3) * s * 0.24, -s * 0.62);
    }
    ctx.restore();
  }
}

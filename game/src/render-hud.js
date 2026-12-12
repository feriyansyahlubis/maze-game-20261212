// render-hud.js — everything that is not the maze: the top bar (vault, clock,
// steps, score, flames, key, flares, oil), the explored-map panel that fills
// as you walk, objective and toast pills, and every screen around the run
// (title, help, pause, vault complete, game over, victory). Button rectangles
// are defined here once and shared with input.js so what is drawn is exactly
// what can be clicked.

import { INK, LEVELS, VIEW, formatScore, formatTime } from './config.js';
import { exploredPercent, objectiveText } from './game-state.js';
import { drawKeyShape } from './render-actors.js';
import { roundRect } from './render-maze.js';

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = 'system-ui, "Segoe UI", sans-serif';

export function screenButtons(game) {
  const buttons = [];
  const cx = VIEW.width / 2;
  if (game.screen === 'playing' || game.screen === 'paused') {
    buttons.push({ id: 'pause', x: VIEW.width - 104, y: 16, w: 42, h: 42, label: '❚❚' });
    buttons.push({ id: 'mute', x: VIEW.width - 54, y: 16, w: 42, h: 42, label: game.muted ? '✕' : '♪' });
  }
  if (game.screen === 'title' && !game.showHelp) {
    buttons.push({ id: 'begin', x: cx - 170, y: 468, w: 340, h: 58, label: 'BEGIN THE DESCENT', primary: true });
    buttons.push({ id: 'help', x: cx - 170, y: 540, w: 340, h: 46, label: 'HOW TO PLAY' });
    for (let i = 0; i < LEVELS.length; i++) {
      buttons.push({
        id: `level:${i}`,
        x: cx - 8 * 27 + i * 54, y: 648, w: 46, h: 42,
        label: String(i + 1),
        disabled: i >= game.unlocked,
        chip: true,
      });
    }
  }
  if (game.showHelp) {
    buttons.push({ id: 'closeHelp', x: cx - 130, y: 640, w: 260, h: 50, label: 'BACK', primary: true });
  }
  if (game.screen === 'paused' && !game.showHelp) {
    buttons.push({ id: 'resume', x: cx - 150, y: 356, w: 300, h: 54, label: 'RESUME', primary: true });
    buttons.push({ id: 'restart', x: cx - 150, y: 422, w: 300, h: 50, label: 'RESTART VAULT' });
    buttons.push({ id: 'help', x: cx - 150, y: 484, w: 300, h: 50, label: 'HOW TO PLAY' });
    buttons.push({ id: 'toTitle', x: cx - 150, y: 546, w: 300, h: 50, label: 'ABANDON TO TITLE' });
  }
  if (game.screen === 'levelComplete') {
    buttons.push({ id: 'next', x: cx - 170, y: 596, w: 340, h: 56, label: 'DESCEND DEEPER  →', primary: true });
    buttons.push({ id: 'replay', x: cx - 170, y: 664, w: 164, h: 44, label: 'REPLAY' });
    buttons.push({ id: 'toTitle', x: cx + 6, y: 664, w: 164, h: 44, label: 'TITLE' });
  }
  if (game.screen === 'gameOver') {
    buttons.push({ id: 'retry', x: cx - 170, y: 540, w: 340, h: 56, label: 'RELIGHT AND RETRY', primary: true });
    buttons.push({ id: 'toTitle', x: cx - 170, y: 610, w: 340, h: 46, label: 'TITLE' });
  }
  if (game.screen === 'victory') {
    buttons.push({ id: 'again', x: cx - 170, y: 612, w: 340, h: 56, label: 'PLAY THE DESCENT AGAIN', primary: true });
    buttons.push({ id: 'toTitle', x: cx - 170, y: 680, w: 340, h: 46, label: 'TITLE' });
  }
  return buttons;
}

function drawButtons(ctx, game) {
  for (const button of screenButtons(game)) {
    const hovered = game.hoverButton === button.id && !button.disabled;
    ctx.save();
    if (button.chip || button.w <= 46) {
      ctx.fillStyle = button.disabled ? 'rgba(20, 28, 48, 0.75)'
        : hovered ? 'rgba(255, 201, 77, 0.9)' : 'rgba(16, 24, 44, 0.88)';
      roundRect(ctx, button.x, button.y, button.w, button.h, 10);
      ctx.fill();
      ctx.strokeStyle = button.disabled ? 'rgba(120, 135, 165, 0.4)' : INK.panelEdge;
      ctx.lineWidth = 1.4;
      roundRect(ctx, button.x, button.y, button.w, button.h, 10);
      ctx.stroke();
      ctx.fillStyle = button.disabled ? '#5d6c87' : hovered ? '#2a1c04' : INK.parchment;
      ctx.font = `700 ${button.chip ? 19 : 17}px ${SANS}`;
    } else if (button.primary) {
      const gradient = ctx.createLinearGradient(button.x, button.y, button.x, button.y + button.h);
      gradient.addColorStop(0, hovered ? '#ffd76a' : INK.gold);
      gradient.addColorStop(1, hovered ? '#f0a832' : INK.goldDeep);
      ctx.fillStyle = gradient;
      roundRect(ctx, button.x, button.y, button.w, button.h, 12);
      ctx.fill();
      ctx.fillStyle = '#2a1c04';
      ctx.font = `800 20px ${SANS}`;
    } else {
      ctx.fillStyle = hovered ? 'rgba(52, 70, 110, 0.95)' : 'rgba(16, 24, 44, 0.9)';
      roundRect(ctx, button.x, button.y, button.w, button.h, 12);
      ctx.fill();
      ctx.strokeStyle = INK.panelEdge;
      ctx.lineWidth = 1.4;
      roundRect(ctx, button.x, button.y, button.w, button.h, 12);
      ctx.stroke();
      ctx.fillStyle = INK.parchment;
      ctx.font = `700 17px ${SANS}`;
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(button.label, button.x + button.w / 2, button.y + button.h / 2 + 1);
    ctx.restore();
  }
}

function flameIcon(ctx, x, y, size, lit) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = lit ? '#ffb13d' : 'rgba(110, 122, 148, 0.4)';
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.quadraticCurveTo(size * 0.75, -size * 0.1, size * 0.5, size * 0.55);
  ctx.quadraticCurveTo(size * 0.28, size, 0, size);
  ctx.quadraticCurveTo(-size * 0.28, size, -size * 0.5, size * 0.55);
  ctx.quadraticCurveTo(-size * 0.75, -size * 0.1, 0, -size);
  ctx.fill();
  if (lit) {
    ctx.fillStyle = '#fff3cf';
    ctx.beginPath();
    ctx.ellipse(0, size * 0.42, size * 0.24, size * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawHud(ctx, game) {
  const level = LEVELS[game.levelIndex];
  ctx.save();
  const bar = ctx.createLinearGradient(0, 0, 0, VIEW.hudHeight);
  bar.addColorStop(0, 'rgba(13, 20, 38, 0.97)');
  bar.addColorStop(1, 'rgba(9, 14, 28, 0.94)');
  ctx.fillStyle = bar;
  ctx.fillRect(0, 0, VIEW.width, VIEW.hudHeight);
  ctx.fillStyle = INK.panelEdge;
  ctx.fillRect(0, VIEW.hudHeight - 2, VIEW.width, 2);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = INK.gold;
  ctx.font = `800 13px ${SANS}`;
  ctx.fillText(`VAULT ${game.levelIndex + 1} OF ${LEVELS.length}`, 22, 26);
  ctx.fillStyle = INK.parchment;
  ctx.font = `italic 600 23px ${SERIF}`;
  ctx.fillText(level.name, 22, 56);

  const stat = (x, label, value, colour = INK.parchment) => {
    ctx.fillStyle = INK.dimText;
    ctx.font = `800 12px ${SANS}`;
    ctx.fillText(label, x, 26);
    ctx.fillStyle = colour;
    ctx.font = `800 30px ${SANS}`;
    ctx.fillText(value, x, 60);
  };
  stat(352, 'TIME', formatTime(game.time));
  stat(512, 'STEPS', String(game.steps));
  stat(636, 'SCORE', formatScore(game.score), INK.gold);

  // Flames, key, flares, oil — the run's state at a glance.
  let x = 806;
  ctx.fillStyle = INK.dimText;
  ctx.font = `800 12px ${SANS}`;
  ctx.fillText('FLAMES', x, 26);
  for (let i = 0; i < 3; i++) flameIcon(ctx, x + 14 + i * 30, 46, 13, i < game.flames);
  x += 112;
  if (game.maze.gate) {
    ctx.fillStyle = INK.dimText;
    ctx.fillText('KEY', x, 26);
    ctx.save();
    ctx.translate(x + 24, 47);
    ctx.rotate(-0.5);
    ctx.globalAlpha = game.hasKey || game.maze.gate.open ? 1 : 0.28;
    drawKeyShape(ctx, 17, INK.keyGold);
    ctx.restore();
    x += 72;
  }
  ctx.fillStyle = INK.dimText;
  ctx.fillText('FLARES', x, 26);
  ctx.fillStyle = game.flares > 0 ? '#ffe9a8' : '#5d6c87';
  ctx.font = `800 26px ${SANS}`;
  ctx.fillText(`✦ ${game.flares}`, x, 58);
  x += 92;
  if (level.oil) {
    ctx.fillStyle = INK.dimText;
    ctx.font = `800 12px ${SANS}`;
    ctx.fillText('OIL', x, 26);
    ctx.fillStyle = 'rgba(120, 135, 165, 0.35)';
    roundRect(ctx, x, 38, 64, 13, 6);
    ctx.fill();
    ctx.fillStyle = game.oil > 35 ? '#ffb13d' : INK.danger;
    if (game.oil > 1) {
      roundRect(ctx, x, 38, Math.max(8, 64 * game.oil / 100), 13, 6);
      ctx.fill();
    }
  }
  ctx.restore();
  drawButtons(ctx, game);
}

// The map that fills as you go: only explored ground is inked in.
export function drawMinimap(ctx, game) {
  const { maze } = game;
  const panelW = 252;
  const mapW = panelW - 24;
  const mapH = Math.min(196, Math.round(mapW * maze.rows / maze.cols));
  const panelH = mapH + 58;
  const px = VIEW.width - panelW - 16;
  const py = VIEW.hudHeight + 14;
  const cw = mapW / maze.cols;
  const ch = mapH / maze.rows;

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = INK.panel;
  roundRect(ctx, px, py, panelW, panelH, 12);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = INK.panelEdge;
  ctx.lineWidth = 1.5;
  roundRect(ctx, px, py, panelW, panelH, 12);
  ctx.stroke();

  ctx.fillStyle = INK.gold;
  ctx.font = `800 14px ${SANS}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`MAP · ${exploredPercent(game)}% EXPLORED`, px + 14, py + 17);

  const mx = px + 12;
  const my = py + 30;
  ctx.fillStyle = 'rgba(6, 10, 22, 0.9)';
  ctx.fillRect(mx, my, mapW, mapH);

  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      if (!game.explored[y * maze.cols + x]) continue;
      ctx.fillStyle = 'rgba(255, 201, 110, 0.20)';
      ctx.fillRect(mx + x * cw, my + y * ch, cw, ch);
    }
  }
  ctx.strokeStyle = 'rgba(180, 205, 240, 0.85)';
  ctx.lineWidth = Math.max(1.1, cw * 0.22);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      if (!game.explored[y * maze.cols + x]) continue;
      const walls = maze.walls[y * maze.cols + x];
      const cx0 = mx + x * cw;
      const cy0 = my + y * ch;
      if (walls & 1) { ctx.moveTo(cx0, cy0); ctx.lineTo(cx0 + cw, cy0); }
      if (walls & 8) { ctx.moveTo(cx0, cy0); ctx.lineTo(cx0, cy0 + ch); }
      if (walls & 2) { ctx.moveTo(cx0 + cw, cy0); ctx.lineTo(cx0 + cw, cy0 + ch); }
      if (walls & 4) { ctx.moveTo(cx0, cy0 + ch); ctx.lineTo(cx0 + cw, cy0 + ch); }
    }
  }
  ctx.stroke();

  const dot = (cellX, cellY, colour, r) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(mx + cellX * cw, my + cellY * ch, r, 0, Math.PI * 2);
    ctx.fill();
  };
  if (maze.key && !maze.key.taken && game.explored[maze.key.y * maze.cols + maze.key.x]) {
    dot(maze.key.x + 0.5, maze.key.y + 0.5, INK.keyGold, 3.4);
  }
  for (const warden of game.wardens) {
    if (game.explored[warden.cell.y * maze.cols + warden.cell.x]) {
      dot(warden.x, warden.y, INK.wardenViolet, 3.6);
    }
  }
  // The beacon is always marked — a keeper always knows where the light is.
  const ex = mx + (maze.exit.x + 0.5) * cw;
  const ey = my + (maze.exit.y + 0.5) * ch;
  ctx.fillStyle = INK.gold;
  ctx.save();
  ctx.translate(ex, ey);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-4.4, -4.4, 8.8, 8.8);
  ctx.restore();
  dot(game.player.x, game.player.y, '#ffffff', 4);
  ctx.strokeStyle = INK.gold;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(mx + game.player.x * cw, my + game.player.y * ch, 6.4, 0, Math.PI * 2);
  ctx.stroke();

  // Legend with each marker in its own colour, drawn segment by segment.
  ctx.font = `600 11.5px ${SANS}`;
  let legendX = px + 14;
  const legendY = py + panelH - 13;
  for (const [mark, colour, word] of [
    ['◆', INK.gold, ' beacon    '],
    ['●', '#ffffff', ' you    '],
    ['●', INK.wardenViolet, ' warden    '],
    ['●', INK.keyGold, ' key'],
  ]) {
    ctx.fillStyle = colour;
    ctx.fillText(mark, legendX, legendY);
    legendX += ctx.measureText(mark).width;
    ctx.fillStyle = INK.dimText;
    ctx.fillText(word, legendX, legendY);
    legendX += ctx.measureText(word).width;
  }
  ctx.restore();
}

export function drawObjectiveAndToast(ctx, game) {
  ctx.save();
  ctx.textBaseline = 'middle';
  // Objective card in the right-hand column, under the map panel.
  const cardX = VIEW.width - 268;
  const mapH = Math.min(196, Math.round(228 * game.maze.rows / game.maze.cols));
  const cardY = VIEW.hudHeight + 14 + mapH + 58 + 14;
  ctx.fillStyle = INK.panel;
  roundRect(ctx, cardX, cardY, 252, 164, 12);
  ctx.fill();
  ctx.strokeStyle = INK.panelEdge;
  ctx.lineWidth = 1.4;
  roundRect(ctx, cardX, cardY, 252, 164, 12);
  ctx.stroke();
  ctx.fillStyle = INK.gold;
  ctx.font = `800 13px ${SANS}`;
  ctx.textAlign = 'left';
  ctx.fillText('OBJECTIVE', cardX + 16, cardY + 24);
  flameIcon(ctx, cardX + 24, cardY + 56, 11, true);
  ctx.fillStyle = INK.parchment;
  ctx.font = `700 17px ${SANS}`;
  wrapText(ctx, objectiveText(game), cardX + 44, cardY + 48, 192, 22);
  // Descent progress: eight vaults, lit as they are cleared.
  ctx.fillStyle = INK.dimText;
  ctx.font = `800 12px ${SANS}`;
  ctx.fillText('THE DESCENT', cardX + 16, cardY + 112);
  for (let i = 0; i < LEVELS.length; i++) {
    const dx = cardX + 26 + i * 27;
    const dy = cardY + 138;
    ctx.beginPath();
    ctx.arc(dx, dy, 9, 0, Math.PI * 2);
    ctx.fillStyle = i < game.levelIndex ? INK.gold
      : i === game.levelIndex ? '#ffe9a8' : 'rgba(110, 122, 148, 0.35)';
    ctx.fill();
    ctx.fillStyle = i <= game.levelIndex ? '#2a1c04' : INK.dimText;
    ctx.font = `800 11px ${SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), dx, dy + 1);
    ctx.textAlign = 'left';
  }

  // Keeper's notes: this vault's dangers and par, so the depth is legible.
  const notesY = cardY + 178;
  const notesH = VIEW.height - 16 - notesY;
  if (notesH > 90) {
    ctx.fillStyle = INK.panel;
    roundRect(ctx, cardX, notesY, 252, notesH, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(159, 178, 204, 0.35)';
    ctx.lineWidth = 1.2;
    roundRect(ctx, cardX, notesY, 252, notesH, 12);
    ctx.stroke();
    ctx.fillStyle = INK.dimText;
    ctx.font = `800 12px ${SANS}`;
    ctx.fillText("KEEPER'S NOTES", cardX + 16, notesY + 22);
    const level = LEVELS[game.levelIndex];
    const notes = [];
    if (game.maze.gate) {
      notes.push([INK.keyGold, game.maze.gate.open ? 'Gate open — the way is clear'
        : game.hasKey ? 'Brass key in hand — open the gate'
        : 'Gate barred — key hides in a dead end']);
    }
    if (level.wardens > 0) {
      notes.push([INK.wardenViolet, `${level.wardens} warden${level.wardens > 1 ? 's' : ''} patrol — sprint, or flare (Space)`]);
    }
    notes.push([INK.starCyan, `Tide-stars ${game.starsFound}/${game.maze.stars.length} — dead ends pay 150`]);
    if (level.oil) notes.push(['#ffb13d', game.oil <= 0
      ? 'Lantern dry — no sprint until a flask'
      : 'Oil burns down — amber flasks refill']);
    notes.push([INK.parchment, `Par ${formatTime(game.parTime)} · ${game.maze.parSteps} steps`]);
    ctx.font = `600 13.5px ${SANS}`;
    let ny = notesY + 46;
    for (const [colour, text] of notes) {
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.arc(cardX + 22, ny, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(226, 235, 250, 0.94)';
      const lines = wrapText(ctx, text, cardX + 36, ny, 202, 17);
      ny += lines * 17 + 8;
      if (ny > notesY + notesH - 58) break;
    }
    ctx.fillStyle = 'rgba(190, 205, 230, 0.85)';
    ctx.font = `600 12.5px ${SANS}`;
    ctx.fillText('WASD move · click to walk', cardX + 16, notesY + notesH - 38);
    ctx.fillText('Shift sprint · Space flare · H help', cardX + 16, notesY + notesH - 18);
  }

  // Toast, bottom-centre above the objective line.
  if (game.toast) {
    const fade = Math.min(1, game.toast.age * 5, (game.toast.life - game.toast.age) * 2.2);
    ctx.globalAlpha = Math.max(0, fade);
    ctx.font = `700 19px ${SANS}`;
    const tw = ctx.measureText(game.toast.text).width + 44;
    const tx = (VIEW.width - 268) / 2 - tw / 2;
    const ty = VIEW.height - 108;
    ctx.fillStyle = 'rgba(24, 18, 8, 0.92)';
    roundRect(ctx, tx, ty, tw, 42, 21);
    ctx.fill();
    ctx.strokeStyle = INK.gold;
    ctx.lineWidth = 1.5;
    roundRect(ctx, tx, ty, tw, 42, 21);
    ctx.stroke();
    ctx.fillStyle = '#ffe9a8';
    ctx.textAlign = 'center';
    ctx.fillText(game.toast.text, (VIEW.width - 268) / 2, ty + 22);
  }
  ctx.restore();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let ly = y;
  let lines = 0;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, ly);
      lines++;
      line = word;
      ly += lineHeight;
    } else {
      line = trial;
    }
  }
  if (line) {
    ctx.fillText(line, x, ly);
    lines++;
  }
  return lines;
}

function panel(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = INK.panel;
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = INK.panelEdge;
  ctx.lineWidth = 1.6;
  roundRect(ctx, x, y, w, h, 18);
  ctx.stroke();
  ctx.restore();
}

function centred(ctx, text, y, font, colour) {
  ctx.font = font;
  ctx.fillStyle = colour;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, VIEW.width / 2, y);
}

export function drawTitle(ctx, game) {
  ctx.save();
  const shade = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  shade.addColorStop(0, 'rgba(4, 7, 16, 0.55)');
  shade.addColorStop(0.55, 'rgba(4, 7, 16, 0.72)');
  shade.addColorStop(1, 'rgba(4, 7, 16, 0.88)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // A centred panel over the centred maze: the name and buttons stay crisp
  // while the vault glows around the edges on both sides.
  ctx.fillStyle = 'rgba(7, 11, 24, 0.72)';
  roundRect(ctx, VIEW.width / 2 - 452, 52, 904, 668, 22);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 201, 77, 0.35)';
  ctx.lineWidth = 1.4;
  roundRect(ctx, VIEW.width / 2 - 452, 52, 904, 668, 22);
  ctx.stroke();

  // A lantern sigil above the name.
  const cx = VIEW.width / 2;
  const glow = ctx.createRadialGradient(cx, 128, 4, cx, 128, 120);
  glow.addColorStop(0, 'rgba(255, 214, 130, 0.8)');
  glow.addColorStop(1, 'rgba(255, 180, 70, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, 128, 120, 0, Math.PI * 2);
  ctx.fill();
  flameIcon(ctx, cx, 128, 34, true);

  const titleGradient = ctx.createLinearGradient(0, 180, 0, 268);
  titleGradient.addColorStop(0, '#fff3cf');
  titleGradient.addColorStop(1, INK.goldDeep);
  centred(ctx, 'THE LAST LANTERN', 228, `700 76px ${SERIF}`, titleGradient);
  centred(ctx, 'Eight drowned vaults. One lantern. Every beacon dark but yours.',
    292, `italic 600 23px ${SERIF}`, INK.parchment);
  centred(ctx, 'Find the brass key, slip past the wardens, and relight the beacon —',
    348, `500 19px ${SANS}`, INK.dimText);
  centred(ctx, 'against the clock, step by counted step, map filling as you go.',
    376, `500 19px ${SANS}`, INK.dimText);
  centred(ctx, 'WASD / arrows or click to walk · Shift sprint · Space flare · P pause · M mute',
    420, `600 15px ${SANS}`, 'rgba(190, 205, 230, 0.9)');
  if (game.bestScore > 0) {
    centred(ctx, `Best descent so far: ${formatScore(game.bestScore)}`,
      446, `700 15px ${SANS}`, INK.gold);
  }

  centred(ctx, 'OR DESCEND STRAIGHT TO A VAULT', 628, `800 13px ${SANS}`, INK.dimText);
  ctx.restore();
  drawButtons(ctx, game);
}

export function drawHelp(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 7, 16, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, VIEW.width / 2 - 400, 96, 800, 612);
  centred(ctx, 'HOW TO PLAY', 148, `700 40px ${SERIF}`, INK.gold);
  const lines = [
    ['The goal', 'Reach the golden beacon (EXIT) in each of the eight vaults.'],
    ['The gate', 'From vault 2 a barred gate blocks the true path. The brass KEY'],
    ['', 'hides in a dead end — fetch it, come back, go through.'],
    ['Wardens', 'Violet shades patrol and hunt by lantern-light. A touch snuffs'],
    ['', 'one of your three flames, costs 15 seconds, and sends you'],
    ['', 'back to the stair. Lose all three and the dark wins.'],
    ['Move', 'WASD or arrow keys, or click any corridor to walk there.'],
    ['', 'Hold Shift to sprint (it drinks lantern oil faster).'],
    ['Flare', 'Space: reveals the map around you and stuns nearby wardens.'],
    ['Oil', 'From vault 4 the lantern burns down and its light shrinks;'],
    ['', 'a dry lantern cannot sprint. Amber flasks refill it.'],
    ['Scoring', 'Beat par time and par steps, keep your flames, stay untouched.'],
    ['', 'Tide-stars in dead ends score 150. H opens this help.'],
  ];
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  let y = 206;
  for (const [label, text] of lines) {
    if (label) {
      ctx.font = `800 17px ${SANS}`;
      ctx.fillStyle = INK.gold;
      ctx.fillText(label, VIEW.width / 2 - 352, y);
    }
    ctx.font = `500 17.5px ${SANS}`;
    ctx.fillStyle = INK.parchment;
    ctx.fillText(text, VIEW.width / 2 - 208, y);
    y += 33;
  }
  ctx.restore();
  drawButtons(ctx, game);
}

export function drawPause(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 7, 16, 0.66)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, VIEW.width / 2 - 230, 220, 460, 404);
  centred(ctx, 'PAUSED', 286, `700 46px ${SERIF}`, INK.gold);
  centred(ctx, 'The lantern waits. The wardens wait.', 328, `italic 500 18px ${SERIF}`, INK.dimText);
  ctx.restore();
  drawButtons(ctx, game);
}

function statRows(ctx, rows, topY) {
  ctx.textBaseline = 'middle';
  let y = topY;
  for (const [label, value] of rows) {
    ctx.font = `600 18px ${SANS}`;
    ctx.fillStyle = INK.dimText;
    ctx.textAlign = 'left';
    ctx.fillText(label, VIEW.width / 2 - 210, y);
    ctx.font = `800 19px ${SANS}`;
    ctx.fillStyle = INK.parchment;
    ctx.textAlign = 'right';
    ctx.fillText(value, VIEW.width / 2 + 210, y);
    y += 34;
  }
  return y;
}

function gradeBadge(ctx, x, y, grade) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, 44, 0, Math.PI * 2);
  ctx.fillStyle = grade === 'S' ? INK.gold : 'rgba(30, 42, 70, 0.95)';
  ctx.fill();
  ctx.strokeStyle = INK.gold;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.fillStyle = grade === 'S' ? '#2a1c04' : INK.gold;
  ctx.font = `800 46px ${SERIF}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(grade, x, y + 2);
  ctx.restore();
}

export function drawLevelComplete(ctx, game) {
  const result = game.lastResult;
  ctx.save();
  ctx.fillStyle = 'rgba(4, 7, 16, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, VIEW.width / 2 - 300, 128, 600, 452);
  centred(ctx, 'BEACON LIT', 188, `700 48px ${SERIF}`, INK.gold);
  centred(ctx, `${LEVELS[game.levelIndex].name} — vault ${game.levelIndex + 1} of ${LEVELS.length} cleared`,
    232, `italic 500 18px ${SERIF}`, INK.dimText);
  gradeBadge(ctx, VIEW.width / 2 + 222, 196, result.grade);
  statRows(ctx, [
    ['Time', `${formatTime(result.time)}   (par ${formatTime(game.parTime)})`],
    ['Steps', `${result.steps}   (par ${game.maze.parSteps})`],
    ['Tide-stars', `${result.stars} / ${result.starsTotal}`],
    ['Map explored', `${result.explored}%`],
    ['Vault score', `+${formatScore(result.vaultScore)}`],
    ['Total score', formatScore(game.score)],
  ], 292);
  ctx.restore();
  drawButtons(ctx, game);
}

export function drawGameOver(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 3, 8, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, VIEW.width / 2 - 300, 190, 600, 330);
  centred(ctx, 'THE DARK WINS', 262, `700 52px ${SERIF}`, INK.danger);
  centred(ctx, `Your last flame died in ${LEVELS[game.levelIndex].name}.`,
    318, `italic 500 20px ${SERIF}`, INK.parchment);
  statRows(ctx, [
    ['Vault reached', `${game.levelIndex + 1} of ${LEVELS.length}`],
    ['Time in the vault', formatTime(game.time)],
    ['Steps walked', String(game.steps)],
    ['Score', formatScore(game.score)],
  ], 376);
  ctx.restore();
  drawButtons(ctx, game);
}

export function drawVictory(ctx, game) {
  const totals = game.totals;
  const grade = totals.score >= 18500 ? 'S' : totals.score >= 16000 ? 'A' : totals.score >= 13000 ? 'B' : 'C';
  ctx.save();
  ctx.fillStyle = 'rgba(4, 7, 16, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, VIEW.width / 2 - 320, 104, 640, 492);
  const cx = VIEW.width / 2;
  const glow = ctx.createRadialGradient(cx, 168, 4, cx, 168, 110);
  glow.addColorStop(0, 'rgba(255, 214, 130, 0.85)');
  glow.addColorStop(1, 'rgba(255, 180, 70, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, 168, 110, 0, Math.PI * 2);
  ctx.fill();
  flameIcon(ctx, cx, 168, 30, true);
  centred(ctx, 'THE BEACON BURNS AGAIN', 244, `700 44px ${SERIF}`, INK.gold);
  centred(ctx, 'All eight vaults relit. The tide can keep its dark.',
    288, `italic 500 19px ${SERIF}`, INK.dimText);
  gradeBadge(ctx, cx + 258, 158, grade);
  statRows(ctx, [
    ['Total time', formatTime(totals.time)],
    ['Total steps', String(totals.steps)],
    ['Tide-stars gathered', String(totals.stars)],
    ['Final score', formatScore(totals.score)],
  ], 352);
  centred(ctx, game.newBest
    ? 'A new best descent — the lantern has never burned brighter.'
    : 'Keeper of the Last Lantern — the descent is yours to run faster.',
    512, `600 16px ${SANS}`, game.newBest ? INK.gold : INK.parchment);
  ctx.restore();
  drawButtons(ctx, game);
}

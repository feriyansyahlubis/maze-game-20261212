// main.js — boot and wiring: owns the canvas, the frame loop, and the
// translation of intentions (input.js) and events (game-state.js) into
// actions, sound and particles. The rules live in game-state.js, the drawing
// in render-*.js; this file only connects them.

import { ensureAudio, makeAudio, setMuted, sfx, updateMusic } from './audio.js';
import { VIEW } from './config.js';
import {
  caughtByWarden, cellCentre, centredMazeLayout, createGame, lanternRadius,
  loadLevel, loadSave, routeTo, setToast, startRun, storeSave, updateGame,
  useFlare,
} from './game-state.js';
import { makeInput } from './input.js';
import { burst, drawParticles, makeParticles, mote, updateParticles } from './particles.js';
import { drawKeeper, drawPickups, drawRoute, drawWardens } from './render-actors.js';
import {
  drawGameOver, drawHelp, drawHud, drawLevelComplete, drawMinimap,
  drawObjectiveAndToast, drawPause, drawTitle, drawVictory,
} from './render-hud.js';
import {
  drawBackdrop, drawBeaconExit, drawFloor, drawGate,
  drawLanternDarkness, drawWalls,
} from './render-maze.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed')) || 20261212;
const game = createGame(seed);
game.muted = loadSave().muted === true;
game.hoverButton = null;
const audio = makeAudio();
audio.muted = game.muted;
const particles = makeParticles();

const shot = params.get('shot');
if (shot) applyShot(game, shot);

// Exposed for automated play-testing (headless checks drive the real game).
window.__lastLantern = game;

function announce(text) {
  if (statusLine) statusLine.textContent = text;
}

function restartVault() {
  game.score = game.levelStartScore;
  if (game.levelStartTotals) game.totals = { ...game.levelStartTotals };
  loadLevel(game, game.levelIndex);
  announce(`Vault ${game.levelIndex + 1} restarted`);
}

function handleAction(action) {
  ensureAudio(audio);
  if (action === 'mute') {
    game.muted = !game.muted;
    setMuted(audio, game.muted);
    storeSave({ muted: game.muted });
    return;
  }
  if (action === 'helpKey') {
    if (game.screen === 'title' || game.screen === 'playing' || game.screen === 'paused') {
      game.showHelp = !game.showHelp;
    }
    return;
  }
  if (action === 'flare') {
    useFlare(game);
    return;
  }
  if (action === 'pauseKey') {
    if (game.showHelp) game.showHelp = false;
    else if (game.screen === 'playing') game.screen = 'paused';
    else if (game.screen === 'paused') game.screen = 'playing';
    return;
  }
  if (action === 'restartKey') {
    if (game.screen === 'playing' || game.screen === 'paused' || game.screen === 'gameOver') {
      restartVault();
    }
    return;
  }
  if (action === 'confirm') {
    if (game.screen === 'title' && !game.showHelp) handleAction('begin');
    else if (game.screen === 'levelComplete') handleAction('next');
    else if (game.screen === 'gameOver') handleAction('retry');
    else if (game.screen === 'victory') handleAction('again');
    else if (game.screen === 'paused') handleAction('resume');
    return;
  }

  sfx.click(audio);
  if (action === 'begin' || action === 'again') {
    startRun(game, 0);
    announce('The descent begins. Vault 1 of 8.');
  } else if (action.startsWith('level:')) {
    startRun(game, Number(action.slice('level:'.length)));
  } else if (action === 'help') {
    game.showHelp = true;
  } else if (action === 'closeHelp') {
    game.showHelp = false;
  } else if (action === 'pause') {
    if (game.screen === 'playing') game.screen = 'paused';
    else if (game.screen === 'paused') game.screen = 'playing';
  } else if (action === 'resume') {
    game.screen = 'playing';
  } else if (action === 'restart' || action === 'retry' || action === 'replay') {
    restartVault();
  } else if (action === 'next') {
    loadLevel(game, Math.min(7, game.levelIndex + 1));
    announce(`Vault ${game.levelIndex + 1} of 8`);
  } else if (action === 'toTitle') {
    game.showHelp = false;
    game.screen = 'title';
  }
}

const input = makeInput(canvas, game, {
  onAnyInput() {
    ensureAudio(audio);
  },
  onAction: handleAction,
  onDirectionKey() {
    // Taking the keys back cancels any clicked route.
    if (game.screen === 'playing') game.route = [];
  },
  onHover(cell) {
    const same = (game.hoverCell && cell &&
      game.hoverCell.x === cell.x && game.hoverCell.y === cell.y) ||
      (!game.hoverCell && !cell);
    if (same) return;
    game.hoverCell = cell;
    game.hoverRoute = cell && game.screen === 'playing' ? (routeTo(game, cell) || []) : [];
  },
  onCellClick(cell) {
    const route = routeTo(game, cell);
    if (route && route.length > 0) {
      game.route = route;
      sfx.click(audio);
    } else if (!route) {
      setToast(game, game.maze.gate && !game.maze.gate.open && !game.hasKey
        ? 'No way through — the gate needs the brass key'
        : 'No corridor leads there', 2.6);
      sfx.bump(audio);
    }
  },
});

// Turn queued game events into sound and sparks.
function drainEvents() {
  let caught = false;
  for (const event of game.events) {
    const at = cellCentre(game.layout, event.cell);
    switch (event.type) {
      case 'footstep': sfx.footstep(audio, input.sprint); break;
      case 'bump': sfx.bump(audio); break;
      case 'star':
        sfx.star(audio);
        burst(particles, at.x, at.y, { colour: '#7fe7dc', count: 22, speed: 150 });
        break;
      case 'key':
        sfx.key(audio);
        burst(particles, at.x, at.y, { colour: '#ffd76a', count: 26, speed: 160 });
        announce('Brass key in hand. Open the barred gate.');
        break;
      case 'gate':
        sfx.gate(audio);
        burst(particles, at.x, at.y, { colour: '#c9a86a', count: 30, speed: 120, gravity: 160 });
        announce('The gate grinds open.');
        break;
      case 'flask':
        sfx.flask(audio);
        burst(particles, at.x, at.y, { colour: '#ffb13d', count: 16, speed: 110 });
        break;
      case 'flare': {
        sfx.flare(audio);
        const p = cellCentre(game.layout, game.player.cell);
        burst(particles, p.x, p.y, { colour: '#fff3cf', count: 46, speed: 330, life: 0.7, gravity: 0 });
        break;
      }
      case 'wardenNear': sfx.wardenNear(audio); break;
      case 'caughtCheck': caught = true; break;
      case 'caught': {
        sfx.caught(audio);
        burst(particles, at.x, at.y, { colour: '#b78cff', count: 34, speed: 220 });
        announce(`A warden snuffed a flame. ${game.flames} left.`);
        break;
      }
      case 'beacon': {
        sfx.beacon(audio);
        burst(particles, at.x, at.y, { colour: '#ffc94d', count: 70, speed: 260, life: 1.3 });
        burst(particles, at.x, at.y, { colour: '#7fe7dc', count: 36, speed: 190, life: 1.1 });
        announce(game.screen === 'victory' ? 'All eight beacons lit. You win.' : 'Beacon lit. Vault cleared.');
        break;
      }
      case 'gameOver': sfx.gameOver(audio); break;
      default: break;
    }
  }
  game.events.length = 0;
  if (caught && game.screen === 'playing' && game.invulnerable <= 0) {
    caughtByWarden(game);
    drainEvents();
  }
}

function render() {
  ctx.save();
  if (game.shake > 0) {
    const amount = game.shake * 9;
    ctx.translate((Math.random() - 0.5) * amount, (Math.random() - 0.5) * amount);
  }
  // On the title screen the backdrop maze fills and centres in the whole
  // frame; in play it steps aside for the map column.
  const playLayout = game.layout;
  if (game.screen === 'title') game.layout = centredMazeLayout(game.maze);
  drawBackdrop(ctx, game);
  drawFloor(ctx, game);
  drawRoute(ctx, game);
  drawWalls(ctx, game);
  drawPickups(ctx, game);
  drawGate(ctx, game);
  drawBeaconExit(ctx, game);
  drawWardens(ctx, game);
  drawKeeper(ctx, game);
  if (game.screen !== 'title') {
    drawLanternDarkness(ctx, game, lanternRadius(game));
  }
  drawParticles(ctx, particles);
  game.layout = playLayout;
  ctx.restore();

  if (game.screen === 'title') {
    if (game.showHelp) drawHelp(ctx, game);
    else drawTitle(ctx, game);
    return;
  }
  drawHud(ctx, game);
  drawMinimap(ctx, game);
  drawObjectiveAndToast(ctx, game);
  if (game.showHelp) drawHelp(ctx, game);
  else if (game.screen === 'paused') drawPause(ctx, game);
  else if (game.screen === 'levelComplete') drawLevelComplete(ctx, game);
  else if (game.screen === 'gameOver') drawGameOver(ctx, game);
  else if (game.screen === 'victory') drawVictory(ctx, game);
}

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (shot) {
    // Screenshot scenes hold their staged moment; only the glow breathes.
    game.clock += dt;
    render();
    requestAnimationFrame(frame);
    return;
  }
  // The help overlay freezes the run it was opened over; the golden hover
  // thread is re-threaded as the keeper moves so it never points stale.
  if (!game.showHelp) updateGame(game, dt, input);
  else game.clock += dt;
  if (game.hoverCell && game.screen === 'playing') {
    game.hoverRoute = routeTo(game, game.hoverCell) || [];
  }
  drainEvents();
  updateParticles(particles, dt);
  // Dust motes drift through the lantern glow while playing.
  if (game.screen === 'playing' && Math.random() < dt * 7) {
    const p = cellCentre(game.layout, game.player.cell);
    mote(particles, p.x + (Math.random() - 0.5) * game.layout.cell * 3,
      p.y + (Math.random() - 0.5) * game.layout.cell * 3);
  }
  updateMusic(audio, dt, game.screen === 'playing' || game.screen === 'title');
  render();
  requestAnimationFrame(frame);
}

render();
requestAnimationFrame(frame);

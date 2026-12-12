// particles.js — sparks, motes and celebration bursts. Pure decoration: the
// game state never reads particles back, so they can be as lively as they like
// without touching a rule. Positions are in canvas pixels.

export function makeParticles() {
  return { list: [] };
}

export function burst(particles, x, y, options = {}) {
  const {
    count = 18, colour = '#ffc94d', speed = 130, life = 0.8,
    size = 3, gravity = 60, spread = Math.PI * 2, angle = -Math.PI / 2,
  } = options;
  for (let i = 0; i < count; i++) {
    const a = angle + (Math.random() - 0.5) * spread;
    const v = speed * (0.35 + Math.random() * 0.85);
    particles.list.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: life * (0.6 + Math.random() * 0.7),
      age: 0,
      size: size * (0.6 + Math.random() * 0.9),
      colour,
      gravity,
    });
  }
}

// Slow drifting dust motes inside the lantern glow, spawned by the renderer.
export function mote(particles, x, y) {
  particles.list.push({
    x, y,
    vx: (Math.random() - 0.5) * 14,
    vy: -8 - Math.random() * 14,
    life: 2.4 + Math.random() * 2,
    age: 0,
    size: 1 + Math.random() * 1.8,
    colour: 'rgba(255, 214, 140, 0.8)',
    gravity: -4,
  });
}

export function updateParticles(particles, dt) {
  const list = particles.list;
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i];
    p.age += dt;
    if (p.age >= p.life) {
      list.splice(i, 1);
      continue;
    }
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  if (list.length > 700) list.splice(0, list.length - 700);
}

export function drawParticles(ctx, particles) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const p of particles.list) {
    const fade = 1 - p.age / p.life;
    ctx.globalAlpha = Math.max(0, fade) * 0.9;
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (0.5 + fade * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

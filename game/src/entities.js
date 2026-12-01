// TETHERSTORM entities: everything that moves that is not the ship — shards,
// rocks, chasers, mines, the Star Core and particles — plus the spawner that
// keeps the arena populated as waves escalate.
import { CONFIG } from './config.js';
import { circlesHit, clamp, dist2, pick, rand } from './physics.js';

export function createWorld() {
  return {
    shards: [],
    rocks: [],
    chasers: [],
    mines: [],
    particles: [],
    core: null,
    // Wave bookkeeping.
    wave: 1,
    waveShards: 0,
    totalShards: 0,
    rockTimer: 1.2,
    shardTimer: 0,
    time: 0,
  };
}

function jaggedVerts(radius, seed) {
  const n = 9 + Math.floor(seed * 4);
  const verts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = radius * (0.72 + 0.28 * Math.abs(Math.sin(seed * 13 + i * 2.7)));
    verts.push({ a, r });
  }
  return verts;
}

function spawnEdgePoint(w, h, margin = 40) {
  const side = Math.floor(rand(0, 4));
  if (side === 0) return { x: rand(-margin, w + margin), y: -margin };
  if (side === 1) return { x: rand(-margin, w + margin), y: h + margin };
  if (side === 2) return { x: -margin, y: rand(-margin, h + margin) };
  return { x: w + margin, y: rand(-margin, h + margin) };
}

export function spawnShard(world, w, h, near = null) {
  const p = near
    ? { x: clamp(near.x + rand(-160, 160), 40, w - 40), y: clamp(near.y + rand(-160, 160), 40, h - 40) }
    : { x: rand(60, w - 60), y: rand(60, h - 60) };
  world.shards.push({
    x: p.x,
    y: p.y,
    vx: rand(-14, 14),
    vy: rand(-14, 14),
    radius: CONFIG.shard.radius,
    spin: rand(0, Math.PI * 2),
    spinSpeed: rand(1.5, 3.5),
    born: world.time,
  });
}

export function spawnRock(world, w, h, wave) {
  const c = CONFIG.rock;
  const p = spawnEdgePoint(w, h);
  // Aim roughly at the arena centre, with spread.
  const cx = w / 2 + rand(-260, 260);
  const cy = h / 2 + rand(-200, 200);
  const d = Math.hypot(cx - p.x, cy - p.y) || 1;
  const speed = rand(c.minSpeed, c.maxSpeed) + wave * c.speedPerWave;
  const radius = rand(c.minRadius, c.maxRadius);
  world.rocks.push({
    x: p.x,
    y: p.y,
    vx: ((cx - p.x) / d) * speed,
    vy: ((cy - p.y) / d) * speed,
    radius,
    rot: rand(0, Math.PI * 2),
    rotSpeed: rand(-1.2, 1.2),
    verts: jaggedVerts(radius, Math.random()),
    grazed: false,
    born: world.time,
  });
}

export function spawnChaser(world, w, h, wave) {
  const p = spawnEdgePoint(w, h);
  world.chasers.push({
    x: p.x,
    y: p.y,
    vx: 0,
    vy: 0,
    radius: CONFIG.chaser.radius,
    rot: rand(0, Math.PI * 2),
    born: world.time,
    wave,
  });
}

export function spawnMine(world, w, h) {
  world.mines.push({
    cx: rand(140, w - 140),
    cy: rand(140, h - 140),
    x: 0,
    y: 0,
    radius: CONFIG.mine.radius,
    angle: rand(0, Math.PI * 2),
    orbitRadius: CONFIG.mine.orbitRadius,
    orbitSpeed: CONFIG.mine.orbitSpeed * (Math.random() < 0.5 ? 1 : -1),
    pulse: rand(0, Math.PI * 2),
    born: world.time,
  });
}

export function spawnCore(world, w, h) {
  world.core = {
    x: w / 2 + rand(-260, 260),
    y: h / 2 + rand(-180, 180),
    vx: rand(-18, 18),
    vy: rand(-18, 18),
    radius: 30,
    rot: 0,
    born: world.time,
  };
}

export function burst(world, x, y, color, count, speed = 260) {
  for (let i = 0; i < count; i++) {
    const a = rand(0, Math.PI * 2);
    const sp = rand(speed * 0.25, speed);
    world.particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: rand(0.35, 0.9),
      maxLife: 0.9,
      size: rand(2, 5),
      color,
    });
  }
}

/** Keep the arena populated; called every frame while playing. */
export function updateSpawner(world, w, h, dt) {
  const c = CONFIG.rock;
  const wave = world.wave;
  world.rockTimer -= dt;
  const interval = Math.max(c.minIntervalSec, c.baseIntervalSec - wave * c.intervalPerWave);
  const cap = Math.min(c.maxCap, c.baseCap + wave * c.capPerWave);
  if (world.rockTimer <= 0 && world.rocks.length + world.chasers.length < cap) {
    world.rockTimer = interval * rand(0.7, 1.3);
    spawnRock(world, w, h, wave);
    if (wave >= CONFIG.chaser.firstWave && Math.random() < 0.3) {
      spawnChaser(world, w, h, wave);
    }
    if (wave >= CONFIG.mine.firstWave && Math.random() < 0.18 && world.mines.length < 3) {
      spawnMine(world, w, h);
    }
  }
  // Shards: keep a small field on screen, clustered near the last pickup.
  world.shardTimer -= dt;
  if (world.shardTimer <= 0 && world.shards.length < 7) {
    world.shardTimer = 0.45;
    spawnShard(world, w, h);
  }
}

/** Move every entity one step. Returns the list of rocks that left the arena. */
export function updateEntities(world, ship, w, h, dt) {
  world.time += dt;
  for (const s of world.shards) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.spin += s.spinSpeed * dt;
    if (s.x < 20 || s.x > w - 20) s.vx *= -1;
    if (s.y < 20 || s.y > h - 20) s.vy *= -1;
  }
  for (const r of world.rocks) {
    r.x += r.vx * dt;
    r.y += r.vy * dt;
    r.rot += r.rotSpeed * dt;
  }
  // Rocks that drifted far off-screen are gone for good.
  world.rocks = world.rocks.filter((r) => r.x > -90 && r.x < w + 90 && r.y > -90 && r.y < h + 90);
  for (const ch of world.chasers) {
    const dx = ship.x - ch.x;
    const dy = ship.y - ch.y;
    const d = Math.hypot(dx, dy) || 1;
    const c = CONFIG.chaser;
    const maxSp = c.maxSpeed + ch.wave * c.speedPerWave;
    ch.vx += (dx / d) * c.accel * dt;
    ch.vy += (dy / d) * c.accel * dt;
    const sp = Math.hypot(ch.vx, ch.vy);
    if (sp > maxSp) {
      ch.vx = (ch.vx / sp) * maxSp;
      ch.vy = (ch.vy / sp) * maxSp;
    }
    ch.x += ch.vx * dt;
    ch.y += ch.vy * dt;
    ch.rot = Math.atan2(ch.vy, ch.vx);
  }
  for (const m of world.mines) {
    m.angle += m.orbitSpeed * dt;
    m.pulse += dt * 3;
    m.x = m.cx + Math.cos(m.angle) * m.orbitRadius;
    m.y = m.cy + Math.sin(m.angle) * m.orbitRadius;
  }
  if (world.core) {
    const core = world.core;
    core.x += core.vx * dt;
    core.y += core.vy * dt;
    core.rot += dt * 0.8;
    if (core.x < 60 || core.x > w - 60) core.vx *= -1;
    if (core.y < 60 || core.y > h - 60) core.vy *= -1;
  }
  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.exp(-2.2 * dt);
    p.vy *= Math.exp(-2.2 * dt);
    p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
}

/** All the things that can hurt the ship, in one list, for collision checks. */
export function threats(world) {
  return [
    ...world.rocks.map((r) => ({ x: r.x, y: r.y, radius: r.radius, kind: 'rock', ref: r })),
    ...world.chasers.map((c) => ({ x: c.x, y: c.y, radius: c.radius, kind: 'chaser', ref: c })),
    ...world.mines.map((m) => ({ x: m.x, y: m.y, radius: m.radius, kind: 'mine', ref: m })),
  ];
}

export function nearestShard(world, x, y) {
  let best = null;
  let bd = Infinity;
  for (const s of world.shards) {
    const d = dist2(x, y, s.x, s.y);
    if (d < bd) {
      bd = d;
      best = s;
    }
  }
  return best;
}

export { circlesHit, pick };

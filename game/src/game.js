// TETHERSTORM game: the state machine. One object holds the whole run — the
// phase, the score, the ship, the world — and every rule that changes it.
import { CONFIG } from './config.js';
import { sfx, unlockAudio, toggleMute } from './audio.js';
import {
  burst,
  createWorld,
  nearestShard,
  spawnCore,
  spawnShard,
  threats,
  updateEntities,
  updateSpawner,
} from './entities.js';
import { circlesHit, stepShip } from './physics.js';

const W = CONFIG.width;
const H = CONFIG.height;

export function createGame() {
  const game = {
    phase: 'title', // title | playing | paused | gameover | victory
    ship: null,
    world: createWorld(),
    state: null,
    shake: 0,
    pulseCooldown: 0,
    pulseRing: null, // expanding ring drawn by the loop's caller via particles
  };
  resetRun(game);
  return game;
}

function freshState() {
  let best = 0;
  try {
    best = Number(window.localStorage.getItem('tetherstorm.best') || 0) || 0;
  } catch {
    best = 0;
  }
  return {
    score: 0,
    lives: CONFIG.lives,
    wave: 1,
    waveShards: 0,
    totalShards: 0,
    comboChain: 0,
    comboTimer: 0,
    bestChain: 0,
    pulseCharges: CONFIG.pulse.startCharges,
    shardsSincePulse: 0,
    time: 0,
    best,
    grazeCount: 0,
  };
}

function freshShip() {
  return {
    x: W / 2,
    y: H / 2 + 120,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: CONFIG.ship.radius,
    invulnerable: 0,
  };
}

function resetRun(game) {
  game.world = createWorld();
  game.ship = freshShip();
  game.state = freshState();
  game.shake = 0;
  game.pulseCooldown = 0;
  game.pulseRing = null;
  // An opening field so wave 1 starts busy.
  for (let i = 0; i < 5; i++) spawnShard(game.world, W, H);
}

export function startRun(game) {
  resetRun(game);
  game.phase = 'playing';
  unlockAudio();
  sfx.click();
}

function multiplier(chain) {
  return Math.min(CONFIG.shard.maxMultiplier, 1 + Math.floor(chain / 3));
}

function addScore(game, points) {
  game.state.score += points;
}

function collectShard(game, shard) {
  const s = game.state;
  const world = game.world;
  world.shards.splice(world.shards.indexOf(shard), 1);
  s.comboChain += 1;
  s.comboTimer = CONFIG.shard.comboWindowSec;
  s.bestChain = Math.max(s.bestChain, s.comboChain);
  const pts = CONFIG.shard.baseValue * multiplier(s.comboChain);
  addScore(game, pts);
  s.waveShards += 1;
  s.totalShards += 1;
  s.shardsSincePulse += 1;
  if (s.shardsSincePulse >= CONFIG.pulse.rechargeEvery && s.pulseCharges < CONFIG.pulse.maxCharges) {
    s.pulseCharges += 1;
    s.shardsSincePulse = 0;
  }
  burst(world, shard.x, shard.y, '#ffd97a', 10, 180);
  sfx.pickup(s.comboChain);
  // A fresh shard appears near the pickup, so the trail keeps flowing.
  spawnShard(world, W, H, shard);
  if (s.waveShards >= CONFIG.shard.quota) advanceWave(game);
}

function advanceWave(game) {
  const s = game.state;
  s.waveShards = 0;
  addScore(game, 50 * s.wave);
  if (s.wave >= CONFIG.winWave) return; // the Core is already out there
  s.wave += 1;
  sfx.waveClear(s.wave);
  if (s.wave === CONFIG.winWave) {
    spawnCore(game.world, W, H);
    sfx.coreSpawn();
  }
}

function firePulse(game) {
  const s = game.state;
  if (s.pulseCharges <= 0 || game.pulseCooldown > 0) return;
  s.pulseCharges -= 1;
  game.pulseCooldown = CONFIG.pulse.cooldownSec;
  game.shake = Math.max(game.shake, CONFIG.shakeOnPulse);
  const ship = game.ship;
  const world = game.world;
  game.pulseRing = { x: ship.x, y: ship.y, r: 10, max: CONFIG.pulse.radius, life: 0.35 };
  sfx.pulse();
  let cleared = 0;
  for (const list of [world.rocks, world.chasers, world.mines]) {
    for (let i = list.length - 1; i >= 0; i--) {
      const e = list[i];
      if (circlesHit(ship.x, ship.y, CONFIG.pulse.radius, e.x, e.y, e.radius)) {
        burst(world, e.x, e.y, '#ff5db1', 12, 220);
        list.splice(i, 1);
        cleared += 1;
      }
    }
  }
  if (cleared > 0) {
    addScore(game, cleared * CONFIG.pulse.rockValue);
    sfx.rockPop();
  }
}

function hitShip(game) {
  const s = game.state;
  const ship = game.ship;
  if (ship.invulnerable > 0) return;
  s.lives -= 1;
  s.comboChain = 0;
  s.comboTimer = 0;
  ship.invulnerable = CONFIG.ship.invulnerableSec;
  game.shake = CONFIG.shakeOnDeath;
  burst(game.world, ship.x, ship.y, '#39d5ff', 26, 340);
  burst(game.world, ship.x, ship.y, '#ff5db1', 18, 260);
  sfx.death();
  if (s.lives <= 0) {
    game.phase = 'gameover';
    sfx.gameOver();
    saveBest(game);
  }
}

function saveBest(game) {
  const s = game.state;
  if (s.score > s.best) {
    s.best = s.score;
    try {
      window.localStorage.setItem('tetherstorm.best', String(s.best));
    } catch {
      // Storage may be unavailable (private mode, hosted sandbox): best
      // score is a nicety, never a dependency.
    }
  }
}

function winRun(game) {
  game.phase = 'victory';
  game.state.score += 500; // Star Core bonus.
  saveBest(game);
  burst(game.world, game.world.core.x, game.world.core.y, '#ffd700', 40, 420);
  game.world.core = null;
  sfx.win();
}

/** Handle menu keys and the pause/mute/restart keys, any phase. */
export function handleGlobalKeys(game, input) {
  if (input.wasPressed('KeyM')) {
    toggleMute();
  }
  if (game.phase === 'title') {
    if (input.wasPressed('Enter') || input.wasPressed('Space') || input.clicked) {
      startRun(game);
    }
    return;
  }
  if (game.phase === 'gameover' || game.phase === 'victory') {
    if (input.wasPressed('KeyR') || input.wasPressed('Enter') || input.wasPressed('Space') || input.clicked) {
      startRun(game);
    }
    return;
  }
  if (game.phase === 'playing' && input.wasPressed('KeyP')) {
    game.phase = 'paused';
    return;
  }
  if (game.phase === 'paused' && (input.wasPressed('KeyP') || input.wasPressed('Enter'))) {
    game.phase = 'playing';
  }
}

// The real per-frame update lives here so main.js stays a thin loop.
export function step(game, input, dt) {
  if (game.phase !== 'playing') return;
  const s = game.state;
  const world = game.world;
  const ship = game.ship;
  s.time += dt;
  if (ship.invulnerable > 0) ship.invulnerable -= dt;
  if (game.pulseCooldown > 0) game.pulseCooldown -= dt;
  game.shake = Math.max(0, game.shake - dt * 26);
  if (game.pulseRing) {
    game.pulseRing.r += (game.pulseRing.max - game.pulseRing.r) * dt * 14;
    game.pulseRing.life -= dt;
    if (game.pulseRing.life <= 0) game.pulseRing = null;
  }
  if (s.comboTimer > 0) {
    s.comboTimer -= dt;
    if (s.comboTimer <= 0) s.comboChain = 0;
  }

  stepShip(ship, input, CONFIG, dt, { w: W, h: H });
  updateSpawner(world, W, H, dt);
  updateEntities(world, ship, W, H, dt);

  if (input.wasPressed('Space')) firePulse(game);

  // Shard pickups.
  for (let i = world.shards.length - 1; i >= 0; i--) {
    const shard = world.shards[i];
    if (circlesHit(ship.x, ship.y, CONFIG.shard.collectRadius, shard.x, shard.y, shard.radius)) {
      collectShard(game, shard);
      if (game.phase !== 'playing') return; // victory may have triggered
    }
  }

  // The Star Core ends the run in victory.
  if (world.core && circlesHit(ship.x, ship.y, ship.radius + 6, world.core.x, world.core.y, world.core.radius)) {
    winRun(game);
    return;
  }

  // Threats: a hit costs a ship; a close pass pays a graze bonus.
  for (const t of threats(world)) {
    if (ship.invulnerable > 0) break;
    if (circlesHit(ship.x, ship.y, ship.radius - 2, t.x, t.y, t.radius - 2)) {
      hitShip(game);
      if (game.phase !== 'playing') return;
      break;
    }
    if (!t.ref.grazed && circlesHit(ship.x, ship.y, CONFIG.graze.radius, t.x, t.y, t.radius)) {
      t.ref.grazed = true;
      addScore(game, CONFIG.graze.value);
      s.grazeCount += 1;
      s.comboTimer = Math.min(CONFIG.shard.comboWindowSec, s.comboTimer + 0.6);
      sfx.graze();
    }
  }
}

export { nearestShard };

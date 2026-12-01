// TETHERSTORM boot: canvas setup, the fixed-timestep loop, and the debug
// hooks the maker's own play-test scripts drive (window.TETHERSTORM).
import { CONFIG } from './config.js';
import { unlockAudio } from './audio.js';
import { createInput } from './input.js';
import { createGame, handleGlobalKeys, startRun, step } from './game.js';
import { render } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CONFIG.width;
canvas.height = CONFIG.height;

const input = createInput(canvas);
const game = createGame();

let last = performance.now();
let elapsed = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  elapsed += dt;

  unlockAudio();
  handleGlobalKeys(game, input);
  step(game, input, dt);
  render(ctx, game, input, elapsed);
  input.endFrame();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

// ---- Maker hooks: only the play-test and screenshot scripts use these. ----
window.TETHERSTORM = {
  version: 1,
  game,
  input,
  get state() {
    return {
      phase: game.phase,
      score: game.state.score,
      lives: game.state.lives,
      wave: game.state.wave,
      waveShards: game.state.waveShards,
      totalShards: game.state.totalShards,
      comboChain: game.state.comboChain,
      pulseCharges: game.state.pulseCharges,
      ship: { x: game.ship.x, y: game.ship.y, vx: game.ship.vx, vy: game.ship.vy },
      shards: game.world.shards.map((s) => ({ x: s.x, y: s.y })),
      rocks: game.world.rocks.map((r) => ({ x: r.x, y: r.y, radius: r.radius })),
      chasers: game.world.chasers.map((c) => ({ x: c.x, y: c.y })),
      mines: game.world.mines.map((m) => ({ x: m.x, y: m.y })),
      core: game.world.core ? { x: game.world.core.x, y: game.world.core.y } : null,
    };
  },
  /** Start a run from the title screen, exactly as a click would. */
  start() {
    startRun(game);
  },
  /** Jump to wave 9 with the quota nearly met, so the Core path is testable. */
  skipToCore() {
    game.state.wave = 9;
    game.state.waveShards = CONFIG.shard.quota - 1;
    game.world.core = null;
  },
  /** End the run through the game's own hit rule, three times. */
  forceLoss() {
    for (let i = 0; i < 3; i++) {
      game.ship.invulnerable = 0;
      game.state.lives = 1;
      // Place a rock on the ship and let the real collision step run.
      game.world.rocks.push({
        x: game.ship.x,
        y: game.ship.y,
        vx: 0,
        vy: 0,
        radius: 24,
        rot: 0,
        rotSpeed: 0,
        verts: [{ a: 0, r: 24 }],
        grazed: true,
        born: 0,
      });
      step(game, input, 1 / 60);
      if (game.phase !== 'playing') break;
      game.state.lives = 1;
      game.ship.invulnerable = 0;
    }
  },
};

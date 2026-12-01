// TETHERSTORM tuning: every number the game balances on lives here, so a
// balance pass touches one file and nothing else.
export const CONFIG = {
  width: 1280,
  height: 800,

  ship: {
    radius: 14,
    // Pull toward the cursor while the mouse button is held.
    tetherAccel: 1500,
    // WASD / arrow nudge thrust.
    thrustAccel: 950,
    maxSpeed: 560,
    // Exponential drag per second.
    drag: 0.55,
    // Seconds of blink after a hit.
    invulnerableSec: 2.0,
  },

  // Shards are the score. A wave ends when its quota is collected.
  shard: {
    radius: 10,
    collectRadius: 30,
    baseValue: 10,
    // One wave's quota: collect this many shards to advance.
    quota: 12,
    // Combo: pickups chained inside this window raise the multiplier.
    comboWindowSec: 4,
    // Multiplier = 1 + floor(chain / 3), capped here.
    maxMultiplier: 8,
  },

  // Rocks: the threat. Spawn interval and caps scale with the wave.
  rock: {
    baseIntervalSec: 1.7,
    intervalPerWave: 0.11,
    minIntervalSec: 0.55,
    baseCap: 5,
    capPerWave: 2,
    maxCap: 22,
    minRadius: 15,
    maxRadius: 30,
    minSpeed: 55,
    maxSpeed: 150,
    speedPerWave: 9,
  },

  chaser: {
    firstWave: 3,
    radius: 14,
    accel: 130,
    maxSpeed: 165,
    speedPerWave: 7,
  },

  mine: {
    firstWave: 5,
    radius: 12,
    orbitRadius: 90,
    orbitSpeed: 1.1,
  },

  // SPACE shock pulse: clears rocks around the ship.
  pulse: {
    radius: 190,
    maxCharges: 3,
    startCharges: 3,
    cooldownSec: 0.6,
    rockValue: 25,
    // +1 charge every time this many shards are collected.
    rechargeEvery: 12,
  },

  // Near-miss bonus: a rock that passes close without touching.
  graze: { radius: 46, value: 15 },

  lives: 3,
  // Reaching this wave spawns the Star Core: collect it to win.
  winWave: 10,

  // Juice.
  shakeOnDeath: 14,
  shakeOnPulse: 5,
};

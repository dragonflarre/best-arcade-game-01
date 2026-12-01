// TETHERSTORM render: every pixel the player sees. The HUD is drawn on the
// canvas itself (never DOM) so a screenshot always shows the complete game:
// score at the top, lives in a corner, the wave number, and the final score
// on the game-over screen.
import { CONFIG } from './config.js';

const W = CONFIG.width;
const H = CONFIG.height;

// A fixed starfield: three parallax layers, generated once.
const STAR_LAYERS = [70, 46, 26].map((count, layer) => {
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: Math.random() * W,
      y: Math.random() * H,
      r: 0.6 + layer * 0.55 + Math.random() * 0.7,
      tw: Math.random() * Math.PI * 2,
    });
  }
  return stars;
});

// Soft nebula blobs, pre-rendered once to an offscreen canvas.
let nebulaCanvas = null;
function nebula() {
  if (nebulaCanvas) return nebulaCanvas;
  nebulaCanvas = document.createElement('canvas');
  nebulaCanvas.width = W;
  nebulaCanvas.height = H;
  const c = nebulaCanvas.getContext('2d');
  const blobs = [
    { x: 220, y: 160, r: 330, color: 'rgba(88, 40, 180, 0.20)' },
    { x: 1080, y: 640, r: 360, color: 'rgba(16, 120, 140, 0.20)' },
    { x: 1020, y: 120, r: 260, color: 'rgba(180, 40, 90, 0.13)' },
    { x: 240, y: 660, r: 280, color: 'rgba(30, 80, 200, 0.14)' },
  ];
  for (const b of blobs) {
    const g = c.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
    g.addColorStop(0, b.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
  }
  return nebulaCanvas;
}

function drawBackground(ctx, time, shakeX, shakeY) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#060614');
  g.addColorStop(0.55, '#0a0a26');
  g.addColorStop(1, '#12082a');
  ctx.fillStyle = g;
  ctx.fillRect(-20, -20, W + 40, H + 40);
  ctx.drawImage(nebula(), 0, 0);
  ctx.save();
  ctx.translate(shakeX, shakeY);
  STAR_LAYERS.forEach((stars, layer) => {
    for (const s of stars) {
      const a = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.7 + s.tw));
      ctx.globalAlpha = a * (0.5 + layer * 0.25);
      ctx.fillStyle = '#cfe6ff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawShip(ctx, ship, input, time, invulnerable) {
  if (invulnerable > 0 && Math.floor(time * 14) % 2 === 0) return; // blink
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  // Glow.
  ctx.shadowColor = '#39d5ff';
  ctx.shadowBlur = 18;
  // Hull: a swept dart.
  ctx.fillStyle = '#e8fbff';
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  // Cockpit.
  ctx.fillStyle = '#ff5db1';
  ctx.beginPath();
  ctx.arc(6, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  // Engine flame while the tether pulls.
  if (input.tetherHeld) {
    const f = 12 + Math.sin(time * 40) * 4;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-12 - f, 0);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawTether(ctx, ship, input) {
  if (!input.tetherHeld) return;
  const dx = input.mouseX - ship.x;
  const dy = input.mouseY - ship.y;
  const d = Math.hypot(dx, dy);
  if (d < 8) return;
  const grad = ctx.createLinearGradient(ship.x, ship.y, input.mouseX, input.mouseY);
  grad.addColorStop(0, 'rgba(57, 213, 255, 0.85)');
  grad.addColorStop(1, 'rgba(57, 213, 255, 0.12)');
  ctx.save();
  ctx.strokeStyle = grad;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([10, 8]);
  ctx.lineDashOffset = -performance.now() / 18;
  ctx.beginPath();
  ctx.moveTo(ship.x, ship.y);
  ctx.lineTo(input.mouseX, input.mouseY);
  ctx.stroke();
  ctx.setLineDash([]);
  // Cursor well: a pulsing ring where the gravity sits.
  ctx.strokeStyle = 'rgba(57, 213, 255, 0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(input.mouseX, input.mouseY, 12 + Math.sin(performance.now() / 160) * 3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawShard(ctx, s) {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.spin);
  ctx.shadowColor = '#ffc247';
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.lineTo(8, 0);
  ctx.lineTo(0, 11);
  ctx.lineTo(-8, 0);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.moveTo(0, -5);
  ctx.lineTo(3.5, 0);
  ctx.lineTo(0, 5);
  ctx.lineTo(-3.5, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawRock(ctx, r) {
  ctx.save();
  ctx.translate(r.x, r.y);
  ctx.rotate(r.rot);
  ctx.fillStyle = '#3a2b4d';
  ctx.strokeStyle = '#ff4d6d';
  ctx.lineWidth = 2;
  ctx.shadowColor = '#ff4d6d';
  ctx.shadowBlur = 8;
  ctx.beginPath();
  r.verts.forEach((v, i) => {
    const x = Math.cos(v.a) * v.r;
    const y = Math.sin(v.a) * v.r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.arc(-r.radius * 0.25, -r.radius * 0.25, r.radius * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawChaser(ctx, c) {
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(c.rot);
  ctx.shadowColor = '#ff2e63';
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#ff2e63';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = i % 2 === 0 ? c.radius + 6 : c.radius * 0.55;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#1a0512';
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMine(ctx, m, time) {
  const pulse = 1 + Math.sin(m.pulse) * 0.18;
  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.shadowColor = '#b967ff';
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#b967ff';
  ctx.beginPath();
  ctx.arc(0, 0, m.radius * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(185, 103, 255, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, m.orbitRadius * 0 + 26 + Math.sin(time * 2) * 3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#2a0a3d';
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCore(ctx, core, time) {
  ctx.save();
  ctx.translate(core.x, core.y);
  ctx.rotate(core.rot);
  const glow = 26 + Math.sin(time * 3) * 8;
  ctx.shadowColor = '#ffd700';
  ctx.shadowBlur = glow;
  const g = ctx.createRadialGradient(0, 0, 4, 0, 0, core.radius);
  g.addColorStop(0, '#fff8d0');
  g.addColorStop(0.5, '#ffd700');
  g.addColorStop(1, '#ff8c00');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, core.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255, 215, 0, 0.75)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 2; i++) {
    ctx.save();
    ctx.rotate(i * 0.9 + time * 0.4);
    ctx.beginPath();
    ctx.ellipse(0, 0, core.radius + 16, (core.radius + 16) * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---- HUD ----

function drawLives(ctx, lives) {
  for (let i = 0; i < 3; i++) {
    const x = 44 + i * 34;
    const y = 40;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = i < lives ? '#39d5ff' : 'rgba(120,120,150,0.35)';
    ctx.beginPath();
    ctx.moveTo(13, 0);
    ctx.lineTo(-8, -7);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-8, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#8fa3c8';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('SHIPS', 30, 66);
}

export function drawHUD(ctx, game) {
  const s = game.state;
  ctx.save();
  ctx.textBaseline = 'middle';
  // Score, top centre, big.
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(s.score).padStart(6, '0'), W / 2, 34);
  ctx.fillStyle = '#8fa3c8';
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillText('S C O R E', W / 2, 60);
  // Lives, top left.
  drawLives(ctx, s.lives);
  // Wave, top right.
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`WAVE ${s.wave}`, W - 30, 34);
  ctx.fillStyle = '#8fa3c8';
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillText(`SHARDS ${s.waveShards}/${CONFIG.shard.quota}`, W - 30, 60);
  // Combo, under the score.
  if (s.comboChain > 1) {
    const mult = Math.min(CONFIG.shard.maxMultiplier, 1 + Math.floor(s.comboChain / 3));
    ctx.fillStyle = '#ffc247';
    ctx.font = '800 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`x${mult}  COMBO ${s.comboChain}`, W / 2, 92);
    const frac = Math.max(0, s.comboTimer / CONFIG.shard.comboWindowSec);
    ctx.fillStyle = 'rgba(255, 194, 71, 0.25)';
    ctx.fillRect(W / 2 - 70, 106, 140, 5);
    ctx.fillStyle = '#ffc247';
    ctx.fillRect(W / 2 - 70, 106, 140 * frac, 5);
  }
  // Pulse charges, bottom left.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8fa3c8';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('PULSE  [SPACE]', 30, H - 44);
  for (let i = 0; i < CONFIG.pulse.maxCharges; i++) {
    ctx.fillStyle = i < s.pulseCharges ? '#39d5ff' : 'rgba(120,120,150,0.3)';
    ctx.beginPath();
    ctx.arc(44 + i * 22, H - 22, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  // Controls reminder, bottom right.
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(143, 163, 200, 0.8)';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('HOLD MOUSE: TETHER   •   WASD: NUDGE   •   P: PAUSE   •   M: MUTE', W - 30, H - 28);
  ctx.restore();
}

function panel(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 8, 24, 0.82)';
  ctx.strokeStyle = 'rgba(57, 213, 255, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function title(ctx, text, y, size, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.font = `800 ${size}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, W / 2, y);
  ctx.restore();
}

function body(ctx, text, y, size, color, align = 'center') {
  ctx.save();
  ctx.fillStyle = color;
  ctx.font = `600 ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, W / 2, y);
  ctx.restore();
}

export function drawTitleScreen(ctx, time) {
  panel(ctx, W / 2 - 420, 150, 840, 500);
  title(ctx, 'TETHERSTORM', 240, 72, '#ffffff');
  body(ctx, 'A GRAVITY-TETHER ARCADE', 292, 16, '#39d5ff');
  body(ctx, 'Hold the mouse button: your ship is pulled toward the cursor.', 360, 19, '#dfe9ff');
  body(ctx, 'Release to fling. Grab the golden shards. Dodge the rocks.', 392, 19, '#dfe9ff');
  body(ctx, 'Near misses pay +15. SPACE fires a shock pulse.', 424, 19, '#dfe9ff');
  body(ctx, 'Survive to WAVE 10 and steal the STAR CORE to win.', 456, 19, '#ffc247');
  const blink = 0.75 + 0.25 * Math.sin(time * 4);
  ctx.save();
  ctx.globalAlpha = blink;
  body(ctx, '—  CLICK OR PRESS ENTER TO LAUNCH  —', 540, 22, '#39d5ff');
  ctx.restore();
  body(ctx, '3 ships  •  10 waves  •  one tether', 592, 15, '#8fa3c8');
  void time;
}

export function drawGameOverScreen(ctx, game) {
  const s = game.state;
  panel(ctx, W / 2 - 380, 200, 760, 400);
  title(ctx, 'GAME OVER', 280, 64, '#ff4d6d');
  body(ctx, `FINAL SCORE   ${String(s.score).padStart(6, '0')}`, 360, 26, '#ffffff');
  body(ctx, `WAVE REACHED  ${s.wave}    •    SHARDS  ${s.totalShards}    •    BEST CHAIN  ${s.bestChain}`, 410, 18, '#dfe9ff');
  body(ctx, s.score >= s.best ? 'NEW BEST SCORE!' : `BEST  ${String(s.best).padStart(6, '0')}`, 452, 18, '#ffc247');
  const blink = 0.75 + 0.25 * Math.sin(performance.now() / 300);
  ctx.save();
  ctx.globalAlpha = blink;
  body(ctx, '—  PRESS R OR CLICK TO FLY AGAIN  —', 520, 20, '#39d5ff');
  ctx.restore();
}

export function drawVictoryScreen(ctx, game) {
  const s = game.state;
  panel(ctx, W / 2 - 380, 200, 760, 400);
  title(ctx, 'STAR CORE SECURED!', 280, 54, '#ffd700');
  body(ctx, 'YOU WIN — THE TETHER HOLDS THE GALAXY', 340, 18, '#39d5ff');
  body(ctx, `FINAL SCORE   ${String(s.score).padStart(6, '0')}`, 400, 26, '#ffffff');
  body(ctx, `WAVES CLEARED  10    •    SHARDS  ${s.totalShards}    •    BEST CHAIN  ${s.bestChain}`, 448, 18, '#dfe9ff');
  const blink = 0.75 + 0.25 * Math.sin(performance.now() / 300);
  ctx.save();
  ctx.globalAlpha = blink;
  body(ctx, '—  PRESS R OR CLICK TO PLAY AGAIN  —', 520, 20, '#39d5ff');
  ctx.restore();
}

export function drawPausedScreen(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 6, 18, 0.6)';
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
  title(ctx, 'PAUSED', H / 2 - 20, 56, '#ffffff');
  body(ctx, 'Press P to resume', H / 2 + 40, 18, '#8fa3c8');
}

export function drawHint(ctx, time) {
  const blink = 0.7 + 0.3 * Math.sin(time * 5);
  ctx.save();
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('HOLD THE MOUSE BUTTON — THE TETHER PULLS YOUR SHIP', W / 2, H - 90);
  ctx.restore();
}

export function render(ctx, game, input, time) {
  const shakeMag = game.shake;
  const shakeX = (Math.random() * 2 - 1) * shakeMag;
  const shakeY = (Math.random() * 2 - 1) * shakeMag;
  drawBackground(ctx, time, shakeX, shakeY);
  ctx.save();
  ctx.translate(shakeX, shakeY);
  const world = game.world;
  for (const s of world.shards) drawShard(ctx, s);
  if (world.core) drawCore(ctx, world.core, time);
  for (const m of world.mines) drawMine(ctx, m, time);
  for (const r of world.rocks) drawRock(ctx, r);
  for (const c of world.chasers) drawChaser(ctx, c);
  drawParticles(ctx, world.particles);
  if (game.pulseRing) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, game.pulseRing.life / 0.35);
    ctx.strokeStyle = '#39d5ff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(game.pulseRing.x, game.pulseRing.y, game.pulseRing.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  if (game.phase === 'playing' || game.phase === 'paused') {
    drawTether(ctx, game.ship, input);
    drawShip(ctx, game.ship, input, time, game.ship.invulnerable);
  }
  ctx.restore();
  if (game.phase === 'playing' || game.phase === 'paused') drawHUD(ctx, game);
  if (game.phase === 'playing' && game.state.time < 6 && game.state.wave === 1) {
    drawHint(ctx, time);
  }
  if (game.phase === 'title') drawTitleScreen(ctx, time);
  else if (game.phase === 'gameover') drawGameOverScreen(ctx, game);
  else if (game.phase === 'victory') drawVictoryScreen(ctx, game);
  else if (game.phase === 'paused') drawPausedScreen(ctx);
}

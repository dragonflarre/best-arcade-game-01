// TETHERSTORM physics: small vector helpers plus the two movement rules the
// whole game hangs on — the gravity tether and the ship's inertia.
export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function dist2(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

export function rand(lo, hi) {
  return lo + Math.random() * (hi - lo);
}

export function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Move the ship one step. While the tether is held the cursor is a gravity
 * well: the ship accelerates toward it, so the player steers by pulling and
 * flinging, never by pointing. Keyboard thrust adds a nudge on top.
 * Returns nothing; mutates ship in place.
 */
export function stepShip(ship, input, cfg, dt, bounds) {
  const s = cfg.ship;
  if (input.tetherHeld) {
    const dx = input.mouseX - ship.x;
    const dy = input.mouseY - ship.y;
    const d = Math.hypot(dx, dy);
    if (d > 4) {
      const pull = s.tetherAccel * Math.min(1, d / 240);
      ship.vx += (dx / d) * pull * dt;
      ship.vy += (dy / d) * pull * dt;
    }
  }
  let tx = 0;
  let ty = 0;
  if (input.isDown('KeyA') || input.isDown('ArrowLeft')) tx -= 1;
  if (input.isDown('KeyD') || input.isDown('ArrowRight')) tx += 1;
  if (input.isDown('KeyW') || input.isDown('ArrowUp')) ty -= 1;
  if (input.isDown('KeyS') || input.isDown('ArrowDown')) ty += 1;
  if (tx !== 0 || ty !== 0) {
    const n = Math.hypot(tx, ty);
    ship.vx += (tx / n) * s.thrustAccel * dt;
    ship.vy += (ty / n) * s.thrustAccel * dt;
  }

  // Drag, then clamp speed, then integrate. Walls bounce softly.
  const dragF = Math.exp(-s.drag * dt);
  ship.vx *= dragF;
  ship.vy *= dragF;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > s.maxSpeed) {
    ship.vx = (ship.vx / speed) * s.maxSpeed;
    ship.vy = (ship.vy / speed) * s.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  const r = ship.radius;
  if (ship.x < r) {
    ship.x = r;
    ship.vx = Math.abs(ship.vx) * 0.6;
  } else if (ship.x > bounds.w - r) {
    ship.x = bounds.w - r;
    ship.vx = -Math.abs(ship.vx) * 0.6;
  }
  if (ship.y < r) {
    ship.y = r;
    ship.vy = Math.abs(ship.vy) * 0.6;
  } else if (ship.y > bounds.h - r) {
    ship.y = bounds.h - r;
    ship.vy = -Math.abs(ship.vy) * 0.6;
  }
  // Face the velocity; idle faces the cursor.
  if (speed > 30) ship.angle = Math.atan2(ship.vy, ship.vx);
  else ship.angle = Math.atan2(input.mouseY - ship.y, input.mouseX - ship.x);
}

export function circlesHit(ax, ay, ar, bx, by, br) {
  const rr = ar + br;
  return dist2(ax, ay, bx, by) < rr * rr;
}

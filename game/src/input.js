// TETHERSTORM input: one object that owns every mouse and keyboard fact the
// game reads, so game logic never touches DOM events directly.
export function createInput(canvas) {
  const input = {
    // Cursor position in canvas pixels.
    mouseX: 640,
    mouseY: 400,
    // Is the tether button held right now?
    tetherHeld: false,
    // Keys currently down, by KeyboardEvent.code.
    keys: new Set(),
    // Edge-triggered actions, consumed by the game once per frame.
    pressed: new Set(),
    // Mouse click edge (for menus), in canvas pixels.
    clicked: null,
  };

  function toCanvas(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * canvas.width,
      y: ((e.clientY - r.top) / r.height) * canvas.height,
    };
  }

  canvas.addEventListener('mousemove', (e) => {
    const p = toCanvas(e);
    input.mouseX = p.x;
    input.mouseY = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toCanvas(e);
    input.mouseX = p.x;
    input.mouseY = p.y;
    if (e.button === 0) {
      input.tetherHeld = true;
      input.clicked = { x: p.x, y: p.y };
    }
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) input.tetherHeld = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (!e.repeat) {
      input.keys.add(e.code);
      input.pressed.add(e.code);
    }
  });
  window.addEventListener('keyup', (e) => {
    input.keys.delete(e.code);
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
    input.tetherHeld = false;
  });

  // The game calls this at the end of each frame: edge triggers live one frame.
  input.endFrame = () => {
    input.pressed.clear();
    input.clicked = null;
  };

  input.wasPressed = (code) => input.pressed.has(code);
  input.isDown = (code) => input.keys.has(code);
  return input;
}

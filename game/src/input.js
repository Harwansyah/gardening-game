// KEBUN CERIA — keyboard and mouse state for one frame. The game polls
// this (held keys, just-pressed keys, mouse position and just-clicked cells)
// instead of wiring handlers through the world, so the self-test can drive
// the same interface with scripted input.
export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, inside: false, clicked: false, clickX: 0, clickY: 0 };

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.add(event.code);
    pressed.add(event.code);
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPoint(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.inside = true;
  });
  canvas.addEventListener('mouseleave', () => {
    mouse.inside = false;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = canvasPoint(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.inside = true;
    mouse.clicked = true;
    mouse.clickX = p.x;
    mouse.clickY = p.y;
  });

  return {
    keys,
    mouse,
    /** True only on the frame the key went down. */
    wasPressed(code) {
      return pressed.has(code);
    },
    /** True while the key is held. */
    isDown(code) {
      return keys.has(code);
    },
    /** True only on the frame the mouse went down; consumes the click. */
    takeClick() {
      if (!mouse.clicked) return null;
      mouse.clicked = false;
      return { x: mouse.clickX, y: mouse.clickY };
    },
    /** Clear the just-pressed set at the end of each frame. */
    endFrame() {
      pressed.clear();
    },
    /** Scripted input for the self-test: pretend a key was pressed. */
    fakePress(code) {
      pressed.add(code);
      keys.add(code);
    },
    fakeRelease(code) {
      keys.delete(code);
    },
    fakeClick(x, y) {
      mouse.x = x;
      mouse.y = y;
      mouse.inside = true;
      mouse.clicked = true;
      mouse.clickX = x;
      mouse.clickY = y;
    },
  };
}

// Keyboard + mouse input. One object, read by the update step.
export function createInput(canvas) {
  const input = {
    left: false,
    right: false,
    startPressed: false, // Space / Enter / click: start or restart, consumed by the update step
    pausePressed: false,
    mouseX: 0,
    mouseY: 0,
    mouseSeen: false,
  };

  const KEYMAP = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
  };

  window.addEventListener('keydown', (e) => {
    if (KEYMAP[e.code] !== undefined) {
      input[KEYMAP[e.code]] = true;
      e.preventDefault();
    }
    if (e.code === 'Space' || e.code === 'Enter') {
      input.startPressed = true;
      e.preventDefault();
    }
    if (e.code === 'KeyP') input.pausePressed = true;
  });
  window.addEventListener('keyup', (e) => {
    if (KEYMAP[e.code] !== undefined) input[KEYMAP[e.code]] = false;
  });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = e.clientX - r.left;
    input.mouseY = e.clientY - r.top;
    input.mouseSeen = true;
  });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    input.startPressed = true;
    const r = canvas.getBoundingClientRect();
    input.mouseX = e.clientX - r.left;
    input.mouseY = e.clientY - r.top;
    input.mouseSeen = true;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  return input;
}

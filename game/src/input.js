// input.js — keyboard and mouse for the pilot: WASD/arrows or mouse to fly,
// Shift/Ctrl or the wheel for throttle, and single-key systems (gear, flaps,
// camera, pause, sound). Discrete presses are reported through onAction.

export function createInput(canvas, onAction) {
  const keys = new Set();
  const mouse = { x: 0, y: 0, active: false, seen: false };

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (!e.repeat) onAction(k);
    keys.add(k);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    mouse.seen = true;
    mouse.active = Math.abs(mouse.x) > 0.06 || Math.abs(mouse.y) > 0.06;
  });
  canvas.addEventListener('mouseleave', () => { mouse.active = false; });
  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    onAction('click', {
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
    });
  });
  let wheelThrottle = 0;
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    wheelThrottle += e.deltaY < 0 ? 0.09 : -0.09;
  }, { passive: false });

  // The pilot's intent this frame, keyboard and mouse blended.
  function read() {
    let pitch = 0, roll = 0, throttleDelta = 0;
    if (keys.has('arrowup') || keys.has('w')) pitch += 1;
    if (keys.has('arrowdown') || keys.has('s')) pitch -= 1;
    if (keys.has('arrowright') || keys.has('d')) roll += 1;
    if (keys.has('arrowleft') || keys.has('a')) roll -= 1;
    if (keys.has('shift')) throttleDelta += 1;
    if (keys.has('control')) throttleDelta -= 1;
    if (mouse.active && pitch === 0 && roll === 0) {
      roll = clampMouse(mouse.x * 1.25);
      pitch = clampMouse(-mouse.y * 1.05);
    }
    const wheel = wheelThrottle;
    wheelThrottle = 0;
    return { pitch, roll, throttleDelta: throttleDelta + wheel * 6 };
  }
  return { read, keys };
}
const clampMouse = (v) => Math.max(-1, Math.min(1, v));

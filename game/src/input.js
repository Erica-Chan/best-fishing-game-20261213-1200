// Keyboard + mouse, both play the whole game.
// Mouse: move to aim, hold/release to cast, click to hook, hold to reel,
// click panel buttons. Keys: A/D aim, W/S hook depth, SPACE cast/hook/reel,
// 1-3 bait, 4-6 upgrades, ENTER continue, P pause, M mute, R restart.
export function makeInput(canvas, toGame) {
  const input = {
    keys: new Set(), pressed: new Set(),
    mouseX: 620, mouseY: 300, mouseDown: false, clicked: null,
    holding() { return this.mouseDown || this.keys.has('Space'); },
    consumePress(code) {
      if (this.pressed.has(code)) { this.pressed.delete(code); return true; }
      return false;
    },
    endFrame() { this.pressed.clear(); this.clicked = null; },
  };
  window.addEventListener('keydown', (e) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (!e.repeat) input.pressed.add(e.code);
    input.keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.code));
  canvas.addEventListener('mousemove', (e) => {
    const p = toGame(e); input.mouseX = p.x; input.mouseY = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toGame(e); input.mouseX = p.x; input.mouseY = p.y;
    input.mouseDown = true; input.clicked = p; input.pressed.add('Mouse');
  });
  window.addEventListener('mouseup', () => { input.mouseDown = false; });
  return input;
}

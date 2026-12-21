export function readDirection(keys) {
  return {
    x: Number(Boolean(keys.right?.isDown || keys.d?.isDown)) - Number(Boolean(keys.left?.isDown || keys.a?.isDown)),
    y: Number(Boolean(keys.down?.isDown || keys.s?.isDown)) - Number(Boolean(keys.up?.isDown || keys.w?.isDown))
  };
}

export function bindPlayerInput(canvas, setTarget, camera, interact = () => false) {
  const keys = {};
  const supported = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyA', 'KeyS', 'KeyD']);
  const down = event => {
    if (event.code === 'Enter' && document.activeElement === canvas) {
      event.preventDefault();
      interact();
      return;
    }
    if (!supported.has(event.code) || document.activeElement !== canvas) return;
    event.preventDefault();
    keys[event.code] = true;
  };
  const up = event => { delete keys[event.code]; };
  const clear = () => { for (const key of Object.keys(keys)) delete keys[key]; };
  const point = event => {
    canvas.focus({ preventScroll: true });
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * camera.width / rect.width;
    const y = (event.clientY - rect.top) * camera.height / rect.height;
    const world = camera.getWorldPoint(x, y);
    if (interact(world)) return;
    setTarget({ x: world.x, y: world.y });
  };
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', 'Ocean play area. Use arrow keys or WASD to swim. Press Enter near a shark to interact.');
  canvas.addEventListener('pointerdown', point);
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', clear);
  canvas.addEventListener('blur', clear);
  return {
    direction: () => readDirection({
      left: { isDown: keys.ArrowLeft }, right: { isDown: keys.ArrowRight },
      up: { isDown: keys.ArrowUp }, down: { isDown: keys.ArrowDown },
      w: { isDown: keys.KeyW }, a: { isDown: keys.KeyA },
      s: { isDown: keys.KeyS }, d: { isDown: keys.KeyD }
    }),
    destroy() {
      canvas.removeEventListener('pointerdown', point);
      canvas.removeEventListener('blur', clear);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', clear);
      clear();
    }
  };
}

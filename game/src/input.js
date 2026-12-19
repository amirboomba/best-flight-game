export function createInput(canvas) {
  const keys = new Set();
  let pointerDX = 0;
  let pointerDY = 0;
  let locked = false;

  function onKey(e, down) {
    const k = e.key.toLowerCase();
    if (["arrowup","arrowdown","arrowleft","arrowright"," ","escape"].includes(k) || /^[wasdcpqe]$/.test(k)) {
      e.preventDefault();
    }
    if (down) keys.add(k); else keys.delete(k);
  }

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    onKey(e, true);
    if (e.key.toLowerCase() === 'c') input._toggleView = true;
    if (e.key.toLowerCase() === 'p' || e.key === 'Escape') input._togglePause = true;
    if (e.key === 'Enter') input._confirm = true;
  });
  window.addEventListener('keyup', (e) => onKey(e, false));

  canvas.addEventListener('click', () => {
    if (!locked && canvas.requestPointerLock) canvas.requestPointerLock();
    input._confirm = true;
  });
  document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === canvas; });
  document.addEventListener('mousemove', (e) => {
    if (!locked) return;
    pointerDX += e.movementX || 0;
    pointerDY += e.movementY || 0;
  });

  const input = {
    _toggleView: false,
    _togglePause: false,
    _confirm: false,
    consumeToggleView() { const v = this._toggleView; this._toggleView = false; return v; },
    consumeTogglePause() { const v = this._togglePause; this._togglePause = false; return v; },
    consumeConfirm() { const v = this._confirm; this._confirm = false; return v; },
    readPointer() {
      const dx = pointerDX; const dy = pointerDY;
      pointerDX = 0; pointerDY = 0;
      return { dx, dy, locked };
    },
    throttleDelta() {
      return (keys.has('w') ? 1 : 0) - (keys.has('s') ? 1 : 0);
    },
    pitchInput() {
      return (keys.has('arrowdown') ? 1 : 0) - (keys.has('arrowup') ? 1 : 0); // up arrow noses up (negative pitch in our convention handled in plane)
    },
    rollInput() {
      return (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0) + (keys.has('arrowright') ? 1 : 0) - (keys.has('arrowleft') ? 1 : 0);
    },
    yawInput() {
      return (keys.has('e') ? 1 : 0) - (keys.has('q') ? 1 : 0);
    },
    brake() { return keys.has(' '); },
    isDown(k) { return keys.has(k); }
  };
  return input;
}

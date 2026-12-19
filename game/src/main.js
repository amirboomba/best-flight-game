// Ridge Runner: a complete offline flight game. One fixed-step loop reads input, advances the
// flight model, moves the cameras and paints the scene. The HUD is HTML so every instrument stays
// sharp in screenshots; the world and the aircraft are drawn with the vendored three.js build.
//
// ?shot=runway|ring|cockpit|approach stages a scene instead of running the loop, paints it twice
// and sets window.__shotReady, so the four screenshots are real frames of the real renderer.
const THREE = window.THREE; // vendored UMD build, loaded by index.html before this module
import { RINGS, WORLD, PLANE, COLORS } from './config.js';
import { createWorld } from './world.js';
import { createAircraft } from './aircraft.js';
import { createFlight } from './flight.js';
import { createInput } from './input.js';

const canvas = document.getElementById('game');
const overlay = document.getElementById('overlay');
const panel = document.getElementById('panel');
const status = document.getElementById('status');
const hud = document.getElementById('hud');
const el = (id) => document.getElementById(id);

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.92;

const scene = new THREE.Scene();
scene.background = new THREE.Color(COLORS.skyTop);
scene.fog = new THREE.Fog(COLORS.fog, 900, 4200);

scene.add(new THREE.HemisphereLight(0xdff1ff, 0x365a3a, 1.35));
const sun = new THREE.DirectionalLight(0xfff1d6, 1.75);
sun.position.set(-600, 900, -400);
scene.add(sun);
const rim = new THREE.DirectionalLight(0x8fc7ff, 0.45);
rim.position.set(500, 300, 700);
scene.add(rim);

const world = createWorld(scene);
const plane = createAircraft();
plane.rotation.order = 'YXZ';
scene.add(plane);

// Gold target rings: the whole course is visible at once, with the active one pulsing.
const ringMeshes = RINGS.map((r, i) => {
  const group = new THREE.Group();
  group.position.set(r.x, r.y, r.z);
  const torus = new THREE.Mesh(
    new THREE.TorusGeometry(r.radius, 1.15, 8, 40),
    new THREE.MeshStandardMaterial({ color: COLORS.ring, emissive: COLORS.ring, emissiveIntensity: 0.45, roughness: 0.4 })
  );
  group.add(torus);
  const inner = new THREE.Mesh(
    new THREE.TorusGeometry(r.radius * 0.78, 0.35, 6, 32),
    new THREE.MeshBasicMaterial({ color: 0xfff0c2, transparent: true, opacity: 0.65 })
  );
  group.add(inner);
  const next = RINGS[i + 1] || { x: 0, y: 20, z: 0 };
  group.lookAt(next.x, next.y, next.z);
  scene.add(group);
  return { group, torus, inner };
});

const flight = createFlight();
const input = createInput(canvas);

const chaseCamera = new THREE.PerspectiveCamera(66, window.innerWidth / window.innerHeight, 0.5, 9000);
const cockpitCamera = new THREE.PerspectiveCamera(74, window.innerWidth / window.innerHeight, 0.2, 9000);
let activeCamera = chaseCamera;
let view = 'chase';

// Small debug handle for local play-testing and screenshot checks; harmless in play.
window.__ridge = { flight, plane, scene, renderer, ringMeshes, world, cameras: { chaseCamera, cockpitCamera } };
let screen = 'title';
let accumulator = 0;
let lastTime = 0;
const STEP = 1 / 60;

const forward = new THREE.Vector3();
const right = new THREE.Vector3();
const cameraUp = new THREE.Vector3();
const target = new THREE.Vector3();

function basis() {
  const s = flight.state;
  forward.set(Math.sin(s.heading) * Math.cos(s.pitch), Math.sin(s.pitch), -Math.cos(s.heading) * Math.cos(s.pitch)).normalize();
  right.set(Math.cos(s.heading), 0, Math.sin(s.heading)).normalize();
  cameraUp.set(right.x * Math.sin(s.roll), Math.cos(s.roll), right.z * Math.sin(s.roll)).normalize();
  plane.rotation.set(s.pitch, s.heading, -s.roll, 'YXZ');
  plane.position.copy(s.position);
}

function updateCameras() {
  basis();
  const s = flight.state;
  chaseCamera.position.copy(s.position).addScaledVector(forward, -19).addScaledVector(cameraUp, 6.5);
  target.copy(s.position).addScaledVector(forward, 13).addScaledVector(cameraUp, 1.2);
  chaseCamera.up.copy(cameraUp);
  chaseCamera.lookAt(target);

  cockpitCamera.position.copy(s.position).addScaledVector(forward, 0.2).addScaledVector(cameraUp, 1.1);
  target.copy(s.position).addScaledVector(forward, 60);
  cockpitCamera.up.copy(cameraUp);
  cockpitCamera.lookAt(target);
  activeCamera = view === 'cockpit' ? cockpitCamera : chaseCamera;
}

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  for (const cam of [chaseCamera, cockpitCamera]) {
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
  }
}
window.addEventListener('resize', resize);

const fmt = (n) => String(Math.round(n)).padStart(3, '0');
function updateHud() {
  const s = flight.state;
  const speed = s.velocity.length() * 1.94384; // m/s to knots
  const alt = s.position.y * 3.28084;
  const heading = ((s.heading * 180 / Math.PI) % 360 + 360) % 360;
  el('ias').textContent = fmt(speed);
  el('alt').textContent = fmt(alt);
  el('hdg').textContent = String(Math.round(heading)).padStart(3, '0');
  el('vsi').textContent = (s.velocity.y * 196.85 >= 0 ? '+' : '') + Math.round(s.velocity.y * 196.85);
  el('throttleFill').style.width = `${Math.round(s.throttle * 100)}%`;
  el('fuelFill').style.width = `${Math.max(0, Math.round(s.fuel))}%`;
  el('fuelFill').style.background = s.fuel < 20 ? '#ff6b6b' : '#64e0b0';
  el('throttleVal').textContent = `${Math.round(s.throttle * 100)}%`;
  el('ringCount').textContent = `${Math.min(s.nextRing + 1, RINGS.length)}/${RINGS.length}`;
  el('mission').textContent = s.delivered ? 'RETURN / LAND' : `RING ${s.nextRing + 1} OF ${RINGS.length}`;
  el('horizonDial').style.transform = `translateY(${Math.max(-70, Math.min(70, s.pitch * 110))}px) rotate(${(-s.roll * 180 / Math.PI).toFixed(1)}deg)`;
  el('msg').textContent = s.messageTime > 0 ? s.message : '';
  el('msg').style.opacity = s.messageTime > 0 ? '1' : '0';
  el('warn').textContent = s.fuel < 20 ? 'LOW FUEL' : s.damage > 45 ? 'AIRFRAME' : '';
  el('warn').style.opacity = s.fuel < 20 || s.damage > 45 ? '1' : '0';
  status.textContent = `Airspeed ${Math.round(speed)} knots, altitude ${Math.round(alt)} feet, heading ${Math.round(heading)} degrees. ${s.delivered ? 'Return to runway.' : `Ring ${s.nextRing + 1}.`}`;
}

function updateRings(time) {
  ringMeshes.forEach((mesh, i) => {
    const done = flight.state.rings[i].done;
    const active = i === flight.state.nextRing && !flight.state.delivered;
    mesh.torus.material.color.setHex(done ? COLORS.ringDone : COLORS.ring);
    mesh.torus.material.emissive.setHex(done ? COLORS.ringDone : COLORS.ring);
    mesh.torus.material.emissiveIntensity = active ? 0.75 + 0.25 * Math.sin(time * 3.2) : done ? 0.3 : 0.25;
    mesh.inner.material.opacity = active ? 0.85 : 0.35;
  });
}

function render(time) {
  updateCameras();
  updateRings(time);
  updateHud();
  renderer.render(scene, activeCamera);
}

function setPanel(title, tag, body, button) {
  panel.innerHTML = `<h1>${title}</h1><p class="tag">${tag}</p>${body}<button class="btn" id="startBtn">${button}</button><p class="small">Keyboard + mouse · offline · three.js</p>`;
  el('startBtn').addEventListener('click', () => {
    if (screen === 'over') {
      flight.reset();
      view = 'chase';
      el('viewLabel').textContent = 'CHASE';
    }
    screen = 'play';
    overlay.style.display = 'none';
    hud.style.display = 'block';
    canvas.focus();
    if (canvas.requestPointerLock) canvas.requestPointerLock();
  });
}

function showTitle() {
  screen = 'title';
  overlay.style.display = 'grid';
  hud.style.display = 'none';
  panel.innerHTML = `<h1>RIDGE RUNNER</h1>
    <p class="tag">Island Courier Flight</p>
    <p>Deliver supplies across the Windglass Isles. Thread the six gold rings, watch your fuel, then bring the courier home to the runway.</p>
    <div class="grid">
      <div><span class="k">W / S</span> throttle up / down</div>
      <div><span class="k">Mouse</span> steer pitch / roll</div>
      <div><span class="k">A / D</span> roll</div>
      <div><span class="k">↑ / ↓</span> pitch</div>
      <div><span class="k">Q / E</span> yaw</div>
      <div><span class="k">C</span> chase / cockpit</div>
      <div><span class="k">Space</span> wheel brake</div>
      <div><span class="k">P / Esc</span> pause</div>
    </div>
    <p>Click the game to capture the mouse. Fly the rings in order, then land gently on the home strip.</p>
    <button class="btn" id="startBtn">CLICK TO FLY</button>
    <p class="small">Best in a desktop browser · no network needed</p>`;
  el('startBtn').addEventListener('click', startGame);
}

function startGame() {
  screen = 'play';
  overlay.style.display = 'none';
  hud.style.display = 'block';
  canvas.focus();
  if (canvas.requestPointerLock) canvas.requestPointerLock();
}

function pauseGame() {
  if (screen !== 'play') return;
  screen = 'paused';
  overlay.style.display = 'grid';
  setPanel('FLIGHT PAUSED', 'Take a breath', '<p>The courier is holding position. Resume when you are ready.</p>', 'RESUME FLIGHT');
}

function endGame() {
  const s = flight.state;
  screen = 'over';
  overlay.style.display = 'grid';
  if (s.landed) {
    setPanel('DELIVERY COMPLETE', 'Courier home safe', `<p>All six rings cleared and a clean landing on the home runway.</p><p>Flight time ${s.elapsed.toFixed(1)} s · fuel left ${s.fuel.toFixed(0)}% · airframe ${(100 - s.damage).toFixed(0)}%.</p>`, 'FLY AGAIN');
  } else {
    setPanel('MISSION FAILED', 'Courier down', `<p>${s.message}</p><p>Rings cleared: ${s.nextRing} of ${RINGS.length}. Try again with gentler controls.</p>`, 'TRY AGAIN');
  }
}

showTitle();

canvas.addEventListener('click', () => {
  if (screen === 'play' && !document.pointerLockElement && canvas.requestPointerLock) canvas.requestPointerLock();
});

function loop(now) {
  if (!lastTime) lastTime = now;
  const frame = Math.min((now - lastTime) / 1000, 0.25);
  lastTime = now;

  if (input.consumeToggleView()) {
    view = view === 'chase' ? 'cockpit' : 'chase';
    el('viewLabel').textContent = view === 'chase' ? 'CHASE' : 'COCKPIT';
  }
  if (input.consumeTogglePause()) {
    if (screen === 'play') pauseGame();
    else if (screen === 'paused') startGame();
  }

  if (screen === 'play') {
    accumulator += frame;
    while (accumulator >= STEP) {
      flight.step(STEP, input);
      accumulator -= STEP;
    }
    if (flight.state.landed || flight.state.crashed) endGame();
  } else {
    accumulator = 0;
  }

  render(now / 1000);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// Screenshot staging: real flight state, real renderer, no simulation shortcuts.
if (shot) {
  const s = flight.state;
  if (shot === 'runway') {
    s.position.set(0, WORLD.runwayY + 3.2, 150);
    s.velocity.set(0, 0.6, -48);
    s.heading = 0; s.pitch = 0.05; s.roll = 0;
    s.throttle = 0.78;
    s.grounded = false;
  } else if (shot === 'ring') {
    s.position.set(40, 56, -250);
    s.velocity.set(6, 5, -54);
    s.heading = 0.06; s.pitch = 0.09; s.roll = 0.22;
    s.throttle = 0.82;
    s.nextRing = 1;
    s.rings[0].done = true;
    s.grounded = false;
  } else if (shot === 'cockpit') {
    s.position.set(250, 100, -700);
    s.velocity.set(-24, 3.5, -56);
    s.heading = -0.55; s.pitch = 0.05; s.roll = -0.12;
    s.throttle = 0.74;
    s.nextRing = 2;
    s.rings[0].done = true; s.rings[1].done = true;
    s.grounded = false;
    view = 'cockpit';
    el('viewLabel').textContent = 'COCKPIT';
  } else if (shot === 'approach') {
    s.position.set(28, 62, 240);
    s.velocity.set(-2, -4.5, -44);
    s.heading = -0.06; s.pitch = -0.07; s.roll = 0.07;
    s.throttle = 0.38;
    s.nextRing = RINGS.length;
    s.rings.forEach((r) => { r.done = true; });
    s.delivered = true;
    s.message = 'Home runway in sight · gear down.';
    s.messageTime = 30;
    s.grounded = false;
  }
  screen = 'shot';
  overlay.style.display = 'none';
  hud.style.display = 'block';
  render(1.25);
  requestAnimationFrame(() => {
    render(1.3);
    window.__shotReady = true;
  });
}

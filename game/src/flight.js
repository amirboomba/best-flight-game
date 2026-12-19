const THREE = window.THREE;
import { PLANE, WORLD, RINGS } from './config.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const approach = (v, target, rate, dt) => v + (target - v) * (1 - Math.exp(-rate * dt));

export function createFlight() {
  const state = {
    position: new THREE.Vector3(0, WORLD.runwayY + 1.5, 150),
    velocity: new THREE.Vector3(0, 0, -42),
    heading: 0,      // radians, 0 points toward -Z (north on the map)
    pitch: 0,        // positive noses up
    roll: 0,
    throttle: 0.62,
    fuel: PLANE.fuelMax,
    damage: 0,
    grounded: true,
    gear: true,
    rings: RINGS.map((r) => ({ ...r, done: false })),
    nextRing: 0,
    delivered: false,
    landed: false,
    crashed: false,
    elapsed: 0,
    message: 'Courier loaded. Fly through the gold rings and return home.',
    messageTime: 6,
  };

  const forward = new THREE.Vector3();
  const right = new THREE.Vector3();
  const tmp = new THREE.Vector3();

  function basis() {
    forward.set(Math.sin(state.heading) * Math.cos(state.pitch), Math.sin(state.pitch), -Math.cos(state.heading) * Math.cos(state.pitch)).normalize();
    right.set(Math.cos(state.heading), 0, Math.sin(state.heading)).normalize();
  }

  function say(text, seconds = 4) { state.message = text; state.messageTime = seconds; }

  function terrainHeight(x, z) {
    // Approximate the home island only: landing matters near runway; elsewhere a soft sea/ground floor.
    const rad = Math.sqrt((x / 1100) ** 2 + ((z + 900) / 1100) ** 2);
    if (rad > 1.05) return 0;
    return Math.max(0, (1 - rad * rad) * 120 - 1) + 2;
  }

  function step(dt, input) {
    if (state.crashed || state.landed) return;
    state.elapsed += dt;
    state.messageTime = Math.max(0, state.messageTime - dt);
    basis();

    const pointer = input.readPointer();
    const pointerSteer = pointer.locked ? clamp(-pointer.dx * 0.0016, -0.7, 0.7) : 0;
    const pointerPitch = pointer.locked ? clamp(-pointer.dy * 0.0014, -0.6, 0.6) : 0;

    const rollTarget = clamp(input.rollInput() * 0.85 + pointerSteer, -1.1, 1.1);
    const pitchTarget = clamp(input.pitchInput() * -0.45 + pointerPitch, -0.6, 0.7);
    state.roll = approach(state.roll, rollTarget, 4, dt);
    state.pitch = approach(state.pitch, pitchTarget, 3.4, dt);

    const turn = state.roll * PLANE.turnRate * dt;
    state.heading += turn + input.yawInput() * PLANE.yawRate * dt;

    const dThrottle = input.throttleDelta() * dt * 0.28;
    state.throttle = clamp(state.throttle + dThrottle, 0, 1);

    if (state.fuel > 0) {
      state.fuel = Math.max(0, state.fuel - PLANE.fuelBurn * (0.35 + state.throttle) * dt * 60);
    }

    basis();
    const speed = state.velocity.length();
    const thrustAccel = state.fuel > 0 ? (PLANE.maxThrust * state.throttle) / PLANE.mass : 0;
    state.velocity.addScaledVector(forward, thrustAccel * dt);
    state.velocity.y -= WORLD.gravity * dt;

    // Simple aerodynamic lift and drag: enough to reward throttle discipline.
    const lift = Math.cos(state.roll) * Math.max(0, speed) * speed * 0.0062;
    state.velocity.y += lift * dt;
    const drag = 0.006 + speed * 0.00035;
    state.velocity.addScaledVector(state.velocity, -drag * dt);
    if (input.brake() && state.grounded) state.velocity.multiplyScalar(Math.exp(-2.2 * dt));

    const maxSpeed = PLANE.maxSpeed;
    if (state.velocity.length() > maxSpeed) state.velocity.setLength(maxSpeed);
    if (state.velocity.length() < PLANE.minSpeed && !state.grounded) state.velocity.setLength(PLANE.minSpeed);

    state.position.addScaledVector(state.velocity, dt);
    state.position.y = Math.min(state.position.y, WORLD.maxAltitude);

    const ground = terrainHeight(state.position.x, state.position.z);
    const onRunway = Math.abs(state.position.x) < 20 && state.position.z > -240 && state.position.z < 180;
    const surface = onRunway ? WORLD.runwayY : ground;
    if (state.position.y <= surface + 1.25) {
      state.position.y = surface + 1.25;
      state.grounded = true;
      if (state.velocity.y < -7) {
        state.damage = Math.min(PLANE.damageMax, state.damage + (-state.velocity.y - 7) * 2.4);
        say('Hard impact. Airframe damaged.', 3);
      }
      state.velocity.y = Math.max(state.velocity.y, 0);
      const friction = onRunway ? 0.42 : 1.1;
      state.velocity.x *= Math.exp(-friction * dt);
      state.velocity.z *= Math.exp(-friction * dt);
      if (state.damage >= PLANE.damageMax) { state.crashed = true; say('Courier down. Mission failed.', 10); }
      if (state.delivered && onRunway && state.velocity.length() < 11) {
        state.landed = true;
        say('Delivery complete. Clean landing.', 30);
      }
    } else {
      state.grounded = false;
    }

    // Target rings: pass close to the ring centre while it is ahead of you.
    if (!state.delivered) {
      const ring = state.rings[state.nextRing];
      if (ring && !ring.done) {
        tmp.set(state.position.x - ring.x, state.position.y - ring.y, state.position.z - ring.z);
        const planar = Math.hypot(tmp.x, tmp.z);
        if (planar < ring.radius + 4 && Math.abs(tmp.y) < ring.radius + 4) {
          ring.done = true;
          state.nextRing += 1;
          say(`Ring ${state.nextRing} of ${state.rings.length} cleared.`, 3);
          if (state.nextRing >= state.rings.length) {
            state.delivered = true;
            say('Cargo delivered. Return to the home runway and land.', 8);
          }
        }
      }
    }

    if (state.fuel <= 0 && !state.grounded) say('Fuel empty. Glide home.', 2);
    if (state.position.y < -5 || state.position.y > WORLD.maxAltitude + 50) { state.crashed = true; }
  }

  function reset() {
    state.position.set(0, WORLD.runwayY + 1.5, 150);
    state.velocity.set(0, 0, -42);
    state.heading = 0; state.pitch = 0; state.roll = 0;
    state.throttle = 0.62; state.fuel = PLANE.fuelMax; state.damage = 0;
    state.grounded = true; state.rings.forEach((r) => { r.done = false; });
    state.nextRing = 0; state.delivered = false; state.landed = false; state.crashed = false;
    state.elapsed = 0; state.message = 'Courier loaded. Fly through the gold rings and return home.'; state.messageTime = 6;
  }

  return { state, step, reset, say };
}

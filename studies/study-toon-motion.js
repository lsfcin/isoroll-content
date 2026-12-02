// Study #2 motion: patrol, input walking, spell timing and yaw/pitch smoothing (frozen-mode aware).
import { isWaterAt, isWalkableAt } from './toon-terrain.js';
import { PITCH_OBLIQUE, easeToward, easePitch } from './npr-viewport.js';

export const BEARINGS = ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'];
export const PATROL = [[0.0, 0.85], [1.35, 0.25], [1.10, -1.65], [0.0, -1.85], [-1.10, -1.65], [-1.35, 1.05], [0.0, 1.65]];
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const DEG = Math.PI / 180;
const QUARTER = Math.PI / 4;
const angleDelta = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

// Floating lamp crystal (and the light that rides it): a bob, plus with `orbit` a slow circle around its rest point, lamps half a turn apart.
const LAMP = { bob: 0.08, bobRate: 2.6, orbitRadius: 0.25, orbitPeriod: 8 }; // m, rad/s, m, s
export const lampOffset = (t, phase, orbit, out) => {
  const a = 2 * Math.PI * t / LAMP.orbitPeriod + phase;
  return out.set(orbit ? Math.cos(a) * LAMP.orbitRadius : 0, Math.sin(t * LAMP.bobRate + phase) * LAMP.bob, orbit ? Math.sin(a) * LAMP.orbitRadius : 0);
};

// Mutable simulation state shared by the app, the UI and the query-param parser.
export function createSim(freeze) {
  return {
    freeze, holdFire: false,
    x: PATROL[0][0], z: PATROL[0][1], heading: Math.PI * 0.22, wp: 0, targetX: null, targetZ: null,
    yaw: Math.PI / 4, targetYaw: Math.PI / 4, pitch: PITCH_OBLIQUE,
    simTime: freeze ?? 0, actorTime: freeze ?? 0, gait: 0, weight: 0,
    spellActive: false, spellAge: 0, spellTimer: 2.6,
    shiftDeg: 0
  };
}

// Camera yaw of view i (BEARINGS index) with the constant yaw shift (degrees) of the oblique views added to every bearing.
export const bearingYaw = (i, shiftDeg) => i * (Math.PI / 4) + shiftDeg * DEG;

// Each shift is a two-state toggle: 0 or 22.5 degrees (half a view). Any number nearer 0 is 0; anything else is 22.5.
// Two independent toggles: state.yawshift for the oblique views, state.yawtop for the top view; state.overhead picks the active one.
export const YAW_SHIFT_ON = 22.5;
export const yawShiftFor = deg => (Number.isFinite(deg) && deg < YAW_SHIFT_ON / 2 ? 0 : YAW_SHIFT_ON);

// Moves the whole octagon of views to the active toggle's shift: the target yaw follows the change (and the yaw too when `snap`),
// so walking axes track the camera. Runs every frame, so entering or leaving the top view eases to that view's own shift.
export function syncYawShift(sim, state, snap = false) {
  const next = state.overhead ? state.yawtop : state.yawshift;
  sim.targetYaw += (next - sim.shiftDeg) * DEG;
  if (snap) sim.yaw = sim.targetYaw;
  sim.shiftDeg = next;
}

// Sets one toggle (key = 'yawshift' | 'yawtop') and applies it when it is the active one.
export function setYawShift(sim, state, key, deg, snap = false) {
  state[key] = yawShiftFor(deg);
  syncYawShift(sim, state, snap);
}

export function startSpell(sim, startAge = 0) {
  sim.spellActive = true;
  sim.spellAge = startAge;
}

// Grid walking: a screen-space input (keys, joystick) becomes one of the 8 world grid directions, magnitude kept. The input is first
// quantized to 8 screen sectors; the world angle is the sector minus the camera yaw. When that lands exactly between two grid directions
// (yaw shift 22.5), a cardinal input (one key) takes the nearest world axis and a diagonal input (two keys) the nearest world diagonal.
export function snapGridDir(sx, sy, yaw) {
  const mag = Math.hypot(sx, sy);
  if (!mag) return [0, 0];
  const sector = Math.round(Math.atan2(sy, sx) / QUARTER), u = sector - yaw / QUARTER, f = Math.floor(u);
  const n = Math.abs(u - f - 0.5) < 0.01 ? ((f & 1) === (sector & 1) ? f : f + 1) : Math.round(u);
  return [Math.cos(n * QUARTER) * mag, Math.sin(n * QUARTER) * mag];
}

// Rounds the camera to a whole quarter turn (N/E/S/W) of the octagon, which is what the top view steps by.
export function snapQuarterTurn(sim, snap = false) {
  const shift = sim.shiftDeg * DEG, q = Math.PI / 2;
  sim.targetYaw = Math.round((sim.targetYaw - shift) / q) * q + shift;
  if (snap) sim.yaw = sim.targetYaw;
}

function walk(sim, state, dt, [sx, sy]) {
  let vx = 0, vz = 0;
  if (sx || sy) {
    [vx, vz] = snapGridDir(sx, sy, sim.yaw).map(v => v * 2.0);
  } else {
    if (state.autoPatrol && sim.targetX === null) {
      sim.wp = (sim.wp + 1) % PATROL.length;
      sim.targetX = PATROL[sim.wp][0]; sim.targetZ = PATROL[sim.wp][1];
    }
    if (sim.targetX !== null) {
      const dx = sim.targetX - sim.x, dz = sim.targetZ - sim.z, dist = Math.hypot(dx, dz);
      if (dist < 0.09) { sim.targetX = sim.targetZ = null; }
      else { vx = dx / dist * 1.85; vz = dz / dist * 1.85; }
    }
  }
  const speed = Math.hypot(vx, vz);
  const nx = sim.x + vx * dt, nz = sim.z + vz * dt;
  const ok = (a, b) => isWalkableAt(a, b);
  if (speed > 0.02 && !(sim.spellActive && sim.spellAge < 0.30)) {
    if (ok(nx, nz)) { sim.x = nx; sim.z = nz; }
    else if (ok(nx, sim.z)) sim.x = nx;
    else if (ok(sim.x, nz)) sim.z = nz;
    sim.heading += angleDelta(sim.heading, Math.atan2(vx, vz)) * Math.min(1, 10 * dt);
  }
  const tw = clamp(speed * 1.6, 0, 1);
  sim.weight += (tw - sim.weight) * (1 - Math.exp(-14 * dt));
  sim.gait += (7.2 + speed * 1.1) * dt * sim.weight;
}

// Advances one frame. `readInput` is polled only while the sim runs; `onSpell` fires when patrol casts.
export function stepSim(sim, state, dt, readInput, hitstop, onSpell) {
  const frozen = sim.freeze !== null;
  if (!frozen) sim.simTime += dt;
  if (!hitstop && !frozen) {
    sim.actorTime += dt;
    walk(sim, state, dt, readInput());
  }
  if (state.autoPatrol) {
    sim.spellTimer -= dt;
    if (sim.spellTimer <= 0 && !sim.spellActive && !isWaterAt(sim.x, sim.z)) {
      onSpell(0); sim.spellTimer = 4.2;
    }
  }
  if (sim.spellActive) {
    if (!frozen) sim.spellAge += dt;
    if (sim.spellAge >= 0.85 && (!sim.holdFire || state.autoPatrol)) sim.spellActive = false;
    else if (sim.spellAge >= 0.85) sim.spellAge = 0.18;
  }
  syncYawShift(sim, state);
  sim.yaw = easeToward(sim.yaw, sim.yaw + angleDelta(sim.yaw, sim.targetYaw), dt);
  sim.pitch = easePitch(sim.pitch, state.overhead, dt);
}

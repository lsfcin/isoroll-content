// Standalone engine + UI wiring for Isolated Study #2 Phase 2 (GLB actors, UV textures, S0/S1 stages, 12fps shadow throttling).
import * as THREE from './vendor/index.js';
import { controls } from './controls.js';
import { createToonPipeline } from './study-toon-shaders.js';
import { buildToonScene } from './study-toon-scene.js';
import { createAmbientParticles } from './toon-particles.js';
import { groundHeightAt, isWalkableAt, LIGHT_POSITIONS } from './toon-terrain.js';
import { createToonActors } from './study-toon-actors.js';
import { createToonVfx } from './toon-vfx.js';
import { createTelemetry, parseFreeze } from './npr-telemetry.js';
import { createSizeSync } from './npr-viewport.js';
import { createStageMats } from './study-toon-materials.js';
import { createSim, startSpell, stepSim, clamp } from './study-toon-motion.js';
import { createToonUi } from './study-toon-ui.js';
import { createToonState, applyQueryParams } from './study-toon-params.js';

const canvas = document.querySelector('#stage');
const stageWrap = document.querySelector('#stageWrap');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setClearColor(0x000000, 0);
const FZ = parseFreeze(location.search);
let glbLoaded = 0;
const tele = createTelemetry({
  renderer, el: document.querySelector('#telemetry'), freeze: FZ, gate: () => glbLoaded >= 4,
  extra: () => ({ shadowDraws: pipeline.getShadowDraws() })
});

const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-6, 6, 6, -6, 0.5, 60);
const sunCam = new THREE.OrthographicCamera(-7.8, 7.8, 7.8, -7.8, 1, 30);
sunCam.position.set(-8.8, 12.2, 5.6);
sunCam.lookAt(0, 0.5, 0);
sunCam.updateMatrixWorld();

const pipeline = createToonPipeline(renderer);
pipeline.setLightPositions(LIGHT_POSITIONS);

let shadowDirty = true, actorMoved = false; // shadowDirty = scene events (static map); actorMoved only matters in legacy mode
const markShadowDirty = () => { shadowDirty = true; };

const surfaceMat = pipeline.createSurfaceMaterial({ isWater: false, isActor: false });
const waterMat = pipeline.createSurfaceMaterial({ isWater: true, isActor: false });
const heroMat = pipeline.createSurfaceMaterial({ isWater: false, isActor: true });
const sentinelMat = pipeline.createSurfaceMaterial({ isWater: false, isActor: true });
const hullMat = pipeline.createHullMaterial();

const diorama = buildToonScene(scene, surfaceMat, waterMat, createStageMats(pipeline, markShadowDirty));
const particles = createAmbientParticles(scene);
const actors = createToonActors(scene, heroMat, sentinelMat, hullMat, pipeline, () => { glbLoaded++; markShadowDirty(); });
const vfx = createToonVfx(scene);

const state = createToonState();
const sim = createSim(FZ);
const triggerSpell = (startAge = 0) => { startSpell(sim, startAge); markShadowDirty(); };

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hit = new THREE.Vector3();
const walkPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

const ui = createToonUi({ state, sim, pipeline, diorama, actors, particles, vfx, stageWrap, markShadowDirty, triggerSpell });

const input = controls({
  canvas,
  turn: d => { sim.targetYaw += d * Math.PI / 4; ui.updateLabels(); },
  top: () => { state.overhead = !state.overhead; ui.updateLabels(); return state.overhead; },
  zoom: d => { state.zoom = clamp(state.zoom * d, 0.55, 2.0); ui.updateLabels(); },
  walk: (sx, sy) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(2 * (sx - r.left) / r.width - 1, 1 - 2 * (sy - r.top) / r.height);
    ray.setFromCamera(ndc, camera);
    walkPlane.constant = 0;
    if (!ray.ray.intersectPlane(walkPlane, hit)) return;
    for (let i = 0; i < 3; i++) {
      walkPlane.constant = -groundHeightAt(hit.x, hit.z, state.stageMode, state.preset);
      ray.ray.intersectPlane(walkPlane, hit);
    }
    if (!isWalkableAt(hit.x, hit.z, state.stageMode, state.preset)) return;
    state.autoPatrol = false;
    sim.targetX = hit.x; sim.targetZ = hit.z;
    ui.updateLabels();
  },
  cancel: () => { state.autoPatrol = false; sim.targetX = sim.targetZ = null; ui.updateLabels(); }
});

applyQueryParams(new URLSearchParams(location.search), { state, sim, ui, actors, diorama, particles, stageWrap, triggerSpell });

const syncSize = createSizeSync({ camera, renderer, pipeline, state, onResize: markShadowDirty });

let prevMs = performance.now(), prevTStep = -1;
let actorX = sim.x, actorZ = sim.z, actorHeading = sim.heading;
let prevJuice = { hitFlash: 0, hitstopActive: false, shakeX: 0, shakeY: 0, recoil: 0 };
const camTarget = new THREE.Vector3(0, 0.78, 0);

function tick(nowMs) {
  requestAnimationFrame(tick);
  tele.beginFrame();
  const rawDeltaMs = nowMs - prevMs;
  const dt = clamp(rawDeltaMs / 1000, 0.001, 0.05);
  prevMs = nowMs;
  stepSim(sim, state, dt, input, prevJuice.hitstopActive, triggerSpell);

  const rect = canvas.getBoundingClientRect();
  syncSize(Math.max(1, Math.round(rect.width)), Math.max(1, Math.round(rect.height)));

  const a = Math.sin(sim.yaw), b = Math.cos(sim.yaw), pitch = sim.pitch;
  camTarget.set(prevJuice.shakeX, 0.78 + prevJuice.shakeY, 0);
  camera.position.set(22 * a * Math.cos(pitch), 0.78 + 22 * Math.sin(pitch), 22 * b * Math.cos(pitch));
  camera.up.set(-a * Math.sin(pitch), Math.cos(pitch), -b * Math.sin(pitch));
  camera.lookAt(camTarget);
  camera.updateMatrixWorld();

  const { x, z, heading, weight, simTime } = sim;
  const tStep = state.cadence12 ? Math.floor(sim.actorTime * 12) / 12 : sim.actorTime;
  const gStep = state.cadence12 ? Math.floor(sim.gait * 3.8) / 3.8 : sim.gait;
  const y = groundHeightAt(x, z, state.stageMode, state.preset);
  if (tStep !== prevTStep || Math.abs(x - actorX) > 1e-4 || Math.abs(z - actorZ) > 1e-4 || Math.abs(heading - actorHeading) > 1e-4) {
    actorMoved = true;
    prevTStep = tStep;
    actorX = x; actorZ = z; actorHeading = heading;
  }
  const vfxP = sim.spellActive ? clamp(sim.spellAge / 0.85, 0, 1) : 0;

  prevJuice = vfx.update(sim.spellActive, vfxP, state.vfxMode, x, y, z, heading);
  actors.setHitFlash(prevJuice.hitFlash);
  actors.updateActors(x, y, z, heading, gStep, weight, tStep, vfxP, prevJuice.recoil);
  diorama.update(tStep);
  particles.update(simTime);

  const isHades = state.preset === 'hades';
  pipeline.render(scene, camera, sunCam, {
    ...state,
    localLightsOn: state.localLightsOn && !(state.preset === 'frieren' && state.stageMode === 's1'),
    normalOn: state.normalMapOn,
    time: simTime,
    shadowDirty: state.shmode === 'split' ? shadowDirty : shadowDirty || actorMoved || FZ !== null,
    actorRoots: actors.getRoots(),
    groundAt: (gx, gz) => groundHeightAt(gx, gz, state.stageMode, state.preset),
    inkCrush: isHades ? 0.68 : 0.0,
    silBoost: isHades ? 1.0 : 0.0
  });
  shadowDirty = actorMoved = false;

  tele.endFrame(nowMs, rawDeltaMs, !prevJuice.hitstopActive);
}

requestAnimationFrame(tick);

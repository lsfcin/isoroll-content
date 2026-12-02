// Study #2 app: scene setup, input, simulation, canvas sizing and the render loop.
import * as THREE from './vendor/index.js';
import { controls } from './controls.js';
import { createToonPipeline } from './study-toon-shaders.js';
import { buildToonScene } from './study-toon-scene.js';
import { createAmbientParticles } from './toon-particles.js';
import { groundHeightAt, isWalkableAt, LIGHT_POSITIONS } from './toon-terrain.js';
import { createToonActors } from './study-toon-actors.js';
import { createToonStress } from './study-toon-stress.js';
import { createToonVfx } from './toon-vfx.js';
import { createTelemetry, parseFreeze, parseProf } from './npr-telemetry.js';
import { createSizeSync, createGroundPicker, clampZoom } from './npr-viewport.js';
import { createStageMats } from './study-toon-materials.js';
import { createSim, startSpell, stepSim, snapQuarterTurn, clamp, PATROL } from './study-toon-motion.js';
import { createToonUi } from './study-toon-ui.js';
import { createToonState, applyQueryParams } from './study-toon-params.js';

const canvas = document.querySelector('#stage');
const stageWrap = document.querySelector('#stageWrap');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setClearColor(0x000000, 0);
const FZ = parseFreeze(location.search);
let glbLoaded = 0;
const tele = createTelemetry({
  renderer, el: document.querySelector('#telemetry'), freeze: FZ, prof: parseProf(location.search), gate: () => glbLoaded >= 4,
  extra: () => ({ shadowDraws: pipeline.getShadowDraws(), actor: [sim.x, sim.z], stressActors: stress.getCount() })
});

const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-6, 6, 6, -6, 0.5, 60);
const sunCam = new THREE.OrthographicCamera(-7.8, 7.8, 7.8, -7.8, 1, 30);
sunCam.position.set(-8.8, 12.2, 5.6);
sunCam.lookAt(0, 0.5, 0);
sunCam.updateMatrixWorld();

const pipeline = createToonPipeline(renderer);
pipeline.setLightPositions(LIGHT_POSITIONS);

let shadowDirty = true; // scene events: the static shadow maps are redrawn; actors are redrawn every frame
const markShadowDirty = () => { shadowDirty = true; };

const surfaceMat = pipeline.createSurfaceMaterial();

const stageMats = createStageMats(pipeline, markShadowDirty);
const diorama = buildToonScene(scene, surfaceMat, stageMats);
const particles = createAmbientParticles(scene);
const actors = createToonActors(scene, pipeline, () => { glbLoaded++; markShadowDirty(); });
const stress = createToonStress({
  scene,
  getTemplates: actors.getTemplates,
  isWalkableAt,
  groundHeightAt,
  startPos: PATROL[0],
  maxRadius: camera.right
});
const vfx = createToonVfx(scene);

const state = createToonState();
const sim = createSim(FZ);
const triggerSpell = (startAge = 0) => { startSpell(sim, startAge); markShadowDirty(); };

const pickGround = createGroundPicker(canvas, camera, groundHeightAt);

const ui = createToonUi({ state, sim, pipeline, diorama, actors, particles, vfx, stageWrap, markShadowDirty, triggerSpell });

const compass = document.querySelector('#compass');
const input = controls({
  canvas,
  turn: d => { sim.targetYaw += d * Math.PI / (state.overhead ? 2 : 4); ui.updateLabels(); },
  top: () => { if (!state.overhead) snapQuarterTurn(sim); state.overhead = !state.overhead; ui.updateLabels(); return state.overhead; },
  zoom: d => { state.zoom = clampZoom(state.zoom * d, stageWrap); ui.updateLabels(); },
  walk: (sx, sy) => {
    const hit = pickGround(sx, sy);
    if (!hit || !isWalkableAt(hit.x, hit.z)) return;
    state.autoPatrol = false;
    sim.targetX = hit.x; sim.targetZ = hit.z;
    ui.updateLabels();
  },
  cancel: () => { state.autoPatrol = false; sim.targetX = sim.targetZ = null; ui.updateLabels(); }
});

applyQueryParams(new URLSearchParams(location.search), { state, sim, ui, actors, particles, stageWrap, triggerSpell });

const shared = pipeline.getSharedUniforms();
let cloudDrift = (FZ ?? 0) * state.cloudspeed;

const syncSize = createSizeSync({ camera, renderer, pipeline, state, getPitch: () => sim.pitch, onResize: markShadowDirty });
let canvasRect = canvas.getBoundingClientRect();
const refreshCanvasRect = () => { canvasRect = canvas.getBoundingClientRect(); };
new ResizeObserver(refreshCanvasRect).observe(canvas);
window.addEventListener('resize', refreshCanvasRect);

let prevMs = performance.now();
let prevJuice = { hitFlash: 0, hitstopActive: false, shakeX: 0, shakeY: 0, recoil: 0 };
const camTarget = new THREE.Vector3(0, 0.78, 0);
const lightPos = LIGHT_POSITIONS.map(p => p.clone()), nextPos = new THREE.Vector3();

// The brazier lights follow their crystals (bob and, with ptorbit=1, the orbit); with ptorbit=0 they stay on their rest points.
// Returns true when a light moved, which is when the static brazier shadow maps need a redraw.
function followLamps(offsets, orbit) {
  let moved = false;
  LIGHT_POSITIONS.forEach((rest, i) => {
    nextPos.copy(rest);
    if (orbit && offsets[i]) nextPos.add(offsets[i]);
    if (!nextPos.equals(lightPos[i])) { lightPos[i].copy(nextPos); moved = true; }
  });
  if (moved) pipeline.setLightPositions(lightPos);
  return moved;
}

function tick(nowMs) {
  requestAnimationFrame(tick);
  tele.beginFrame();
  const rawDeltaMs = nowMs - prevMs;
  const dt = clamp(rawDeltaMs / 1000, 0.001, 0.05);
  prevMs = nowMs;
  stepSim(sim, state, dt, input, prevJuice.hitstopActive, triggerSpell);

  syncSize(Math.max(1, Math.round(canvasRect.width)), Math.max(1, Math.round(canvasRect.height)));

  compass.style.setProperty('--yaw', (sim.yaw * 180 / Math.PI).toFixed(1)); // N sits at the world -z direction
  const a = Math.sin(sim.yaw), b = Math.cos(sim.yaw), pitch = sim.pitch;
  camTarget.set(prevJuice.shakeX, 0.78 + prevJuice.shakeY, 0);
  camera.position.set(22 * a * Math.cos(pitch), 0.78 + 22 * Math.sin(pitch), 22 * b * Math.cos(pitch));
  camera.up.set(-a * Math.sin(pitch), Math.cos(pitch), -b * Math.sin(pitch));
  camera.lookAt(camTarget);
  camera.updateMatrixWorld();

  const { x, z, heading, weight, simTime } = sim;
  const tStep = state.cadence12 ? Math.floor(sim.actorTime * 12) / 12 : sim.actorTime;
  const gStep = state.cadence12 ? Math.floor(sim.gait * 3.8) / 3.8 : sim.gait;
  const y = groundHeightAt(x, z);
  const vfxP = sim.spellActive ? clamp(sim.spellAge / 0.85, 0, 1) : 0;

  prevJuice = vfx.update(sim.spellActive, vfxP, state.vfxMode, x, y, z, heading);
  actors.setHitFlash(prevJuice.hitFlash);
  actors.updateActors(x, y, z, heading, gStep, weight, tStep, vfxP, prevJuice.recoil);
  stress.update(state.stress, state.preset, tStep);
  const orbit = state.ptorbit === '1';
  const lightsMoved = followLamps(diorama.update(tStep, orbit), orbit);
  particles.update(simTime);
  if (FZ === null) cloudDrift += state.cloudspeed * dt;
  shared.uCloudDrift.value = cloudDrift;

  const isHades = state.preset === 'hades';
  pipeline.render(scene, camera, sunCam, {
    ...state,
    localLightsOn: state.localLightsOn && state.preset !== 'frieren',
    normalOn: state.normalMapOn,
    timePass: tele.timePass,
    shadowDirty,
    lightsMoved,
    actorRoots: [...actors.getRoots(), ...stress.getRoots()],
    groundAt: groundHeightAt,
    inkCrush: isHades ? 0.68 : 0.0,
    silBoost: isHades ? 1.0 : 0.0
  });
  shadowDirty = false;

  tele.endFrame(nowMs, rawDeltaMs, !prevJuice.hitstopActive);
}

requestAnimationFrame(tick);

// Standalone engine + UI wiring for Isolated Study #1 (Illustrative: Sable / Moebius / Feather-3D).
import * as THREE from './vendor/three.module.min.js';
import { controls } from './controls.js';
import { createIllustrativePipeline, PALETTES } from './study-illus-shaders.js';
import { buildIllustrativeScene, groundHeightAt, isWaterAt, isWalkableAt } from './study-illus-scene.js';
import { createIllustrativeActors, createGraphicVfx } from './study-illus-actors.js';

const BEARINGS = ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'];
const PATROL = [[0.0, 0.6], [1.9, 0.1], [1.3, -1.9], [0.0, -2.1], [-1.2, -1.8], [-1.9, 1.1], [0.0, 1.8]];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const angleDelta = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

const canvas = document.querySelector('#stage');
const stageWrap = document.querySelector('#stageWrap');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setClearColor(0x000000, 0);

const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-6, 6, 6, -6, 0.5, 60);
const sunCam = new THREE.OrthographicCamera(-7.5, 7.5, 7.5, -7.5, 1, 30);
sunCam.position.set(-8.5, 12.8, 5.8);
sunCam.lookAt(0, 0.5, 0);
sunCam.updateMatrixWorld();

const pipeline = createIllustrativePipeline(renderer);
const surfaceMat = pipeline.createSurfaceMaterial(false);
const waterMat = pipeline.createSurfaceMaterial(true);
const diorama = buildIllustrativeScene(scene, surfaceMat, waterMat);
const actors = createIllustrativeActors(scene, surfaceMat);
const vfx = createGraphicVfx(scene);

const state = {
  palette: 'sable',
  bands: 2,
  lineScale: 1.0,
  pureBlack: true,
  hatch: true,
  cadence12: true,
  showGuardian: true,
  autoPatrol: true,
  overhead: false,
  zoom: 1.0
};

let x = PATROL[0][0], z = PATROL[0][1], heading = Math.PI * 0.25, wp = 0;
let targetX = null, targetZ = null;
let yaw = Math.PI / 4, targetYaw = yaw, pitch = Math.atan(0.5);
let simTime = 0, gait = 0, weight = 0, spellActive = false, spellAge = 0, spellTimer = 2.6;

function triggerSpell() {
  spellActive = true;
  spellAge = 0;
}

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hit = new THREE.Vector3();
const walkPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

const input = controls({
  canvas,
  turn: d => { targetYaw += d * Math.PI / 4; updateLabels(); },
  top: () => { state.overhead = !state.overhead; updateLabels(); return state.overhead; },
  zoom: d => { state.zoom = clamp(state.zoom * d, 0.55, 2.0); updateLabels(); },
  walk: (sx, sy) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(2 * (sx - r.left) / r.width - 1, 1 - 2 * (sy - r.top) / r.height);
    ray.setFromCamera(ndc, camera);
    walkPlane.constant = 0;
    if (!ray.ray.intersectPlane(walkPlane, hit)) return;
    for (let i = 0; i < 3; i++) { walkPlane.constant = -groundHeightAt(hit.x, hit.z); ray.ray.intersectPlane(walkPlane, hit); }
    if (!isWalkableAt(hit.x, hit.z)) return;
    state.autoPatrol = false;
    targetX = hit.x; targetZ = hit.z;
    updateLabels();
  },
  cancel: () => { state.autoPatrol = false; targetX = targetZ = null; updateLabels(); }
});

// UI controls
const $ = s => document.querySelector(s);
const dock = $('#dock');
const palBtns = [...document.querySelectorAll('[data-palette]')];
const bandBtns = [...document.querySelectorAll('[data-bands]')];
const lineBtns = [...document.querySelectorAll('[data-line]')];

function applyPalette(key) {
  state.palette = key;
  pipeline.applyPalette(key);
  diorama.setPalette(key);
  vfx.setPalette(key);
  palBtns.forEach(b => b.classList.toggle('active-toggle', b.dataset.palette === key));
}

function setLineScale(v) {
  state.lineScale = clamp(Number(v), 0.8, 3.0);
  $('#lineSlider').value = state.lineScale.toFixed(1);
  $('#lineLbl').textContent = state.lineScale.toFixed(1) + ' px';
  lineBtns.forEach(b => b.classList.toggle('active-toggle', Math.abs(Number(b.dataset.line) - state.lineScale) < 0.06));
}

function updateLabels() {
  const idx = ((Math.round(targetYaw / (Math.PI / 4)) % 8) + 8) % 8;
  $('#bearingPill').textContent = state.overhead ? 'TOP' : BEARINGS[idx];
  $('#zoomPill').textContent = state.zoom.toFixed(2) + '×';
  $('#autoBtn').textContent = state.autoPatrol ? 'Pausar rota' : 'Retomar rota';
  $('#guardianBtn').classList.toggle('active-toggle', state.showGuardian);
  $('#cadenceBtn').textContent = state.cadence12 ? 'Atores: 12 fps' : 'Atores: 60 fps';
  $('#cadenceBtn').classList.toggle('active-toggle', state.cadence12);
  $('#hatchBtn').textContent = state.hatch ? 'Hachura: ON' : 'Hachura: OFF';
  $('#hatchBtn').classList.toggle('active-toggle', state.hatch);
  $('#inkToneBtn').textContent = state.pureBlack ? 'Tinta: Preta' : 'Tinta: Paleta';
  $('#inkToneBtn').classList.toggle('active-toggle', state.pureBlack);
  bandBtns.forEach(b => b.classList.toggle('active-toggle', Number(b.dataset.bands) === state.bands));
  lineBtns.forEach(b => b.classList.toggle('active-toggle', Math.abs(Number(b.dataset.line) - state.lineScale) < 0.06));
}

palBtns.forEach(b => { b.onclick = () => applyPalette(b.dataset.palette); });
bandBtns.forEach(b => { b.onclick = () => { state.bands = Number(b.dataset.bands); updateLabels(); }; });
lineBtns.forEach(b => { b.onclick = () => setLineScale(b.dataset.line); });
$('#lineSlider').oninput = e => setLineScale(e.target.value);
$('#inkToneBtn').onclick = () => { state.pureBlack = !state.pureBlack; updateLabels(); };
$('#hatchBtn').onclick = () => { state.hatch = !state.hatch; updateLabels(); };
$('#cadenceBtn').onclick = () => { state.cadence12 = !state.cadence12; updateLabels(); };
$('#guardianBtn').onclick = () => { state.showGuardian = !state.showGuardian; actors.setGuardianVisible(state.showGuardian); updateLabels(); };
$('#autoBtn').onclick = () => { state.autoPatrol = !state.autoPatrol; if (state.autoPatrol) targetX = targetZ = null; updateLabels(); };
$('#spellBtn').onclick = triggerSpell;
$('#dockToggle').onclick = () => dock.classList.toggle('open');
$('#dockClose').onclick = () => dock.classList.remove('open');
$('#phoneBtn').onclick = () => {
  const mobile = stageWrap.classList.toggle('phone-frame');
  $('#phoneBtn').classList.toggle('active-toggle', mobile);
  $('#phoneBtn').textContent = mobile ? 'Tela PC' : 'Celular 390px';
};
$('#exportBtn').onclick = async () => {
  const msg = `Study #1 Ilustrativo | palette=${state.palette} bands=${state.bands} line=${state.lineScale.toFixed(1)}px ink=${state.pureBlack ? 'black' : 'palette'} hatch=${state.hatch} cadence=${state.cadence12 ? '12fps' : '60fps'} | ${$('#telemetry').textContent}`;
  try { await navigator.clipboard.writeText(msg); $('#exportBtn').textContent = 'Copiado!'; setTimeout(() => { $('#exportBtn').textContent = 'Copiar veredito'; }, 1400); }
  catch { prompt('Copiar telemetria:', msg); }
};
window.addEventListener('keydown', e => {
  if (!e.repeat && e.code === 'KeyF') triggerSpell();
});

let lastW = 0, lastH = 0, lastZoom = 0, lastOver = null;
function syncSize(w, h) {
  if (w === lastW && h === lastH && state.zoom === lastZoom && state.overhead === lastOver) return;
  lastW = w; lastH = h; lastZoom = state.zoom; lastOver = state.overhead;
  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  const minW = state.overhead ? 11.4 : 9.4;
  const baseH = state.overhead ? 11.2 : 7.6;
  const orthoH = Math.max(baseH, minW * h / Math.max(1, w)) / state.zoom;
  const orthoW = orthoH * w / Math.max(1, h);
  camera.left = -orthoW / 2; camera.right = orthoW / 2;
  camera.top = orthoH / 2; camera.bottom = -orthoH / 2;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h, false);
  pipeline.resize(w, h, dpr);
}

applyPalette('sable');
updateLabels();
if (window.innerWidth >= 900) dock.classList.add('open');

const frameTimes = [];
let prevMs = performance.now(), lastReport = prevMs, warmup = 6;
const camTarget = new THREE.Vector3(0, 0.75, 0);

function tick(nowMs) {
  requestAnimationFrame(tick);
  const rawDeltaMs = nowMs - prevMs;
  const dt = clamp(rawDeltaMs / 1000, 0.001, 0.05);
  prevMs = nowMs;
  simTime += dt;

  const [sx, sy] = input();
  let vx = 0, vz = 0;
  if (sx || sy) {
    const cy = Math.cos(yaw), siny = Math.sin(yaw);
    vx = (sx * cy + sy * siny) * 2.0;
    vz = (-sx * siny + sy * cy) * 2.0;
  } else {
    if (state.autoPatrol && targetX === null) {
      wp = (wp + 1) % PATROL.length;
      targetX = PATROL[wp][0]; targetZ = PATROL[wp][1];
    }
    if (targetX !== null) {
      const dx = targetX - x, dz = targetZ - z, dist = Math.hypot(dx, dz);
      if (dist < 0.09) { targetX = targetZ = null; }
      else { vx = dx / dist * 1.85; vz = dz / dist * 1.85; }
    }
  }

  const speed = Math.hypot(vx, vz);
  const nx = x + vx * dt, nz = z + vz * dt;
  if (speed > 0.02 && !(spellActive && spellAge < 0.30)) {
    if (isWalkableAt(nx, nz)) { x = nx; z = nz; }
    else if (isWalkableAt(nx, z)) x = nx;
    else if (isWalkableAt(x, nz)) z = nz;
    heading += angleDelta(heading, Math.atan2(vx, vz)) * Math.min(1, 10 * dt);
  }
  const tw = clamp(speed * 1.6, 0, 1);
  weight += (tw - weight) * (1 - Math.exp(-14 * dt));
  gait += (7.2 + speed * 1.1) * dt * weight;

  if (state.autoPatrol) {
    spellTimer -= dt;
    if (spellTimer <= 0 && !spellActive && !isWaterAt(x, z)) { triggerSpell(); spellTimer = 4.2; }
  }
  if (spellActive) {
    spellAge += dt;
    if (spellAge >= 0.85) spellActive = false;
  }

  yaw += angleDelta(yaw, targetYaw) * (1 - Math.exp(-14 * dt));
  pitch += ((state.overhead ? 1.48 : Math.atan(0.5)) - pitch) * (1 - Math.exp(-12 * dt));
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(1, Math.round(rect.width)), h = Math.max(1, Math.round(rect.height));
  syncSize(w, h);

  const a = Math.sin(yaw), b = Math.cos(yaw);
  camera.position.set(22 * a * Math.cos(pitch), 0.75 + 22 * Math.sin(pitch), 22 * b * Math.cos(pitch));
  camera.up.set(-a * Math.sin(pitch), Math.cos(pitch), -b * Math.sin(pitch));
  camera.lookAt(camTarget);
  camera.updateMatrixWorld();

  const tStep = state.cadence12 ? Math.floor(simTime * 12) / 12 : simTime;
  const gStep = state.cadence12 ? Math.floor(gait * 3.8) / 3.8 : gait;
  const y = groundHeightAt(x, z);
  const vfxP = spellActive ? clamp(spellAge / 0.85, 0, 1) : 0;
  actors.updateActors(x, y, z, heading, gStep, weight, tStep, vfxP);
  diorama.update(tStep);
  vfx.update(spellActive, vfxP, x, y, z, heading);

  const sceneDraws = pipeline.render(scene, camera, sunCam, {
    bands: state.bands,
    hatch: state.hatch,
    lineScale: state.lineScale,
    pureBlack: state.pureBlack,
    time: simTime
  });

  if (warmup > 0) {
    warmup--;
  } else {
    frameTimes.push(rawDeltaMs);
    if (frameTimes.length > 90) frameTimes.shift();
  }
  if (nowMs - lastReport > 250 && frameTimes.length > 0) {
    lastReport = nowMs;
    const sorted = [...frameTimes].sort((p, q) => p - q);
    const p95 = sorted[Math.floor(sorted.length * 0.95)] || 0;
    const avg = frameTimes.reduce((s, v) => s + v, 0) / Math.max(1, frameTimes.length);
    $('#telemetry').textContent = `${Math.round(1000 / Math.max(1, avg))} fps · p95 ${p95.toFixed(1)}ms · ${sceneDraws} draws`;
  }
}

requestAnimationFrame(tick);

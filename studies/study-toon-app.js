// Standalone engine + UI wiring for Isolated Study #2 Phase 2 (GLB actors, UV textures, S0/S1 stages, 12fps shadow throttling).
import * as THREE from './vendor/three.module.min.js';
import { controls } from './controls.js';
import { createToonPipeline, PALETTES } from './study-toon-shaders.js';
import { buildToonScene, createAmbientParticles, groundHeightAt, isWaterAt, isWalkableAt, LIGHT_POSITIONS } from './study-toon-scene.js';
import { createToonActors, createToonVfx } from './study-toon-actors.js';

const BEARINGS = ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'];
const PATROL = [[0.0, 0.85], [1.35, 0.25], [1.10, -1.65], [0.0, -1.85], [-1.10, -1.65], [-1.35, 1.05], [0.0, 1.65]];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const angleDelta = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

const canvas = document.querySelector('#stage');
const stageWrap = document.querySelector('#stageWrap');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setClearColor(0x000000, 0);

const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-6, 6, 6, -6, 0.5, 60);
const sunCam = new THREE.OrthographicCamera(-7.8, 7.8, 7.8, -7.8, 1, 30);
sunCam.position.set(-8.8, 12.2, 5.6);
sunCam.lookAt(0, 0.5, 0);
sunCam.updateMatrixWorld();

const pipeline = createToonPipeline(renderer);
pipeline.setLightPositions(LIGHT_POSITIONS);

const texLoader = new THREE.TextureLoader();
let shadowDirty = true;
const markShadowDirty = () => { shadowDirty = true; };

function loadRepeatTex(url) {
  const t = texLoader.load(url, markShadowDirty);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

const stageMats = {
  orbitalsFloor: pipeline.createSurfaceMaterial({
    isWater: false, isActor: false,
    map: loadRepeatTex('study-toon-assets/textures/orbitals-deck.png'),
    normalMap: loadRepeatTex('study-toon-assets/textures/orbitals-deck-nm.png'),
    normalScale: 1.15,
    parallax: 0.008
  }),
  hadesFloor: pipeline.createSurfaceMaterial({
    isWater: false, isActor: false,
    map: loadRepeatTex('study-toon-assets/textures/hades-floor.png'),
    normalMap: loadRepeatTex('study-toon-assets/textures/hades-floor-nm.png'),
    normalScale: 1.20,
    parallax: 0.018,
    antiRepeat: true
  }),
  hadesStone: pipeline.createSurfaceMaterial({
    isWater: false, isActor: false,
    map: loadRepeatTex('study-toon-assets/textures/hades-stone-ink.png'),
    normalMap: loadRepeatTex('study-toon-assets/textures/hades-stone-ink-nm.png'),
    normalScale: 0.95
  }),
  frierenFloor: pipeline.createSurfaceMaterial({
    isWater: false, isActor: false,
    map: loadRepeatTex('study-toon-assets/textures/frieren-grass-iso.png'),
    normalMap: loadRepeatTex('study-toon-assets/textures/frieren-grass-iso-nm.png'),
    normalScale: 1.15,
    parallax: 0.020,
    dappledOn: true
  }),
  flagMat: pipeline.createSurfaceMaterial({ isWater: false, isActor: false, doubleSide: true })
};

const surfaceMat = pipeline.createSurfaceMaterial({ isWater: false, isActor: false });
const waterMat = pipeline.createSurfaceMaterial({ isWater: true, isActor: false });
const heroMat = pipeline.createSurfaceMaterial({ isWater: false, isActor: true });
const sentinelMat = pipeline.createSurfaceMaterial({ isWater: false, isActor: true });
const hullMat = pipeline.createHullMaterial();

const diorama = buildToonScene(scene, surfaceMat, waterMat, stageMats);
const particles = createAmbientParticles(scene);
const actors = createToonActors(scene, heroMat, sentinelMat, hullMat, pipeline, markShadowDirty);
const vfx = createToonVfx(scene);

const state = {
  preset: 'orbitals',
  actorMode: 'glb',
  stageMode: 's1',
  normalMapOn: true,
  outlineMode: 'dark',
  lineScale: PALETTES.orbitals.defaultLineScale,
  worldOutline: PALETTES.orbitals.defaultWorldOutline,
  tintStrength: PALETTES.orbitals.defaultTintStrength,
  bands: PALETTES.orbitals.defaultBands,
  aaOn: true,
  hierarchyOn: true,
  proxyOn: true,
  proxyStrength: 1.0,
  termOn: false,
  rimOn: true,
  specOn: true,
  localLightsOn: true,
  particlesOn: false,
  vfxMode: 'hades',
  cadence12: true,
  showGuardian: true,
  autoPatrol: true,
  overhead: false,
  zoom: 1.0
};

let x = PATROL[0][0], z = PATROL[0][1], heading = Math.PI * 0.22, wp = 0;
let actorX = x, actorY = 0, actorZ = z, actorHeading = heading;
let targetX = null, targetZ = null;
let yaw = Math.PI / 4, targetYaw = yaw, pitch = Math.atan(0.5);
let simTime = 0, actorTime = 0, gait = 0, weight = 0, spellActive = false, spellAge = 0, spellTimer = 2.6;

function triggerSpell(startAge = 0) {
  spellActive = true;
  spellAge = startAge;
  markShadowDirty();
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
    for (let i = 0; i < 3; i++) {
      walkPlane.constant = -groundHeightAt(hit.x, hit.z, state.stageMode, state.preset);
      ray.ray.intersectPlane(walkPlane, hit);
    }
    if (!isWalkableAt(hit.x, hit.z, state.stageMode, state.preset)) return;
    state.autoPatrol = false;
    targetX = hit.x; targetZ = hit.z;
    updateLabels();
  },
  cancel: () => { state.autoPatrol = false; targetX = targetZ = null; updateLabels(); }
});

const $ = s => document.querySelector(s);
const dock = $('#dock');
const presetBtns = [...document.querySelectorAll('[data-preset]')];
const actorBtns = [...document.querySelectorAll('[data-actor]')];
const stageBtns = [...document.querySelectorAll('[data-stage]')];
const outlineBtns = [...document.querySelectorAll('[data-outline]')];
const bandBtns = [...document.querySelectorAll('[data-bands]')];
const vfxBtns = [...document.querySelectorAll('[data-vfx]')];
const refDialog = $('#refDialog');
const refOverlay = $('#refOverlay');

function applyPreset(key, preserveTweaks = false) {
  const p = PALETTES[key] || PALETTES.orbitals;
  state.preset = p.id;
  if (!preserveTweaks) {
    state.bands = p.defaultBands;
    state.worldOutline = p.defaultWorldOutline;
    state.lineScale = p.defaultLineScale;
    state.tintStrength = p.defaultTintStrength;
    state.outlineMode = p.id === 'frieren' ? 'tinted' : 'dark';
  }
  pipeline.applyPalette(p.id);
  diorama.setPalette(p.id);
  actors.setHeroPreset(p.id);
  particles.setPalette(p.id);
  vfx.setPalette(p.id);
  $('#refThumb').src = p.refImg;
  $('#refDialogImg').src = p.refImg;
  $('#refOvImg').src = p.refImg;
  $('#refLabel').textContent = `${p.refImg.split('/').pop()} (clique p/ ampliar)`;
  $('#refDialogTitle').textContent = `Referência Alvo · ${p.name}`;
  $('#refOvTitle').textContent = p.name;
  if (!isWalkableAt(x, z, state.stageMode, state.preset)) {
    x = PATROL[0][0]; z = PATROL[0][1];
    targetX = targetZ = null;
  }
  markShadowDirty();
  updateLabels();
}

function updateLabels() {
  const idx = ((Math.round(targetYaw / (Math.PI / 4)) % 8) + 8) % 8;
  $('#bearingPill').textContent = state.overhead ? 'TOP' : BEARINGS[idx];
  $('#zoomPill').textContent = state.zoom.toFixed(2) + '×';
  $('#autoBtn').textContent = state.autoPatrol ? 'Pausar rota' : 'Retomar rota';
  $('#guardianBtn').classList.toggle('active-toggle', state.showGuardian);
  $('#refCompareBtn').classList.toggle('active-toggle', refOverlay.classList.contains('open'));

  $('#actorBadgeTitle').textContent = state.actorMode === 'glb'
    ? `${PALETTES[state.preset].name.split('·')[0].trim()} (GLB) + Sentinela`
    : 'Astra + Sentinela (Primitivas v2)';
  $('#actorBadgeSub').textContent = `${state.stageMode.toUpperCase()} · ${state.normalMapOn ? 'Normal+Alpha ON' : 'Normal OFF'}`;

  presetBtns.forEach(b => b.classList.toggle('active-toggle', b.dataset.preset === state.preset));
  actorBtns.forEach(b => b.classList.toggle('active-toggle', b.dataset.actor === state.actorMode));
  stageBtns.forEach(b => b.classList.toggle('active-toggle', b.dataset.stage === state.stageMode));
  outlineBtns.forEach(b => b.classList.toggle('active-toggle', b.dataset.outline === state.outlineMode));
  bandBtns.forEach(b => b.classList.toggle('active-toggle', Number(b.dataset.bands) === state.bands));
  vfxBtns.forEach(b => b.classList.toggle('active-toggle', b.dataset.vfx === state.vfxMode));

  $('#lineSlider').value = state.lineScale.toFixed(2);
  $('#lineLbl').textContent = state.lineScale.toFixed(2) + ' px';
  $('#worldOutlineSlider').value = String(Math.round(state.worldOutline * 100));
  $('#worldOutlineLbl').textContent = Math.round(state.worldOutline * 100) + '%';
  $('#tintSlider').value = String(Math.round(state.tintStrength * 100));
  $('#tintLbl').textContent = Math.round(state.tintStrength * 100) + '%';
  $('#proxySlider').value = String(Math.round(state.proxyStrength * 100));
  $('#proxyLbl').textContent = Math.round(state.proxyStrength * 100) + '%';

  const setToggle = (id, on, label) => {
    const el = $(id);
    el.textContent = `${label}: ${on ? 'ON' : 'OFF'}`;
    el.classList.toggle('active-toggle', on);
  };
  setToggle('#normalMapBtn', state.normalMapOn, 'Normal + Relevo (Alpha)');
  setToggle('#aaBtn', state.aaOn, 'AA (MSAA+FXAA)');
  setToggle('#hierBtn', state.hierarchyOn, 'Hierarquia');
  setToggle('#lightsBtn', state.localLightsOn, 'Luzes Ocluídas');
  setToggle('#proxyBtn', state.proxyOn, 'Proxy Normal');
  setToggle('#rimBtn', state.rimOn, 'Rim Orto');
  setToggle('#specBtn', state.specOn, 'Specular Hard');
  setToggle('#termBtn', state.termOn, 'Terminador');
  setToggle('#particlesBtn', state.particlesOn, 'Partículas');
  $('#cadenceBtn').textContent = state.cadence12 ? 'Atores: 12 fps' : 'Atores: 60 fps';
  $('#cadenceBtn').classList.toggle('active-toggle', state.cadence12);
}

presetBtns.forEach(b => { b.onclick = () => applyPreset(b.dataset.preset); });
actorBtns.forEach(b => {
  b.onclick = () => {
    state.actorMode = b.dataset.actor === 'v2' ? 'v2' : 'glb';
    actors.setActorMode(state.actorMode);
    markShadowDirty();
    updateLabels();
  };
});
stageBtns.forEach(b => {
  b.onclick = () => {
    state.stageMode = b.dataset.stage === 's0' ? 's0' : 's1';
    diorama.setStageMode(state.stageMode);
    if (!isWalkableAt(x, z, state.stageMode, state.preset)) {
      x = PATROL[0][0]; z = PATROL[0][1]; targetX = targetZ = null;
    }
    markShadowDirty();
    updateLabels();
  };
});
outlineBtns.forEach(b => { b.onclick = () => { state.outlineMode = b.dataset.outline; updateLabels(); }; });
bandBtns.forEach(b => { b.onclick = () => { state.bands = Number(b.dataset.bands); updateLabels(); }; });
vfxBtns.forEach(b => { b.onclick = () => { state.vfxMode = b.dataset.vfx; updateLabels(); }; });

$('#lineSlider').oninput = e => { state.lineScale = clamp(Number(e.target.value), 0.60, 1.50); updateLabels(); };
$('#worldOutlineSlider').oninput = e => { state.worldOutline = clamp(Number(e.target.value) / 100, 0, 1); updateLabels(); };
$('#tintSlider').oninput = e => { state.tintStrength = clamp(Number(e.target.value) / 100, 0, 1); updateLabels(); };
$('#proxySlider').oninput = e => { state.proxyStrength = clamp(Number(e.target.value) / 100, 0, 1); updateLabels(); };

$('#normalMapBtn').onclick = () => { state.normalMapOn = !state.normalMapOn; updateLabels(); };
$('#aaBtn').onclick = () => { state.aaOn = !state.aaOn; updateLabels(); };
$('#hierBtn').onclick = () => { state.hierarchyOn = !state.hierarchyOn; updateLabels(); };
$('#lightsBtn').onclick = () => { state.localLightsOn = !state.localLightsOn; markShadowDirty(); updateLabels(); };
$('#proxyBtn').onclick = () => { state.proxyOn = !state.proxyOn; updateLabels(); };
$('#rimBtn').onclick = () => { state.rimOn = !state.rimOn; updateLabels(); };
$('#specBtn').onclick = () => { state.specOn = !state.specOn; updateLabels(); };
$('#termBtn').onclick = () => { state.termOn = !state.termOn; updateLabels(); };
$('#particlesBtn').onclick = () => { state.particlesOn = !state.particlesOn; particles.setVisible(state.particlesOn); updateLabels(); };
$('#cadenceBtn').onclick = () => { state.cadence12 = !state.cadence12; updateLabels(); };
$('#guardianBtn').onclick = () => { state.showGuardian = !state.showGuardian; actors.setGuardianVisible(state.showGuardian); markShadowDirty(); updateLabels(); };
$('#autoBtn').onclick = () => { state.autoPatrol = !state.autoPatrol; if (state.autoPatrol) targetX = targetZ = null; updateLabels(); };
$('#spellBtn').onclick = () => triggerSpell(0);
$('#dockToggle').onclick = () => dock.classList.toggle('open');
$('#dockClose').onclick = () => dock.classList.remove('open');
$('#refCompareBtn').onclick = () => { refOverlay.classList.toggle('open'); updateLabels(); };
$('#refOvClose').onclick = () => { refOverlay.classList.remove('open'); updateLabels(); };
$('#refPreview').onclick = () => refDialog.showModal();
$('#refDialogClose').onclick = () => refDialog.close();
refDialog.onclick = e => { if (e.target === refDialog) refDialog.close(); };

$('#phoneBtn').onclick = () => {
  const mobile = stageWrap.classList.toggle('phone-frame');
  $('#phoneBtn').classList.toggle('active-toggle', mobile);
  $('#phoneBtn').textContent = mobile ? 'Tela PC' : 'Celular 390px';
};
$('#exportBtn').onclick = async () => {
  const msg = `Study #2 Phase 2 Toon | preset=${state.preset} actor=${state.actorMode} stage=${state.stageMode} normalMap=${state.normalMapOn} bands=${state.bands} outline=${state.outlineMode} line=${state.lineScale.toFixed(2)}px world=${Math.round(state.worldOutline * 100)}% tint=${Math.round(state.tintStrength * 100)}% aa=${state.aaOn} hier=${state.hierarchyOn} lights=${state.localLightsOn} vfx=${state.vfxMode} | ${$('#telemetry').textContent}`;
  try { await navigator.clipboard.writeText(msg); $('#exportBtn').textContent = 'Copiado!'; setTimeout(() => { $('#exportBtn').textContent = 'Copiar veredito'; }, 1400); }
  catch { prompt('Copiar telemetria:', msg); }
};
window.addEventListener('keydown', e => {
  if (!e.repeat && e.code === 'KeyF') triggerSpell(0);
});

const qs = new URLSearchParams(location.search);
if (qs.get('preset')) applyPreset(qs.get('preset')); else applyPreset('orbitals');
if (qs.get('actor')) { state.actorMode = qs.get('actor') === 'v2' ? 'v2' : 'glb'; actors.setActorMode(state.actorMode); }
if (qs.get('stage')) { state.stageMode = qs.get('stage') === 's0' ? 's0' : 's1'; diorama.setStageMode(state.stageMode); }
if (qs.get('normalMap') !== null) state.normalMapOn = qs.get('normalMap') !== '0';
if (qs.get('ref') === '1') refOverlay.classList.add('open');
if (qs.get('outline')) state.outlineMode = qs.get('outline');
if (qs.get('line')) state.lineScale = clamp(Number(qs.get('line')), 0.60, 1.50);
if (qs.get('bands')) state.bands = Number(qs.get('bands')) === 3 ? 3 : 2;
if (qs.get('worldOutline') !== null) state.worldOutline = clamp(Number(qs.get('worldOutline')), 0, 1);
if (qs.get('tint') !== null) state.tintStrength = clamp(Number(qs.get('tint')), 0, 1);
if (qs.get('aa') !== null) state.aaOn = qs.get('aa') !== '0';
if (qs.get('hier') !== null) state.hierarchyOn = qs.get('hier') !== '0';
if (qs.get('proxy') !== null) state.proxyOn = qs.get('proxy') !== '0';
if (qs.get('proxyStrength') !== null) state.proxyStrength = clamp(Number(qs.get('proxyStrength')), 0, 1);
if (qs.get('term') !== null) state.termOn = qs.get('term') === '1';
if (qs.get('rim') !== null) state.rimOn = qs.get('rim') !== '0';
if (qs.get('spec') !== null) state.specOn = qs.get('spec') !== '0';
if (qs.get('lights') !== null) state.localLightsOn = qs.get('lights') !== '0';
if (qs.get('particles') !== null) { state.particlesOn = qs.get('particles') === '1'; particles.setVisible(state.particlesOn); }
if (qs.get('vfx')) state.vfxMode = qs.get('vfx');
if (qs.get('cadence') === '60') state.cadence12 = false;
if (qs.get('guardian') === '0') { state.showGuardian = false; actors.setGuardianVisible(false); }
if (qs.get('patrol') === '0') state.autoPatrol = false;
if (qs.get('zoom')) state.zoom = clamp(Number(qs.get('zoom')), 0.55, 2.0);
if (qs.get('view')) {
  const v = qs.get('view').toUpperCase();
  if (v === 'TOP') { state.overhead = true; pitch = 1.48; }
  else if (BEARINGS.includes(v)) { yaw = targetYaw = BEARINGS.indexOf(v) * (Math.PI / 4); }
}
if (qs.get('mobile') === '1') {
  stageWrap.classList.add('phone-frame');
  $('#phoneBtn').classList.add('active-toggle');
  $('#phoneBtn').textContent = 'Tela PC';
}
if (qs.get('fire') === '1') {
  if (!state.autoPatrol) {
    x = -0.35; z = 0.65;
    heading = Math.atan2(-1.45 - x, 0.35 - z);
    triggerSpell(0.18);
  } else {
    triggerSpell(0);
  }
}
updateLabels();
if (window.innerWidth >= 900 && qs.get('dock') !== '0') dock.classList.add('open');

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
  markShadowDirty();
}

const frameTimes = [];
let prevMs = performance.now(), lastReport = prevMs, warmup = 6, prevTStep = -1;
let prevJuice = { hitFlash: 0, hitstopActive: false, shakeX: 0, shakeY: 0, recoil: 0 };
const camTarget = new THREE.Vector3(0, 0.78, 0);

function tick(nowMs) {
  requestAnimationFrame(tick);
  const rawDeltaMs = nowMs - prevMs;
  const dt = clamp(rawDeltaMs / 1000, 0.001, 0.05);
  prevMs = nowMs;
  simTime += dt;

  const simFrozen = prevJuice.hitstopActive;
  if (!simFrozen) {
    actorTime += dt;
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
      if (isWalkableAt(nx, nz, state.stageMode, state.preset)) { x = nx; z = nz; }
      else if (isWalkableAt(nx, z, state.stageMode, state.preset)) x = nx;
      else if (isWalkableAt(x, nz, state.stageMode, state.preset)) z = nz;
      heading += angleDelta(heading, Math.atan2(vx, vz)) * Math.min(1, 10 * dt);
    }
    const tw = clamp(speed * 1.6, 0, 1);
    weight += (tw - weight) * (1 - Math.exp(-14 * dt));
    gait += (7.2 + speed * 1.1) * dt * weight;
  }

  if (state.autoPatrol) {
    spellTimer -= dt;
    if (spellTimer <= 0 && !spellActive && !isWaterAt(x, z, state.stageMode)) { triggerSpell(0); spellTimer = 4.2; }
  }
  if (spellActive) {
    spellAge += dt;
    if (spellAge >= 0.85 && (qs.get('fire') !== '1' || state.autoPatrol)) spellActive = false;
    else if (spellAge >= 0.85) spellAge = 0.18;
  }

  yaw += angleDelta(yaw, targetYaw) * (1 - Math.exp(-14 * dt));
  pitch += ((state.overhead ? 1.48 : Math.atan(0.5)) - pitch) * (1 - Math.exp(-12 * dt));
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(1, Math.round(rect.width)), h = Math.max(1, Math.round(rect.height));
  syncSize(w, h);

  const a = Math.sin(yaw), b = Math.cos(yaw);
  camTarget.set(prevJuice.shakeX, 0.78 + prevJuice.shakeY, 0);
  camera.position.set(22 * a * Math.cos(pitch), 0.78 + 22 * Math.sin(pitch), 22 * b * Math.cos(pitch));
  camera.up.set(-a * Math.sin(pitch), Math.cos(pitch), -b * Math.sin(pitch));
  camera.lookAt(camTarget);
  camera.updateMatrixWorld();

  const tStep = state.cadence12 ? Math.floor(actorTime * 12) / 12 : actorTime;
  const gStep = state.cadence12 ? Math.floor(gait * 3.8) / 3.8 : gait;
  const y = groundHeightAt(x, z, state.stageMode, state.preset);
  if (tStep !== prevTStep || Math.abs(x - actorX) > 1e-4 || Math.abs(z - actorZ) > 1e-4 || Math.abs(heading - actorHeading) > 1e-4) {
    shadowDirty = true;
    prevTStep = tStep;
    actorX = x; actorY = y; actorZ = z; actorHeading = heading;
  }
  const vfxP = spellActive ? clamp(spellAge / 0.85, 0, 1) : 0;

  prevJuice = vfx.update(spellActive, vfxP, state.vfxMode, x, y, z, heading);
  actors.setHitFlash(prevJuice.hitFlash);
  actors.updateActors(x, y, z, heading, gStep, weight, tStep, vfxP, prevJuice.recoil);
  diorama.update(tStep);
  particles.update(simTime);

  const isHades = state.preset === 'hades';
  const isFrieren = state.preset === 'frieren';

  const sceneDraws = pipeline.render(scene, camera, sunCam, {
    bands: state.bands,
    outlineMode: state.outlineMode,
    lineScale: state.lineScale,
    worldOutline: state.worldOutline,
    tintStrength: state.tintStrength,
    aaOn: state.aaOn,
    hierarchyOn: state.hierarchyOn,
    proxyOn: state.proxyOn,
    proxyStrength: state.proxyStrength,
    termOn: state.termOn,
    rimOn: state.rimOn,
    specOn: state.specOn,
    localLightsOn: state.localLightsOn && !(isFrieren && state.stageMode === 's1'),
    normalOn: state.normalMapOn,
    zoom: state.zoom,
    time: simTime,
    shadowDirty,
    inkCrush: isHades ? 0.68 : 0.0,
    silBoost: isHades ? 1.0 : 0.0
  });
  shadowDirty = false;

  if (warmup > 0) {
    warmup--;
  } else if (!prevJuice.hitstopActive) {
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

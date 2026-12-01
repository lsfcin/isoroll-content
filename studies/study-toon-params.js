// Study #2 initial state and URL query parsing (preset, stage, toggles, view, mobile, fire, dock).
import { PALETTES } from './toon-palettes.js';
import { FROZEN_SPELL_AGE } from './npr-telemetry.js';
import { BEARINGS, YAW_SHIFT_ON, bearingYaw, clamp, setYawShift, startSpell } from './study-toon-motion.js';
import { AA_PARAMS, parseAa } from './npr-aa.js';

// Shadow variants kept as options (first value = default); the dock buttons and the URL share these.
export const SHADOW_PARAMS = { shmode: ['split', 'legacy'], selfsh: ['1', '0'], shcaster: ['full', 'c2', 'c4'] };

export function createToonState() {
  const p = PALETTES.orbitals;
  return {
    preset: 'orbitals', actorMode: 'glb', stageMode: 's1', normalMapOn: true, outlineMode: 'dark',
    lineScale: p.defaultLineScale, worldOutline: p.defaultWorldOutline, tintStrength: p.defaultTintStrength, bands: p.defaultBands,
    aa: 'legacy', bandaa: '0', rscale: '1', rsup: 'linear', hierarchyOn: true, proxyOn: true, proxyStrength: 1.0, termOn: false, rimOn: true, specOn: true,
    localLightsOn: true, particlesOn: false, vfxMode: 'hades', cadence12: true, showGuardian: true,
    autoPatrol: true, overhead: false, zoom: 1.0,
    shmode: 'split', selfsh: '1', shcaster: 'full', yawshift: YAW_SHIFT_ON
  };
}

// Applies `?param=value` overrides in the order the page always did. `ui` is createToonUi's result.
export function applyQueryParams(qs, { state, sim, ui, actors, diorama, particles, stageWrap, triggerSpell }) {
  const frozen = sim.freeze !== null;
  const has = k => qs.get(k) !== null;
  ui.applyPreset(qs.get('preset') || 'orbitals');
  if (qs.get('actor')) { state.actorMode = qs.get('actor') === 'v2' ? 'v2' : 'glb'; actors.setActorMode(state.actorMode); }
  if (qs.get('stage')) { state.stageMode = qs.get('stage') === 's0' ? 's0' : 's1'; diorama.setStageMode(state.stageMode); }
  if (has('normalMap')) state.normalMapOn = qs.get('normalMap') !== '0';
  if (qs.get('ref') === '1') document.querySelector('#refOverlay').classList.add('open');
  if (qs.get('outline')) state.outlineMode = qs.get('outline');
  if (qs.get('line')) state.lineScale = clamp(Number(qs.get('line')), 0.60, 1.50);
  if (qs.get('bands')) state.bands = Number(qs.get('bands')) === 3 ? 3 : 2;
  if (has('worldOutline')) state.worldOutline = clamp(Number(qs.get('worldOutline')), 0, 1);
  if (has('tint')) state.tintStrength = clamp(Number(qs.get('tint')), 0, 1);
  if (has('proxyStrength')) state.proxyStrength = clamp(Number(qs.get('proxyStrength')), 0, 1);
  for (const [param, key] of [['hier', 'hierarchyOn'], ['proxy', 'proxyOn'], ['rim', 'rimOn'], ['spec', 'specOn'], ['lights', 'localLightsOn']]) {
    if (has(param)) state[key] = qs.get(param) !== '0';
  }
  if (has('term')) state.termOn = qs.get('term') === '1';
  if (has('particles')) { state.particlesOn = qs.get('particles') === '1'; particles.setVisible(state.particlesOn); }
  for (const [key, values] of Object.entries(SHADOW_PARAMS)) if (values.includes(qs.get(key))) state[key] = qs.get(key);
  state.aa = parseAa(qs.get('aa')) ?? state.aa; // aa=1|0 still mean legacy|off
  if (qs.get('bandaa') === '1') state.bandaa = '1';
  for (const key of ['rscale', 'rsup']) if (AA_PARAMS[key].includes(qs.get(key))) state[key] = qs.get(key);
  if (qs.get('vfx')) state.vfxMode = qs.get('vfx');
  if (qs.get('cadence') === '60') state.cadence12 = false;
  if (qs.get('guardian') === '0') { state.showGuardian = false; actors.setGuardianVisible(false); }
  if (qs.get('patrol') === '0' || frozen) state.autoPatrol = false;
  if (qs.get('zoom')) state.zoom = clamp(Number(qs.get('zoom')), 0.55, 2.0);
  setYawShift(sim, state, Number(qs.get('yawshift') ?? state.yawshift), true); // always: the sim starts unshifted
  if (qs.get('view')) {
    const v = qs.get('view').toUpperCase();
    if (v === 'TOP') { state.overhead = true; sim.pitch = 1.48; }
    else if (BEARINGS.includes(v)) { sim.yaw = sim.targetYaw = bearingYaw(BEARINGS.indexOf(v), state.yawshift); }
  }
  if (qs.get('mobile') === '1') {
    stageWrap.classList.add('phone-frame');
    document.querySelector('#phoneBtn').classList.add('active-toggle');
    document.querySelector('#phoneBtn').textContent = 'Tela PC';
  }
  sim.holdFire = qs.get('fire') === '1';
  if (sim.holdFire) {
    if (!state.autoPatrol) {
      sim.x = -0.35; sim.z = 0.65;
      sim.heading = Math.atan2(-1.45 - sim.x, 0.35 - sim.z);
      triggerSpell(frozen ? FROZEN_SPELL_AGE : 0.18);
    } else {
      triggerSpell(0);
    }
  }
  ui.updateLabels();
  if (window.innerWidth >= 900 && qs.get('dock') !== '0') ui.openDock();
}

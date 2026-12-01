// Study #2 initial state and URL query parsing (preset, stage, toggles, view, mobile, fire, dock).
import { PALETTES } from './toon-palettes.js';
import { FROZEN_SPELL_AGE } from './npr-telemetry.js';
import { BEARINGS, YAW_SHIFT_ON, bearingYaw, clamp, yawShiftFor, syncYawShift, startSpell } from './study-toon-motion.js';
import { AA_PARAMS, parseAa } from './npr-aa.js';
import { clampZoom } from './npr-viewport.js';
import { SH_SIZE_DEFAULT, SH_FLOOR_DEFAULT, SH_FADE_K_DEFAULT, SUN_FLOOR_DEFAULT, SUN_FADE_K_DEFAULT } from './npr-shadows.js';

// Shadow variants kept as options (first value = default); the dock buttons and the URL share these.
export const SHADOW_PARAMS = { selfsh: ['1', '0'], shedge: ['hard', 'aa', 'soft', 'ch', 'pcss'], shfade: ['0', '1'], sunfade: ['0', '1'] }; // shfade=1 / sunfade=1: brazier / sun shadows fade with the blocker-receiver gap
// Frieren floor options (first value = default), read by study-toon-materials.js at load and swapped live by its setFloorVariant (dock buttons).
export const FLOOR_PARAMS = { floorbake: ['0', 'r2', 'r3', 'r4'], grassnm: ['now', 'soft', 'flat'] };
export const SHFADE = { min: 0, max: 1 }; // shfloor, sunfloor (faintest opacity) and shfadek, sunfadek (fade rate), all 0-1; defaults in npr-shadows.js
export const SHSIZE = { min: 0.1, max: 2.0 }; // shsize: light size in m for shedge=ch|pcss (default: SH_SIZE_DEFAULT of npr-shadows.js)

export function createToonState() {
  const p = PALETTES.orbitals;
  return {
    preset: 'orbitals', actorMode: 'glb', stageMode: 's1', normalMapOn: true, outlineMode: 'dark',
    lineScale: p.defaultLineScale, worldOutline: p.defaultWorldOutline, tintStrength: p.defaultTintStrength, bands: p.defaultBands,
    aa: 'ss15c', rscale: '1', rsup: 'linear', hierarchyOn: true, proxyOn: true, proxyStrength: 1.0, termOn: false, rimOn: true, specOn: true,
    localLightsOn: true, particlesOn: false, vfxMode: 'hades', cadence12: true, showGuardian: true,
    autoPatrol: true, overhead: false, zoom: 1.0,
    selfsh: '1', shedge: 'hard', shfade: '0', shsize: SH_SIZE_DEFAULT, shfloor: SH_FLOOR_DEFAULT, shfadek: SH_FADE_K_DEFAULT, sunfade: '0', sunfloor: SUN_FLOOR_DEFAULT, sunfadek: SUN_FADE_K_DEFAULT, yawshift: YAW_SHIFT_ON, yawtop: 0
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
  if (has('shsize')) state.shsize = clamp(Number(qs.get('shsize')), SHSIZE.min, SHSIZE.max);
  for (const key of ['shfloor', 'shfadek', 'sunfloor', 'sunfadek']) if (has(key)) state[key] = clamp(Number(qs.get(key)), SHFADE.min, SHFADE.max);
  state.aa = parseAa(qs.get('aa')) ?? state.aa;
  for (const key of ['rscale', 'rsup']) if (AA_PARAMS[key].includes(qs.get(key))) state[key] = qs.get(key);
  if (qs.get('vfx')) state.vfxMode = qs.get('vfx');
  if (qs.get('cadence') === '60') state.cadence12 = false;
  if (qs.get('guardian') === '0') { state.showGuardian = false; actors.setGuardianVisible(false); }
  if (qs.get('patrol') === '0' || frozen) state.autoPatrol = false;
  for (const key of ['yawshift', 'yawtop']) state[key] = yawShiftFor(Number(qs.get(key) ?? state[key]));
  const view = (qs.get('view') ?? '').toUpperCase();
  if (view === 'TOP') { state.overhead = true; sim.pitch = 1.48; }
  syncYawShift(sim, state, true); // always: the sim starts unshifted
  if (BEARINGS.includes(view)) sim.yaw = sim.targetYaw = bearingYaw(BEARINGS.indexOf(view), state.yawshift);
  if (qs.get('mobile') === '1') {
    stageWrap.classList.add('phone-frame');
    document.querySelector('#phoneBtn').classList.add('active-toggle');
    document.querySelector('#phoneBtn').textContent = 'Tela PC';
  }
  if (qs.get('zoom')) state.zoom = clampZoom(Number(qs.get('zoom')), stageWrap); // after the phone frame: it sets the minimum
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

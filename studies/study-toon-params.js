// Study #2 initial state and URL query parsing (preset, stage, toggles, view, mobile, fire, dock).
import { PALETTES } from './toon-palettes.js';
import { FROZEN_SPELL_AGE } from './npr-telemetry.js';
import { BEARINGS, YAW_SHIFT_ON, bearingYaw, clamp, yawShiftFor, syncYawShift, startSpell } from './study-toon-motion.js';
import { AA_PARAMS, parseAa } from './npr-aa.js';
import { clampZoom } from './npr-viewport.js';
import { SH_SIZE_DEFAULT, SH_FLOOR_DEFAULT, SH_REACH_DEFAULT, SUN_FLOOR_DEFAULT, SUN_REACH_DEFAULT } from './npr-shadows.js';

// Dock rows of the shadow and look groups, in order (study-toon-dock.js builds them; the URL shares the keys). A row with `options` is a button row,
// [value, button label] pairs, first = default; one with `min` is a slider (state value = input / 100, shown while `when(state)`, label as `unit`).
// `dirty`: a change redraws the static shadow maps. `uniform`: pushed live to that shared uniform (button: the option's index, slider: the value).
// `reload`: no live apply, so a click reloads the page with the new URL.
const dockButtons = (key, options, extra = {}) => ({ key, group: 'shadow', options, ...extra });
const dockSlider = (key, label, min, max, def, when, extra = {}) => ({ key, group: 'shadow', label, min, max, def, when, unit: '', ...extra });
export const DOCK_ROWS = [
  dockButtons('selfsh', [['1', 'Auto-sombra: sim'], ['0', 'Auto-sombra: não (perf)']], { dirty: true }),
  dockButtons('shedge', [['hard', 'Borda sombra: dura'], ['aa', 'Borda sombra: AA'], ['soft', 'Borda sombra: suave'], ['ch', 'Borda sombra: contato (ch)'], ['pcss', 'Borda sombra: PCSS (ref.)']], { dirty: true }),
  dockSlider('shsize', 'Tamanho da luz', 0.1, 2.0, SH_SIZE_DEFAULT, s => s.shedge === 'ch' || s.shedge === 'pcss', { unit: ' m', dirty: true }), // the ground bake depends on it
  dockSlider('shrad', 'Raio da borda suave (texels)', 0.5, 24, 2.5, s => s.shedge === 'soft', { uniform: 'uShRad' }), // shedge=soft: Lucas liked 16 texels with shnoise in Study #1
  dockButtons('shnoise', [['0', 'Ruído nos taps: off'], ['1', 'Ruído nos taps: on']]), // shnoise=1: tap disks turned per pixel by noise (soft: 12 -> 6 taps)
  dockButtons('shfade', [['0', 'Sombra de braseiro: constante'], ['1', 'Sombra de braseiro: some com a distância']], { dirty: true }), // shfade=1 / sunfade=1: shadows fade with the blocker-receiver gap
  dockSlider('shfloor', 'Braseiro: opacidade mínima', 0, 1, SH_FLOOR_DEFAULT, s => s.shfade === '1'),
  dockSlider('shreach', 'Braseiro: alcance (m)', 0.5, 4, SH_REACH_DEFAULT, s => s.shfade === '1', { unit: ' m' }),
  dockButtons('sunfade', [['0', 'Sombra do sol: constante'], ['1', 'Sombra do sol: some com a distância']], { dirty: true }),
  dockSlider('sunfloor', 'Sol: opacidade mínima', 0, 1, SUN_FLOOR_DEFAULT, s => s.sunfade === '1'),
  dockSlider('sunreach', 'Sol: alcance (m)', 0.5, 4, SUN_REACH_DEFAULT, s => s.sunfade === '1', { unit: ' m' }),
  dockButtons('actsh', [['map', 'Sombra dos atores: mapa'], ['proj', 'Sombra dos atores: projetada']], { reload: true }), // reload until the actor shadows apply live
  dockButtons('ctshadow', [['0', 'Sombra de contato: off'], ['1', 'Sombra de contato: on']], { reload: true }),
  dockButtons('lightsoft', [['0', 'Luz: dura'], ['1', 'Luz: suave']], { group: 'look', uniform: 'uLightSoft' }), // lightsoft=1: soft terminator + smooth brazier pool and shoulder
  dockSlider('bandsoft', 'Largura do terminador', 0.04, 0.2, 0.12, s => s.lightsoft === '1', { group: 'look', uniform: 'uBandSoft' }),
  dockButtons('shstyle', [['flat', 'Estilo da sombra: chapada'], ['dots', 'Estilo da sombra: pontos'], ['brush', 'Estilo da sombra: pincel']], { group: 'look', uniform: 'uShStyle' }),
  dockSlider('dotpitch', 'Passo dos pontos', 0.04, 0.2, 0.1, s => s.shstyle === 'dots', { group: 'look', uniform: 'uStylePitch', unit: ' m' })
];
export const TOGGLES = DOCK_ROWS.filter(r => r.options);
export const SLIDERS = DOCK_ROWS.filter(r => r.min !== undefined);
// Frieren floor options (first value = default), read by study-toon-materials.js at load and swapped live by its setFloorVariant (dock buttons).
export const FLOOR_PARAMS = { floorbake: ['0', 'r2', 'r3', 'r4'], grassnm: ['now', 'soft', 'flat'] };

export function createToonState() {
  const p = PALETTES.orbitals;
  return {
    preset: 'orbitals', actorMode: 'glb', stageMode: 's1', normalMapOn: true, outlineMode: 'dark',
    lineScale: p.defaultLineScale, worldOutline: p.defaultWorldOutline, tintStrength: p.defaultTintStrength, bands: p.defaultBands,
    aa: 'ss15c', rscale: '1', rsup: 'linear', hierarchyOn: true, proxyOn: true, proxyStrength: 1.0, termOn: false, rimOn: true, specOn: true,
    localLightsOn: true, particlesOn: false, vfxMode: 'hades', cadence12: true, showGuardian: true,
    autoPatrol: true, overhead: false, zoom: 1.0,
    ...Object.fromEntries(TOGGLES.map(t => [t.key, t.options[0][0]])), ...Object.fromEntries(SLIDERS.map(r => [r.key, r.def])),
    yawshift: YAW_SHIFT_ON, yawtop: 0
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
  for (const t of TOGGLES) if (t.options.some(o => o[0] === qs.get(t.key))) state[t.key] = qs.get(t.key);
  for (const r of SLIDERS) if (has(r.key)) state[r.key] = clamp(Number(qs.get(r.key)), r.min, r.max);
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

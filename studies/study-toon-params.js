// Study #2 initial state and URL query parsing (preset, stage, toggles, view, mobile, fire, dock).
import { PALETTES } from './toon-palettes.js';
import { FROZEN_SPELL_AGE } from './npr-telemetry.js';
import { BEARINGS, YAW_SHIFT_ON, bearingYaw, clamp, yawShiftFor, syncYawShift, startSpell } from './study-toon-motion.js';
import { AA_PARAMS, parseAa } from './npr-aa.js';
import { clampZoom } from './npr-viewport.js';
import { SH_SIZE_DEFAULT } from './npr-shadows.js';

// Dock rows of the shadow and look groups, in order (study-toon-dock.js builds them; the URL shares the keys). A row with `options` is a button row,
// [value, button label] pairs, default = `def` or the first; one with `min` is a slider (state value = input / 100, shown while `when(state)`, label as `unit`).
// `dirty`: a change redraws the static shadow maps. `uniform`: pushed live to that shared uniform (button: the option's index, slider: the value).
const dockButtons = (key, options, extra = {}) => ({ key, group: 'shadow', options, ...extra });
const dockSlider = (key, label, min, max, def, when, extra = {}) => ({ key, group: 'shadow', label, min, max, def, when, unit: '', ...extra });
const notBack = s => s.shcast !== 'back';
export const DOCK_ROWS = [
  dockButtons('selfsh', [['1', 'Auto-sombra: sim'], ['0', 'Auto-sombra: não (perf)']], { dirty: true }),
  // Which scenery faces the static maps hold (npr-shadow-casters.js): back = the old maps, whose shadows start away from an object's base.
  dockButtons('shcast', [['front', 'Sombra parte de: face da frente'], ['mid', 'Sombra parte de: meio (2 passes)'], ['back', 'Sombra parte de: face de trás (antigo)']], { dirty: true }),
  dockSlider('shbias', 'Viés de profundidade', 0, 8, 1.5, notBack, { unit: ' cm' }),
  dockSlider('shnoff', 'Afastamento pela normal', 0, 8, 2.5, notBack, { unit: ' cm' }),
  dockButtons('shedge', [['hard', 'Borda sombra: dura'], ['soft', 'Borda sombra: suave (estudo 1)'], ['ch', 'Borda sombra: contato (ch)'], ['off', 'Sombra: desligada (medir custo)']], { dirty: true, def: 'soft' }),
  dockSlider('shsize', 'Tamanho da luz', 0.1, 2.0, SH_SIZE_DEFAULT, s => s.shedge === 'ch', { unit: ' m', dirty: true }), // the ground bake depends on it
  dockSlider('shrad', 'Raio da borda suave (texels)', 1, 24, 10, s => s.shedge === 'soft', { uniform: 'uShRad' }), // Lucas 2026-12-01: 10 (Study #1: 16)
  dockButtons('ptorbit', [['1', 'Luz dos braseiros: orbita'], ['0', 'Luz dos braseiros: parada']], { group: 'look' }), // a moving light redraws its brazier maps (app)
  dockButtons('shstyle', [['flat', 'Estilo da sombra: chapada'], ['dots', 'Estilo da sombra: pontos'], ['brush', 'Estilo da sombra: pincel']], { group: 'look', uniform: 'uShStyle', def: 'brush' }),
  dockButtons('shwarm', [['0', 'Sombra projetada quente: não'], ['1', 'Sombra projetada quente: sim']], { group: 'look', uniform: 'uShWarm' }),
  dockSlider('shwarmamt', 'Calor da sombra projetada', 0, 1, 0.35, s => s.shwarm === '1', { group: 'look', uniform: 'uShWarmAmt' }),
  dockButtons('skycloud', [['0', 'Nuvens no céu: não'], ['1', 'Nuvens no céu: sim']], { group: 'look', uniform: 'uSkyCloud' }),
  dockSlider('cloudcover', 'Cobertura de nuvens', 0.1, 0.9, 0.35, s => s.skycloud === '1', { group: 'look', uniform: 'uCloudCover' }),
  dockButtons('cloudsh', [['0', 'Sombra de nuvens no chão: não'], ['1', 'Sombra de nuvens no chão: sim']], { group: 'look', uniform: 'uCloudSh' }),
  dockSlider('cloudshcover', 'Cobertura da sombra de nuvens', 0.1, 0.9, 0.35, s => s.cloudsh === '1', { group: 'look', uniform: 'uCloudShCover' }),
  dockButtons('olgap', [['0', 'Contorno largo em saltos: não'], ['1', 'Contorno largo em saltos: sim']], { group: 'look', uniform: 'uOlGap' }),
  dockSlider('olk', 'Largura extra do contorno (k)', 0, 2, 0.5, s => s.olgap === '1', { group: 'look', uniform: 'uOlK' }), // 0.5: widest line 1.5x
  dockButtons('inkboil', [['0', 'Traço tremido (12 fps): não'], ['1', 'Traço tremido (12 fps): sim']], { group: 'look', uniform: 'uInkBoil' }),
  dockSlider('inkamp', 'Amplitude do tremido', 0.2, 2, 0.8, s => s.inkboil === '1', { group: 'look', uniform: 'uInkAmp', unit: ' px' }), // 0.5-1 px reads as hand-drawn, 2 as shaky
  dockButtons('vignette', [['0', 'Vinheta: não'], ['1', 'Vinheta: sim']], { group: 'look', uniform: 'uVignette' }),
  dockSlider('vigamt', 'Força da vinheta', 0, 1, 0.5, s => s.vignette === '1', { group: 'look', uniform: 'uVigAmt' }),
  dockButtons('terrace', [['0', 'Normais em degraus: não'], ['1', 'Normais em degraus: sim']], { group: 'look', uniform: 'uTerrace' }),
  dockSlider('terrsteps', 'Degraus por quarto de volta', 3, 12, 4, s => s.terrace === '1', { group: 'look', uniform: 'uTerraceN' }),
  dockButtons('sunrim', [['0', 'Contorno de luz do lado do sol: não'], ['1', 'Contorno de luz do lado do sol: sim']], { group: 'look', uniform: 'uSunRim' }),
  dockSlider('sunrimw', 'Largura do contorno de luz', 1, 10, 4, s => s.sunrim === '1', { group: 'look', uniform: 'uSunRimW', unit: ' px' }),
  dockButtons('ilm', [['0', 'Limiares por vértice (ILM): não'], ['1', 'Limiares por vértice (ILM): sim']], { group: 'look', uniform: 'uIlmOn' }),
  dockSlider('ilmamt', 'Força do deslocamento do limiar', 0, 0.6, 0.3, s => s.ilm === '1', { group: 'look', uniform: 'uIlmAmt' }),
  dockSlider('dotpitch', 'Passo dos pontos', 0.04, 0.2, 0.1, s => s.shstyle === 'dots', { group: 'look', uniform: 'uStylePitch', unit: ' m' })
];
export const TOGGLES = DOCK_ROWS.filter(r => r.options);
export const SLIDERS = DOCK_ROWS.filter(r => r.min !== undefined);

export function createToonState() {
  const p = PALETTES.orbitals;
  return {
    preset: 'orbitals', actorMode: 'glb', stageMode: 's1', normalMapOn: true, outlineMode: 'dark',
    lineScale: p.defaultLineScale, worldOutline: p.defaultWorldOutline, tintStrength: p.defaultTintStrength, bands: p.defaultBands,
    aa: 'ss15c', rscale: '1', rsup: 'linear', hierarchyOn: true, proxyOn: true, proxyStrength: 1.0, termOn: false, rimOn: true, specOn: true,
    localLightsOn: true, particlesOn: false, vfxMode: 'hades', cadence12: true, showGuardian: true,
    autoPatrol: true, overhead: false, zoom: 1.0,
    ...Object.fromEntries(TOGGLES.map(t => [t.key, t.def ?? t.options[0][0]])), ...Object.fromEntries(SLIDERS.map(r => [r.key, r.def])),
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

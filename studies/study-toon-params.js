// Study #2 initial state and URL query parsing (preset, toggles, view, mobile, fire, dock).
import { PALETTES } from './toon-palettes.js';
import { FROZEN_SPELL_AGE } from './npr-telemetry.js';
import { BEARINGS, YAW_SHIFT_ON, bearingYaw, clamp, yawShiftFor, syncYawShift, snapQuarterTurn, startSpell } from './study-toon-motion.js';
import { AA_PARAMS, parseAa } from './npr-aa.js';
import { clampZoom } from './npr-viewport.js';

// Dock rows by group (study-toon-dock.js builds them; URL shares keys where named). A row with `options` is a button row,
// [value, button label, uniform value?] — the "on" option comes first (Lucas 2026-12-02), default = `def` or the first; `title` heads a row whose
// buttons carry only the value. One with `min` is a slider (state value = input / 100, shown while `when(state)`, label as `unit`).
// `dirty`: a change redraws the static shadow maps. `uniform`: pushed live to that shared uniform (button: its uniform value, else its index; slider: the value).
const dockButtons = (group, key, options, extra = {}) => ({ key, group, options, ...extra });
const dockSlider = (group, key, label, min, max, def, when = () => true, extra = {}) => ({ key, group, label, min, max, def, when, unit: '', ...extra });
export const DOCK_ROWS = [
  // Luz
  dockButtons('luz', 'localLightsOn', [[true, 'Luzes pontuais: ligadas'], [false, 'Luzes pontuais: desligadas']], { dirty: true }),
  dockButtons('luz', 'ptorbit', [['1', 'Luzes pontuais: orbitam'], ['0', 'Luzes pontuais: paradas']]), // a moving light redraws its brazier maps (app)
  dockButtons('luz', 'ptmix', [['surface', 'Luz pontual: clareia a superfície'], ['paint', 'Luz pontual: pinta com a cor dela']], { uniform: 'uPtPaint' }),
  dockButtons('luz', 'sunrim', [['lit', 'Contorno de luz do sol: só na luz', 1], ['0', 'Contorno de luz do sol: não', 0]], { uniform: 'uSunRim', def: 'lit' }),
  dockSlider('luz', 'sunrimw', 'Largura', 1, 10, 3, s => s.sunrim !== '0', { uniform: 'uSunRimW', unit: ' px' }),
  dockButtons('luz', 'rimOn', [[true, 'Rim orto: sim'], [false, 'Rim orto: não']]),
  dockButtons('luz', 'cloudsh', [['1', 'Sombra de nuvens no chão: sim', 1], ['0', 'Sombra de nuvens no chão: não', 0]], { uniform: 'uCloudSh' }),
  dockSlider('luz', 'cloudshcover', 'Cobertura', 0.1, 0.9, 0.35, s => s.cloudsh === '1', { uniform: 'uCloudShCover' }),
  dockSlider('luz', 'cloudsize', 'Escala das nuvens', 10, 50, 30, s => s.cloudsh === '1', { uniform: 'uCloudSize', unit: ' m' }), // one 2:1 mask tile, width in metres
  dockSlider('luz', 'cloudspeed', 'Velocidade', 0, 1, 0.168, s => s.cloudsh === '1', { unit: ' m/s' }),
  dockButtons('luz', 'cloudtaps', [['12', 'Nuvem: 12 leituras', 0], ['1', 'Nuvem: 1 leitura', 1], ['1w', 'Nuvem: 1 leitura, borda larga', 2]], { uniform: 'uCloudTaps' }), // S3 lever 2, old path first until Lucas's verdict
  // Sombra projetada
  dockButtons('sombra', 'shedge', [['soft', 'suave'], ['hard', 'dura'], ['off', 'desligada']], { dirty: true, title: 'Borda da sombra' }),
  dockSlider('sombra', 'shrad', 'Raio (texels)', 1, 24, 10, s => s.shedge === 'soft', { uniform: 'uShRad' }), // Lucas 2026-12-01: 10 (Study #1: 16)
  dockButtons('sombra', 'selfsh', [['1', 'Auto-sombra: sim'], ['0', 'Auto-sombra: não (perf)']], { dirty: true }),
  dockButtons('sombra', 'shwarm', [['1', 'Sombra projetada quente: sim', 1], ['0', 'Sombra projetada quente: não', 0]], { uniform: 'uShWarm', def: '0' }),
  dockSlider('sombra', 'shwarmamt', 'Calor', 0, 1, 0.35, s => s.shwarm === '1', { uniform: 'uShWarmAmt' }),
  // Sombreamento
  dockSlider('sombreamento', 'brushworld', 'Pincel no cenário', 0, 1, 0.5, undefined, { uniform: 'uBrushWorld', pct: true }),
  dockSlider('sombreamento', 'brushactor', 'Pincel nos personagens', 0, 1, 0.3, undefined, { uniform: 'uBrushActor', pct: true }),
  dockSlider('sombreamento', 'facedark', 'Rosto escurece', 0, 1, 1, undefined, { uniform: 'uFaceDark', pct: true }), // 1: the face lift is off, faces shade like bodies
  dockButtons('sombreamento', 'normalMapOn', [[true, 'Normal + relevo: sim'], [false, 'Normal + relevo: não']]),
  // Contorno
  dockButtons('contorno', 'outlineMode', [['on', 'Contorno: 2 passes'], ['off', 'Sem contorno']]),
  dockSlider('contorno', 'lineScale', 'Espessura', 0.60, 1.50, PALETTES.orbitals.defaultLineScale, undefined, { unit: ' px' }),
  dockSlider('contorno', 'worldOutline', 'Peso do cenário', 0, 1, PALETTES.orbitals.defaultWorldOutline, undefined, { pct: true }),
  dockSlider('contorno', 'tintStrength', 'Tingimento', 0, 1, PALETTES.orbitals.defaultTintStrength, undefined, { pct: true }),
  dockButtons('contorno', 'hierarchyOn', [[true, 'Hierarquia: sim'], [false, 'Hierarquia: não']], { def: false }), // off: Lucas's S2 verdict
  dockButtons('contorno', 'olgap', [['1', 'Contorno largo em saltos: sim', 1], ['0', 'Contorno largo em saltos: não', 0]], { uniform: 'uOlGap', def: '1' }),
  dockSlider('contorno', 'olk', 'Largura', 0, 5, 1, s => s.olgap === '1', { uniform: 'uOlK' }), // 1: widest line 2x
  // Acabamento
  dockButtons('acabamento', 'vignette', [['1', 'Vinheta: sim', 1], ['0', 'Vinheta: não', 0]], { uniform: 'uVignette', def: '1' }),
  dockSlider('acabamento', 'vigamt', 'Força', 0, 1, 0.2, s => s.vignette === '1', { uniform: 'uVigAmt' }),
  dockButtons('acabamento', 'particlesOn', [[true, 'Partículas: sim'], [false, 'Partículas: não']], { def: false }),
  dockButtons('acabamento', 'vfxMode', [['hades', 'VFX: Hades Impacto'], ['clean', 'VFX: Enxuto Cel']]),
  // Desempenho
  dockButtons('desempenho', 'cadence12', [[true, 'Atores: 12 fps'], [false, 'Atores: 60 fps']]),
  dockSlider('desempenho', 'stress', 'Atores extras', 0, 200, 0, undefined, { step: 1 })
];
export const TOGGLES = DOCK_ROWS.filter(r => r.options);
export const SLIDERS = DOCK_ROWS.filter(r => r.min !== undefined);

export function createToonState() {
  return {
    preset: 'orbitals',
    aa: 'ss15c', rscale: '1', rsup: 'linear', showGuardian: true,
    autoPatrol: true, overhead: false, zoom: 1.0, dbg: '',
    ...Object.fromEntries(TOGGLES.map(t => [t.key, t.def ?? t.options[0][0]])), ...Object.fromEntries(SLIDERS.map(r => [r.key, r.def])),
    yawshift: YAW_SHIFT_ON, yawtop: 0
  };
}

// Applies `?param=value` overrides in the order the page always did. `ui` is createToonUi's result.
export function applyQueryParams(qs, { state, sim, ui, actors, particles, stageWrap, triggerSpell }) {
  const frozen = sim.freeze !== null;
  const has = k => qs.get(k) !== null;
  ui.applyPreset(qs.get('preset') || 'orbitals');
  if (has('normalMap')) state.normalMapOn = qs.get('normalMap') !== '0';
  if (qs.get('ref') === '1') document.querySelector('#refOverlay').classList.add('open');
  state.outlineMode = qs.get('outline') === 'off' ? 'off' : 'on';
  if (qs.get('line')) state.lineScale = clamp(Number(qs.get('line')), 0.60, 1.50);
  if (has('worldOutline')) state.worldOutline = clamp(Number(qs.get('worldOutline')), 0, 1);
  if (has('tint')) state.tintStrength = clamp(Number(qs.get('tint')), 0, 1);
  for (const [param, key] of [['hier', 'hierarchyOn'], ['rim', 'rimOn'], ['lights', 'localLightsOn']]) {
    if (has(param)) state[key] = qs.get(param) !== '0';
  }
  if (has('particles')) { state.particlesOn = qs.get('particles') === '1'; particles.setVisible(state.particlesOn); }
  for (const t of TOGGLES) if (t.options.some(o => o[0] === qs.get(t.key))) state[t.key] = qs.get(t.key);
  for (const r of SLIDERS) if (has(r.key)) state[r.key] = clamp(Number(qs.get(r.key)), r.min, r.max);
  if (has('stress')) state.stress = Math.round(clamp(Number(qs.get('stress')) || 0, 0, 200));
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
  if (state.overhead) snapQuarterTurn(sim, true);
  if (BEARINGS.includes(view)) sim.yaw = sim.targetYaw = bearingYaw(BEARINGS.indexOf(view), state.yawshift);
  if (qs.get('mobile') === '1') {
    stageWrap.classList.add('phone-frame');
    document.querySelector('#phoneBtn').classList.add('active-toggle');
    document.querySelector('#phoneBtn').textContent = 'Tela PC';
  }
  if (qs.get('zoom')) state.zoom = clampZoom(Number(qs.get('zoom')), stageWrap); // after the phone frame: it sets the minimum
  if (qs.get('dbg') === 'compflat') state.dbg = 'compflat';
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

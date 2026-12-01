// Study #2 DOM wiring: labels, preset switching, buttons, sliders and the verdict export.
import { PALETTES } from './toon-palettes.js';
import { isWalkableAt } from './toon-terrain.js';
import { BEARINGS, PATROL, YAW_SHIFT_ON, clamp, setYawShift } from './study-toon-motion.js';
import { SHADOW_PARAMS, FLOOR_PARAMS, SHSIZE, SHFADE } from './study-toon-params.js';
import { AA_PARAMS } from './npr-aa.js';
import { clampZoom } from './npr-viewport.js';
import { floorVariantFromParams } from './study-toon-materials.js';

const $ = s => document.querySelector(s);
const all = s => [...document.querySelectorAll(s)];

export function createToonUi({ state, sim, pipeline, diorama, actors, particles, vfx, stageWrap, markShadowDirty, triggerSpell, setFloorVariant }) {
  let floorNow = floorVariantFromParams(new URLSearchParams(location.search)); // Frieren floor variant on show (the materials resolved the same URL)
  const dock = $('#dock');
  const refDialog = $('#refDialog');
  const refOverlay = $('#refOverlay');
  const groups = {
    preset: all('[data-preset]'), actor: all('[data-actor]'), stage: all('[data-stage]'),
    outline: all('[data-outline]'), bands: all('[data-bands]'), vfx: all('[data-vfx]')
  };
  const resetToStart = () => {
    if (isWalkableAt(sim.x, sim.z)) return;
    sim.x = PATROL[0][0]; sim.z = PATROL[0][1];
    sim.targetX = sim.targetZ = null;
  };

  function updateLabels() {
    const idx = ((Math.round((sim.targetYaw - sim.shiftDeg * Math.PI / 180) / (Math.PI / 4)) % 8) + 8) % 8;
    const shift = state.overhead ? state.yawtop : state.yawshift;
    $('#bearingPill').textContent = (state.overhead ? 'TOP' : BEARINGS[idx]) + (shift ? ` +${shift}°` : '');
    $('#zoomPill').textContent = state.zoom.toFixed(2) + '×';
    $('#autoBtn').textContent = state.autoPatrol ? 'Pausar rota' : 'Retomar rota';
    $('#guardianBtn').classList.toggle('active-toggle', state.showGuardian);
    $('#refCompareBtn').classList.toggle('active-toggle', refOverlay.classList.contains('open'));

    $('#actorBadgeTitle').textContent = state.actorMode === 'glb'
      ? `${PALETTES[state.preset].name.split('·')[0].trim()} (GLB) + Sentinela`
      : 'Astra + Sentinela (Primitivas v2)';
    $('#actorBadgeSub').textContent = `${state.stageMode.toUpperCase()} · ${state.normalMapOn ? 'Normal+Alpha ON' : 'Normal OFF'}`;

    const active = { preset: state.preset, actor: state.actorMode, stage: state.stageMode, outline: state.outlineMode, vfx: state.vfxMode };
    for (const [key, btns] of Object.entries(groups)) {
      if (key === 'bands') btns.forEach(b => b.classList.toggle('active-toggle', Number(b.dataset.bands) === state.bands));
      else btns.forEach(b => b.classList.toggle('active-toggle', b.dataset[key] === active[key]));
    }

    $('#lineSlider').value = state.lineScale.toFixed(2);
    $('#lineLbl').textContent = state.lineScale.toFixed(2) + ' px';
    for (const [name, v] of [['worldOutline', state.worldOutline], ['tint', state.tintStrength], ['proxy', state.proxyStrength]]) {
      const pct = String(Math.round(v * 100));
      $(`#${name}Slider`).value = pct;
      $(`#${name}Lbl`).textContent = pct + '%';
    }

    const setToggle = (id, on, label) => {
      const el = $(id);
      el.textContent = `${label}: ${on ? 'ON' : 'OFF'}`;
      el.classList.toggle('active-toggle', on);
    };
    setToggle('#normalMapBtn', state.normalMapOn, 'Normal + Relevo (Alpha)');
    for (const key of Object.keys(AA_PARAMS)) all(`[data-${key}]`).forEach(b => b.classList.toggle('active-toggle', b.dataset[key] === state[key]));
    setToggle('#hierBtn', state.hierarchyOn, 'Hierarquia');
    setToggle('#lightsBtn', state.localLightsOn, 'Luzes Ocluídas');
    setToggle('#proxyBtn', state.proxyOn, 'Proxy Normal');
    setToggle('#rimBtn', state.rimOn, 'Rim Orto');
    setToggle('#specBtn', state.specOn, 'Specular Hard');
    setToggle('#termBtn', state.termOn, 'Terminador');
    setToggle('#particlesBtn', state.particlesOn, 'Partículas');
    setToggle('#yawBtn', state.yawshift !== 0, 'Giro oblíquas');
    setToggle('#yawTopBtn', state.yawtop !== 0, 'Giro topo');
    $('#cadenceBtn').textContent = state.cadence12 ? 'Atores: 12 fps' : 'Atores: 60 fps';
    $('#cadenceBtn').classList.toggle('active-toggle', state.cadence12);

    // Shadow variant buttons: active = current value.
    for (const key of Object.keys(SHADOW_PARAMS)) all(`[data-${key}]`).forEach(b => b.classList.toggle('active-toggle', b.dataset[key] === state[key]));
    $('#shsizeRow').style.display = state.shedge === 'ch' || state.shedge === 'pcss' ? '' : 'none'; // light size only matters there
    $('#shsizeSlider').value = String(Math.round(state.shsize * 100));
    $('#shsizeLbl').textContent = state.shsize.toFixed(2) + ' m';
    $('#floorGroup').style.display = state.preset === 'frieren' ? '' : 'none'; // the floor options only exist in the Frieren materials
    for (const key of Object.keys(FLOOR_PARAMS)) all(`[data-${key}]`).forEach(b => b.classList.toggle('active-toggle', b.dataset[key] === floorNow[key]));
    for (const key of ['shfloor', 'shfadek', 'sunfloor', 'sunfadek']) {
      $(`#${key}Row`).style.display = state[key.startsWith('sun') ? 'sunfade' : 'shfade'] === '1' ? '' : 'none'; // the fade sliders only matter with the fade on
      $(`#${key}Slider`).value = String(Math.round(state[key] * 100));
      $(`#${key}Lbl`).textContent = state[key].toFixed(2);
    }
  }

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
    resetToStart();
    markShadowDirty();
    updateLabels();
  }

  // Button/slider wiring: `on(id, fn)` runs fn then refreshes labels.
  const on = (id, fn, dirty = false) => { $(id).onclick = () => { fn(); if (dirty) markShadowDirty(); updateLabels(); }; };
  const flip = key => () => { state[key] = !state[key]; };
  const slider = (id, key, lo, hi, scale, dirty = false) => {
    $(id).oninput = e => { state[key] = clamp(Number(e.target.value) / scale, lo, hi); if (dirty) markShadowDirty(); updateLabels(); };
  };

  groups.preset.forEach(b => { b.onclick = () => applyPreset(b.dataset.preset); });
  groups.actor.forEach(b => {
    b.onclick = () => {
      state.actorMode = b.dataset.actor === 'v2' ? 'v2' : 'glb';
      actors.setActorMode(state.actorMode);
      markShadowDirty(); updateLabels();
    };
  });
  groups.stage.forEach(b => {
    b.onclick = () => {
      state.stageMode = b.dataset.stage === 's0' ? 's0' : 's1';
      diorama.setStageMode(state.stageMode);
      resetToStart();
      markShadowDirty(); updateLabels();
    };
  });
  groups.outline.forEach(b => { b.onclick = () => { state.outlineMode = b.dataset.outline; updateLabels(); }; });
  groups.bands.forEach(b => { b.onclick = () => { state.bands = Number(b.dataset.bands); updateLabels(); }; });
  groups.vfx.forEach(b => { b.onclick = () => { state.vfxMode = b.dataset.vfx; updateLabels(); }; });

  for (const key of Object.keys(SHADOW_PARAMS)) {
    all(`[data-${key}]`).forEach(b => { b.onclick = () => { state[key] = b.dataset[key]; markShadowDirty(); updateLabels(); }; });
  }

  // The floor swaps its textures live (no reload); the static shadow maps are redrawn by the materials.
  for (const key of Object.keys(FLOOR_PARAMS)) {
    all(`[data-${key}]`).forEach(b => { b.onclick = () => { floorNow = setFloorVariant({ [key]: b.dataset[key] }); updateLabels(); }; });
  }

  slider('#lineSlider', 'lineScale', 0.60, 1.50, 1);
  slider('#worldOutlineSlider', 'worldOutline', 0, 1, 100);
  slider('#tintSlider', 'tintStrength', 0, 1, 100);
  slider('#proxySlider', 'proxyStrength', 0, 1, 100);
  slider('#shsizeSlider', 'shsize', SHSIZE.min, SHSIZE.max, 100, true); // the ground bake depends on it
  slider('#shfloorSlider', 'shfloor', SHFADE.min, SHFADE.max, 100);
  slider('#shfadekSlider', 'shfadek', SHFADE.min, SHFADE.max, 100);
  slider('#sunfloorSlider', 'sunfloor', SHFADE.min, SHFADE.max, 100);
  slider('#sunfadekSlider', 'sunfadek', SHFADE.min, SHFADE.max, 100);

  on('#normalMapBtn', flip('normalMapOn'));
  for (const key of Object.keys(AA_PARAMS)) all(`[data-${key}]`).forEach(b => { b.onclick = () => { state[key] = b.dataset[key]; updateLabels(); }; });
  on('#hierBtn', flip('hierarchyOn'));
  on('#lightsBtn', flip('localLightsOn'), true);
  on('#proxyBtn', flip('proxyOn'));
  on('#rimBtn', flip('rimOn'));
  on('#specBtn', flip('specOn'));
  on('#termBtn', flip('termOn'));
  on('#particlesBtn', () => { state.particlesOn = !state.particlesOn; particles.setVisible(state.particlesOn); });
  on('#cadenceBtn', flip('cadence12'));
  on('#yawBtn', () => setYawShift(sim, state, 'yawshift', state.yawshift ? 0 : YAW_SHIFT_ON));
  on('#yawTopBtn', () => setYawShift(sim, state, 'yawtop', state.yawtop ? 0 : YAW_SHIFT_ON));
  on('#guardianBtn', () => { state.showGuardian = !state.showGuardian; actors.setGuardianVisible(state.showGuardian); }, true);
  on('#autoBtn', () => { state.autoPatrol = !state.autoPatrol; if (state.autoPatrol) sim.targetX = sim.targetZ = null; });
  on('#refCompareBtn', () => refOverlay.classList.toggle('open'));
  on('#refOvClose', () => refOverlay.classList.remove('open'));
  $('#spellBtn').onclick = () => triggerSpell(0);
  $('#dockToggle').onclick = () => dock.classList.toggle('open');
  $('#dockClose').onclick = () => dock.classList.remove('open');
  $('#refPreview').onclick = () => refDialog.showModal();
  $('#refDialogClose').onclick = () => refDialog.close();
  refDialog.onclick = e => { if (e.target === refDialog) refDialog.close(); };

  $('#phoneBtn').onclick = () => {
    const mobile = stageWrap.classList.toggle('phone-frame');
    $('#phoneBtn').classList.toggle('active-toggle', mobile);
    $('#phoneBtn').textContent = mobile ? 'Tela PC' : 'Celular 390px';
    state.zoom = clampZoom(state.zoom, stageWrap); // the phone frame has a higher minimum zoom
    updateLabels();
  };
  $('#exportBtn').onclick = async () => {
    const msg = `Study #2 Phase 2 Toon | preset=${state.preset} actor=${state.actorMode} stage=${state.stageMode} normalMap=${state.normalMapOn} bands=${state.bands} outline=${state.outlineMode} line=${state.lineScale.toFixed(2)}px world=${Math.round(state.worldOutline * 100)}% tint=${Math.round(state.tintStrength * 100)}% aa=${state.aa} yaw=${state.yawshift}/${state.yawtop} hier=${state.hierarchyOn} lights=${state.localLightsOn} vfx=${state.vfxMode} shadow=${Object.keys(SHADOW_PARAMS).map(k => state[k]).join('/')} | ${$('#telemetry').textContent}`;
    try { await navigator.clipboard.writeText(msg); $('#exportBtn').textContent = 'Copiado!'; setTimeout(() => { $('#exportBtn').textContent = 'Copiar veredito'; }, 1400); }
    catch { prompt('Copiar telemetria:', msg); }
  };
  window.addEventListener('keydown', e => {
    if (!e.repeat && e.code === 'KeyF') triggerSpell(0);
  });

  return { applyPreset, updateLabels, openDock: () => dock.classList.add('open') };
}

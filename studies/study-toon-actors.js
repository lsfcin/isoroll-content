// Phase 2 GLB articulated anime/heroic actors + Sentinel 2nd-asset + v2 primitive fallback, posed per frame.
import * as THREE from './vendor/index.js';
import { loadToonGlbs } from './toon-glb.js';
import { buildV2Hero, buildV2Sentinel } from './toon-primitives.js';

export function createToonActors(scene, heroMat, sentinelMat, hullMat, pipeline = null, onLoaded = null) {
  const heroRoot = new THREE.Group();
  scene.add(heroRoot);

  // --- V2 Primitive Hero ("Astra") ---
  const { v2Hero, hips, head, capePivot, legs, arms } = buildV2Hero(heroRoot, heroMat, hullMat);

  // --- V2 Primitive Sentinel ---
  const { sentinelRoot, v2Sent, baseSX, baseSZ } = buildV2Sentinel(scene, sentinelMat, hullMat);

  // --- Phase 2 GLB Actors ---
  let actorMode = 'glb';
  let heroPreset = 'orbitals';
  const glb = { heroes: {}, heroMats: [], sentMats: [], sent: null };

  function syncVisibility() {
    const useGlb = actorMode === 'glb';
    const activeHero = glb.heroes[heroPreset];
    const glbHeroReady = Boolean(useGlb && activeHero);
    v2Hero.visible = !glbHeroReady;
    for (const [k, entry] of Object.entries(glb.heroes)) {
      entry.root.visible = useGlb && k === heroPreset;
    }
    const glbSentReady = Boolean(useGlb && glb.sent);
    v2Sent.visible = !glbSentReady;
    if (glb.sent) glb.sent.root.visible = glbSentReady;
  }

  if (pipeline) {
    loadToonGlbs({
      pipeline, hullMat, heroRoot, sentinelRoot, state: glb,
      onReady: () => { syncVisibility(); onLoaded?.(); }
    });
  }

  syncVisibility();

  function updateActors(x, y, z, heading, gait, weight, timeStepped, spellP, recoil = 0) {
    heroRoot.position.set(x, y, z);
    heroRoot.rotation.y = heading;
    const stride = Math.sin(gait) * weight;
    const bounce = Math.abs(Math.cos(gait)) * 0.032 * weight;

    // Update v2 hero
    hips.position.y = 0.56 + bounce + Math.sin(timeStepped * 2.4) * 0.012 * (1 - weight);
    legs[0].rotation.x = stride * 0.52;
    legs[1].rotation.x = -stride * 0.52;
    arms[0].rotation.x = -stride * 0.44;
    arms[1].rotation.x = spellP > 0 ? -1.55 * Math.sin(Math.min(1, spellP * 2.2) * Math.PI) : stride * 0.44;
    capePivot.rotation.x = 0.20 * weight + Math.sin(timeStepped * 4.5) * 0.06;
    head.rotation.y = Math.sin(timeStepped * 1.4) * 0.08;

    // Update active GLB hero
    const gh = glb.heroes[heroPreset];
    if (gh && gh.root.visible) {
      const p = gh.parts;
      const legAmp = heroPreset === 'frieren' ? 0.32 : heroPreset === 'hades' ? 0.38 : 0.44;
      if (p.Hips) p.Hips.position.y = bounce + Math.sin(timeStepped * 2.4) * 0.01 * (1 - weight);
      if (p.LegL) p.LegL.rotation.x = stride * legAmp;
      if (p.LegR) p.LegR.rotation.x = -stride * legAmp;
      if (p.ArmL) {
        p.ArmL.rotation.z = 0;
        p.ArmL.rotation.x = -stride * 0.36;
      }
      if (p.ArmR) {
        p.ArmR.rotation.z = 0;
        p.ArmR.rotation.x = spellP > 0 ? -1.35 * Math.sin(Math.min(1, spellP * 2.2) * Math.PI) : stride * 0.36;
      }
      if (p.Cape) p.Cape.rotation.x = 0.14 * weight + Math.sin(timeStepped * 4.5) * 0.04;
      if (p.Head) p.Head.rotation.y = Math.sin(timeStepped * 1.4) * 0.07;
    }

    const dx = baseSX - x, dz = baseSZ - z;
    const len = Math.hypot(dx, dz) || 1;
    sentinelRoot.position.set(
      baseSX + (dx / len) * recoil * 0.26,
      0.06 + Math.sin(timeStepped * 2.2) * 0.04,
      baseSZ + (dz / len) * recoil * 0.26
    );
    sentinelRoot.rotation.y = Math.atan2(x - baseSX, z - baseSZ) * 0.45 + 0.35;
    sentinelRoot.rotation.z = Math.sin(timeStepped * 1.2) * 0.03 - recoil * 0.14;
    if (glb.sent && glb.sent.parts.ArmR) {
      glb.sent.parts.ArmR.rotation.x = Math.sin(timeStepped * 2.0) * 0.10;
      glb.sent.parts.ArmL.rotation.x = -Math.sin(timeStepped * 2.0) * 0.10;
    }
  }

  return {
    updateActors,
    getSentinelPos: () => sentinelRoot.position,
    getRoots: () => [heroRoot, sentinelRoot],
    setGuardianVisible(v) { sentinelRoot.visible = v; },
    setActorMode(mode) { actorMode = mode === 'v2' ? 'v2' : 'glb'; syncVisibility(); },
    setHeroPreset(key) { heroPreset = key; syncVisibility(); },
    setHitFlash(v) {
      sentinelMat.uniforms.uHitFlash.value = v;
      for (const m of glb.sentMats) m.uniforms.uHitFlash.value = v;
    }
  };
}

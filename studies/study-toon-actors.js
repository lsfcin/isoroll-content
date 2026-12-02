// Articulated GLB heroes and Sentinel, posed per frame.
import * as THREE from './vendor/index.js';
import { loadToonGlbs } from './toon-glb.js';

export function poseHeroParts(parts, preset, gait, weight, timeStepped, spellP = 0) {
  if (!parts) return;
  const stride = Math.sin(gait) * weight;
  const bounce = Math.abs(Math.cos(gait)) * 0.032 * weight;
  const legAmp = preset === 'frieren' ? 0.32 : preset === 'hades' ? 0.38 : 0.44;
  if (parts.Hips) parts.Hips.position.y = bounce + Math.sin(timeStepped * 2.4) * 0.01 * (1 - weight);
  if (parts.LegL) parts.LegL.rotation.x = stride * legAmp;
  if (parts.LegR) parts.LegR.rotation.x = -stride * legAmp;
  if (parts.ArmL) {
    parts.ArmL.rotation.z = 0;
    parts.ArmL.rotation.x = -stride * 0.36;
  }
  if (parts.ArmR) {
    parts.ArmR.rotation.z = 0;
    parts.ArmR.rotation.x = spellP > 0 ? -1.35 * Math.sin(Math.min(1, spellP * 2.2) * Math.PI) : stride * 0.36;
  }
  if (parts.Cape) parts.Cape.rotation.x = 0.14 * weight + Math.sin(timeStepped * 4.5) * 0.04;
  if (parts.Head) parts.Head.rotation.y = Math.sin(timeStepped * 1.4) * 0.07;
}

export function poseSentinelParts(parts, timeStepped) {
  if (!parts) return;
  if (parts.ArmR) parts.ArmR.rotation.x = Math.sin(timeStepped * 2.0) * 0.10;
  if (parts.ArmL) parts.ArmL.rotation.x = -Math.sin(timeStepped * 2.0) * 0.10;
}

export function createToonActors(scene, pipeline, onLoaded = null) {
  const heroRoot = new THREE.Group();
  scene.add(heroRoot);

  const sentinelRoot = new THREE.Group();
  const baseSX = -1.45, baseSZ = 0.35;
  sentinelRoot.position.set(baseSX, 0.16, baseSZ);
  sentinelRoot.rotation.y = 0.62;
  scene.add(sentinelRoot);

  let heroPreset = 'orbitals';
  const glb = { heroes: {}, sentMats: [], sent: null };

  function syncVisibility() {
    for (const [k, entry] of Object.entries(glb.heroes)) {
      entry.root.visible = k === heroPreset;
    }
  }

  loadToonGlbs({
    pipeline, heroRoot, sentinelRoot, state: glb,
    onReady: () => { syncVisibility(); onLoaded?.(); }
  });

  function updateActors(x, y, z, heading, gait, weight, timeStepped, spellP, recoil = 0) {
    heroRoot.position.set(x, y, z);
    heroRoot.rotation.y = heading;

    poseHeroParts(glb.heroes[heroPreset]?.parts, heroPreset, gait, weight, timeStepped, spellP);

    const dx = baseSX - x, dz = baseSZ - z;
    const len = Math.hypot(dx, dz) || 1;
    sentinelRoot.position.set(
      baseSX + (dx / len) * recoil * 0.26,
      0.06 + Math.sin(timeStepped * 2.2) * 0.04,
      baseSZ + (dz / len) * recoil * 0.26
    );
    sentinelRoot.rotation.y = Math.atan2(x - baseSX, z - baseSZ) * 0.45 + 0.35;
    sentinelRoot.rotation.z = Math.sin(timeStepped * 1.2) * 0.03 - recoil * 0.14;
    poseSentinelParts(glb.sent, timeStepped);
  }

  return {
    updateActors,
    getSentinelPos: () => sentinelRoot.position,
    getRoots: () => [heroRoot, sentinelRoot],
    getTemplates: (preset = heroPreset) => ({
      hero: glb.heroes[preset]?.root ?? null,
      sentinel: glb.sent ? sentinelRoot.children[0] ?? null : null
    }),
    setGuardianVisible(v) { sentinelRoot.visible = v; },
    setHeroPreset(key) { heroPreset = key; syncVisibility(); },
    setHitFlash(v) {
      for (const m of glb.sentMats) m.uniforms.uHitFlash.value = v;
    }
  };
}

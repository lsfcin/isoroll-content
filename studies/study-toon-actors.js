// Phase 2 GLB articulated anime/heroic actors + Sentinel 2nd-asset + v2 primitive fallback + 60fps cel/Hades VFX.
import * as THREE from './vendor/three.module.min.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { buildToonMesh } from './study-toon-scene.js';
import { PALETTES } from './study-toon-shaders.js';

function prepGlbHierarchy(gltfScene, pipeline, hullMat, isSentinel, matList) {
  const parts = {};
  const ID_MAP = isSentinel
    ? { Torso: 160, Head: 161, ArmL: 162, ArmR: 163, LegL: 164, LegR: 165 }
    : { Torso: 130, Head: 132, LegL: 135, LegR: 136, ArmL: 137, ArmR: 138, Cape: 134, Gear: 139 };

  const matCache = new Map();
  const meshes = [];

  gltfScene.traverse(o => {
    for (const key of Object.keys(ID_MAP).concat(['Hips'])) {
      if (o.name === key || o.name.startsWith(key + '.')) {
        if (!parts[key]) parts[key] = o;
      }
    }
    if (o.isMesh) meshes.push(o);
  });

  for (const o of meshes) {
    const geo = o.geometry;
    const count = geo.attributes.position.count;
    if (!geo.attributes.color) {
      const col = new Float32Array(count * 3);
      col.fill(1.0);
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    }
    if (!geo.attributes.aProxyNormal && geo.attributes.normal) {
      geo.setAttribute('aProxyNormal', geo.attributes.normal.clone());
    }
    if (!geo.attributes.aSmoothNormal && geo.attributes.normal) {
      geo.setAttribute('aSmoothNormal', geo.attributes.normal.clone());
    }
    if (!geo.attributes.aAo) {
      const ao = new Float32Array(count);
      ao.fill(1.0);
      geo.setAttribute('aAo', new THREE.BufferAttribute(ao, 1));
    }
    if (!geo.attributes.aSpecMask) {
      const sp = new Float32Array(count);
      const isHeadPart = o.name === 'Head' || o.name.startsWith('Head.');
      sp.fill(isHeadPart ? 0.0 : isSentinel ? 0.55 : 0.25);
      geo.setAttribute('aSpecMask', new THREE.BufferAttribute(sp, 1));
    }
    if (!geo.attributes.aEmissive) {
      const em = new Float32Array(count);
      geo.setAttribute('aEmissive', new THREE.BufferAttribute(em, 1));
    }

    let objId = isSentinel ? 160 : 130;
    let isHead = false;
    for (const [k, id] of Object.entries(ID_MAP)) {
      if (o.name === k || o.name.startsWith(k + '.')) {
        objId = id;
        if (k === 'Head') isHead = true;
        break;
      }
    }
    o.userData.objId = objId;
    o.userData.noShadow = false;

    const tex = o.material?.map || null;
    const cacheKey = `${tex ? tex.uuid : 'notex'}_${isHead ? 1 : 0}`;
    let mat = matCache.get(cacheKey);
    if (!mat) {
      mat = pipeline.createSurfaceMaterial({
        isActor: true,
        map: tex,
        alphaCutout: true,
        faceLift: isHead && !isSentinel ? 0.80 : 0.0
      });
      matCache.set(cacheKey, mat);
      matList.push(mat);
    }
    o.material = mat;

    if (hullMat) {
      const hull = new THREE.Mesh(geo, hullMat);
      hull.userData.isHull = true;
      hull.userData.noShadow = true;
      hull.userData.noOutline = true;
      hull.visible = false;
      o.add(hull);
    }
  }

  return parts;
}

export function createToonActors(scene, heroMat, sentinelMat, hullMat, pipeline = null, onLoaded = null) {
  const heroRoot = new THREE.Group();
  scene.add(heroRoot);

  // --- V2 Primitive Hero ("Astra") ---
  const v2Hero = new THREE.Group();
  heroRoot.add(v2Hero);
  const hips = new THREE.Group();
  hips.position.set(0, 0.56, 0);
  v2Hero.add(hips);

  hips.add(buildToonMesh(heroMat, hullMat, 130, ({ cyl, box, cone }) => {
    cyl(0.14, 0.18, 0.36, 12, 0, 0.20, 0, '#273a69', { aoBot: 0.95, aoTop: 1.0, specMask: 0.2 });
    cyl(0.18, 0.28, 0.20, 12, 0, 0.02, 0, '#f5e8cf', { aoBot: 0.95, aoTop: 1.0 });
    cyl(0.18, 0.19, 0.06, 12, 0, 0.10, 0, '#f2c14e', { aoBot: 1.0, aoTop: 1.0, specMask: 0.85 });
    box(0.08, 0.06, 0.04, 0, 0.10, 0.18, '#ffd978', { aoBot: 1.0, aoTop: 1.0, specMask: 0.95 });
    cone(0.11, 0.18, 8, 0, 0.33, 0.09, '#f5e8cf', { rx: 0.25, aoBot: 1.0, aoTop: 1.0 });
  }));

  hips.add(buildToonMesh(heroMat, hullMat, 131, ({ cyl, sphere }) => {
    cyl(0.20, 0.23, 0.13, 14, 0, 0.40, 0.01, '#e0445c', { aoBot: 0.95, aoTop: 1.0 });
    sphere(0.06, 1, 1, 0.8, 0.12, 0.38, 0.17, '#ffd978', { aoBot: 1.0, aoTop: 1.0, specMask: 0.9 });
  }));

  const head = new THREE.Group();
  head.position.set(0, 0.56, 0.02);
  hips.add(head);

  const facePc = [0, 0.09, 0];
  head.add(buildToonMesh(heroMat, hullMat, 132, ({ sphere, box }) => {
    const faceOpts = { proxyMode: 'sphere', proxyCenter: facePc, proxyBlend: 0.88, aoBot: 1.0, aoTop: 1.0 };
    sphere(0.195, 1.0, 1.04, 0.96, 0, 0.09, 0.01, '#fad3ba', faceOpts);
    for (const sx of [-1, 1]) {
      sphere(0.038, 0.85, 1.32, 0.45, sx * 0.072, 0.088, 0.184, '#1b1a36', { ...faceOpts, specMask: 0.65 });
      sphere(0.015, 0.9, 1.1, 0.5, sx * 0.064, 0.110, 0.198, '#ffffff', { ...faceOpts, emissive: 1.0 });
      box(0.058, 0.014, 0.018, sx * 0.072, 0.148, 0.178, '#1b2b4a', { ...faceOpts, rz: sx * -0.14 });
      sphere(0.025, 1.3, 0.65, 0.4, sx * 0.105, 0.048, 0.172, '#f28d82', faceOpts);
    }
  }));

  head.add(buildToonMesh(heroMat, hullMat, 133, ({ sphere, cone }) => {
    const hairOpts = { proxyMode: 'sphere', proxyCenter: facePc, proxyBlend: 0.82, aoBot: 1.0, aoTop: 1.0, specMask: 0.92 };
    sphere(0.205, 1.06, 1.02, 1.02, 0, 0.148, -0.068, '#2da2b8', hairOpts);
    cone(0.075, 0.18, 8, -0.085, 0.215, 0.125, '#3cc0d6', { ...hairOpts, rx: 2.38, rz: 0.34 });
    cone(0.070, 0.17, 8, 0.075, 0.220, 0.130, '#2da2b8', { ...hairOpts, rx: 2.35, rz: -0.30 });
    cone(0.055, 0.25, 8, -0.178, 0.07, 0.055, '#268ca1', { ...hairOpts, rx: 2.95, rz: 0.18 });
    cone(0.055, 0.25, 8, 0.178, 0.07, 0.055, '#268ca1', { ...hairOpts, rx: 2.95, rz: -0.18 });
    sphere(0.068, 1, 1, 1, 0, 0.19, -0.23, '#ffd978', { ...hairOpts, specMask: 0.95 });
    cone(0.098, 0.38, 10, 0, 0.05, -0.32, '#2da2b8', { ...hairOpts, rx: -2.42 });
  }));

  const capePivot = new THREE.Group();
  capePivot.position.set(0, 0.40, -0.11);
  hips.add(capePivot);
  capePivot.add(buildToonMesh(heroMat, hullMat, 134, ({ cyl }) => {
    cyl(0.18, 0.34, 0.62, 10, 0, -0.28, -0.07, '#c73652', { rx: 0.22, aoBot: 0.95, aoTop: 1.0 });
  }));

  const legs = [-1, 1].map((s, idx) => {
    const p = new THREE.Group();
    p.position.set(s * 0.095, -0.02, 0);
    hips.add(p);
    p.add(buildToonMesh(heroMat, hullMat, 135 + idx, ({ cyl, sphere }) => {
      cyl(0.068, 0.055, 0.42, 10, 0, -0.21, 0, '#2c2942', { aoBot: 0.95, aoTop: 1.0 });
      cyl(0.072, 0.062, 0.16, 10, 0, -0.35, 0.01, '#4f3542', { aoBot: 0.95, aoTop: 1.0 });
      sphere(0.072, 1.0, 0.68, 1.42, 0, -0.45, 0.04, '#4f3542', { aoBot: 1.0, aoTop: 1.0 });
    }));
    return p;
  });

  const arms = [-1, 1].map((s, idx) => {
    const p = new THREE.Group();
    p.position.set(s * 0.21, 0.34, 0);
    hips.add(p);
    p.add(buildToonMesh(heroMat, hullMat, 137 + idx, ({ cyl, sphere }) => {
      sphere(0.082, 1, 1, 1, 0, -0.02, 0, '#e0445c', { aoBot: 1.0, aoTop: 1.0 });
      cyl(0.052, 0.044, 0.28, 8, 0, -0.17, 0.02, '#f5e8cf', { aoBot: 0.95, aoTop: 1.0 });
      sphere(0.048, 1, 1, 1, 0, -0.33, 0.03, '#fad1b8', { aoBot: 1.0, aoTop: 1.0 });
    }));
    return p;
  });

  arms[1].add(buildToonMesh(heroMat, hullMat, 139, ({ cyl, octa }) => {
    cyl(0.024, 0.020, 1.18, 8, 0.03, -0.14, 0.10, '#5e3b38', { rx: 0.18, aoBot: 1.0, aoTop: 1.0 });
    octa(0.088, 0.9, 1.35, 0.9, 0.03, 0.48, 0.20, '#85f7ff', { emissive: 1.0, specMask: 1.0 });
  }));

  // --- V2 Primitive Sentinel ---
  const sentinelRoot = new THREE.Group();
  const baseSX = -1.45, baseSZ = 0.35;
  sentinelRoot.position.set(baseSX, 0.16, baseSZ);
  sentinelRoot.rotation.y = 0.62;
  scene.add(sentinelRoot);

  const v2Sent = new THREE.Group();
  sentinelRoot.add(v2Sent);
  v2Sent.add(buildToonMesh(sentinelMat, hullMat, 160, ({ box, cone }) => {
    box(0.54, 0.56, 0.40, 0, 0.66, 0, '#3e4a69', { aoBot: 0.95, aoTop: 1.0, specMask: 0.5 });
    box(0.30, 0.24, 0.28, 0, 1.06, 0.02, '#536287', { aoBot: 1.0, aoTop: 1.0, specMask: 0.6 });
    cone(0.055, 0.22, 6, -0.14, 1.24, 0.02, '#f2c14e', { rz: 0.32, specMask: 0.95 });
    cone(0.055, 0.22, 6, 0.14, 1.24, 0.02, '#f2c14e', { rz: -0.32, specMask: 0.95 });
  }));
  v2Sent.add(buildToonMesh(sentinelMat, hullMat, 161, ({ box }) => {
    for (const s of [-1, 1]) {
      box(0.24, 0.26, 0.28, s * 0.44, 0.80, 0, '#c73652', { rz: s * -0.18, aoBot: 1.0, aoTop: 1.0, specMask: 0.4 });
      box(0.16, 0.38, 0.18, s * 0.44, 0.42, 0.06, '#303a54', { aoBot: 0.95, aoTop: 1.0 });
      box(0.18, 0.32, 0.20, s * 0.16, 0.14, 0, '#272f45', { aoBot: 0.95, aoTop: 1.0 });
    }
  }));
  v2Sent.add(buildToonMesh(sentinelMat, hullMat, 162, ({ box, octa }) => {
    box(0.08, 0.04, 0.04, -0.07, 1.06, 0.17, '#ffcb47', { emissive: 1.0 });
    box(0.08, 0.04, 0.04, 0.07, 1.06, 0.17, '#ffcb47', { emissive: 1.0 });
    octa(0.10, 1, 1.3, 0.6, 0, 0.68, 0.22, '#5effc7', { emissive: 1.0 });
  }));

  // --- Phase 2 GLB Actors ---
  let actorMode = 'glb';
  let heroPreset = 'orbitals';
  const glbHeroes = {};
  const glbHeroMats = [];
  const glbSentMats = [];
  let glbSent = null;

  function syncVisibility() {
    const useGlb = actorMode === 'glb';
    const activeHero = glbHeroes[heroPreset];
    const glbHeroReady = Boolean(useGlb && activeHero);
    v2Hero.visible = !glbHeroReady;
    for (const [k, entry] of Object.entries(glbHeroes)) {
      entry.root.visible = useGlb && k === heroPreset;
    }
    const glbSentReady = Boolean(useGlb && glbSent);
    v2Sent.visible = !glbSentReady;
    if (glbSent) glbSent.root.visible = glbSentReady;
  }

  if (pipeline) {
    const loader = new GLTFLoader();
    for (const key of ['orbitals', 'frieren', 'hades']) {
      loader.load(`study-toon-assets/char-${key}.glb`, gltf => {
        const root = new THREE.Group();
        root.add(gltf.scene);
        const parts = prepGlbHierarchy(gltf.scene, pipeline, hullMat, false, glbHeroMats);
        heroRoot.add(root);
        glbHeroes[key] = { root, parts };
        syncVisibility();
        onLoaded?.();
      });
    }
    loader.load('study-toon-assets/char-sentinel.glb', gltf => {
      const root = new THREE.Group();
      root.add(gltf.scene);
      const parts = prepGlbHierarchy(gltf.scene, pipeline, hullMat, true, glbSentMats);
      sentinelRoot.add(root);
      glbSent = { root, parts };
      syncVisibility();
      onLoaded?.();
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
    const gh = glbHeroes[heroPreset];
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
    if (glbSent && glbSent.parts.ArmR) {
      glbSent.parts.ArmR.rotation.x = Math.sin(timeStepped * 2.0) * 0.10;
      glbSent.parts.ArmL.rotation.x = -Math.sin(timeStepped * 2.0) * 0.10;
    }
  }

  return {
    updateActors,
    getSentinelPos: () => sentinelRoot.position,
    setGuardianVisible(v) { sentinelRoot.visible = v; },
    setActorMode(mode) { actorMode = mode === 'v2' ? 'v2' : 'glb'; syncVisibility(); },
    setHeroPreset(key) { heroPreset = key; syncVisibility(); },
    setHitFlash(v) {
      sentinelMat.uniforms.uHitFlash.value = v;
      for (const m of glbSentMats) m.uniforms.uHitFlash.value = v;
    }
  };
}

// Simplified 60fps ShaderMaterial VFX: clean polar cel crescent slash + optional Hades 5-step hit-juice
export function createToonVfx(scene) {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);

  const vert = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
  const slashFrag = `
    precision highp float;
    uniform float uP;
    uniform float uHades;
    uniform vec3 uCore;
    uniform vec3 uAccent;
    uniform vec3 uInk;
    varying vec2 vUv;
    void main() {
      float head = min(1.0, uP * 2.1);
      float tail = max(0.0, uP * 1.45 - 0.35);
      float sweep = smoothstep(tail, tail + 0.14, vUv.x) * smoothstep(head + 0.06, head - 0.06, vUv.x);
      float arch = sin(vUv.x * 3.14159);
      float wOut = mix(0.32, 0.44, uHades);
      float wIn = mix(0.15, 0.24, uHades);
      float band = step(abs(vUv.y - 0.52), wOut * arch * sweep);
      float inner = step(abs(vUv.y - 0.52), wIn * arch * sweep);
      float rim = step(abs(vUv.y - 0.52), (wOut + 0.07) * arch * sweep) - band;
      if (band + rim < 0.5) discard;
      vec3 col = mix(uAccent, uCore, inner);
      col = mix(col, uInk, rim * (1.0 - uHades * 0.45));
      gl_FragColor = vec4(col, 1.0);
    }
  `;

  const slashMat = new THREE.ShaderMaterial({
    uniforms: {
      uP: { value: 0 }, uHades: { value: 0 },
      uCore: { value: new THREE.Color(PALETTES.orbitals.vfxCore) },
      uAccent: { value: new THREE.Color(PALETTES.orbitals.vfxAccent) },
      uInk: { value: new THREE.Color(PALETTES.orbitals.ink) }
    },
    vertexShader: vert, fragmentShader: slashFrag, side: THREE.DoubleSide, depthWrite: false, toneMapped: false
  });

  const arcGeo = (() => {
    const segs = 32, rIn = 0.42, rOut = 1.56, a0 = -Math.PI * 0.55, a1 = Math.PI * 0.55;
    const pos = [], uvs = [], idx = [];
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const a = a0 + (a1 - a0) * u;
      const sx = Math.sin(a), cz = Math.cos(a);
      pos.push(sx * rIn, 0, cz * rIn, sx * rOut, 0, cz * rOut);
      uvs.push(u, 0, u, 1);
      if (i < segs) {
        const b = i * 2;
        idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx);
    return g;
  })();
  const slash = new THREE.Mesh(arcGeo, slashMat);
  slash.position.y = 0.72;
  slash.userData.noOutline = true;
  slash.userData.noShadow = true;
  root.add(slash);

  return {
    setPalette(key) {
      const p = PALETTES[key] || PALETTES.orbitals;
      slashMat.uniforms.uCore.value.set(p.vfxCore);
      slashMat.uniforms.uAccent.value.set(p.vfxAccent);
      slashMat.uniforms.uInk.value.set(p.ink);
    },
    update(active, progress, mode, x, y, z, heading) {
      root.visible = active;
      if (!active) return { hitFlash: 0, hitstopActive: false, shakeX: 0, shakeY: 0, recoil: 0 };

      const isHades = mode === 'hades';
      root.position.set(x, y, z);
      root.rotation.y = heading;
      slashMat.uniforms.uP.value = progress;
      slashMat.uniforms.uHades.value = isHades ? 1.0 : 0.0;
      slash.visible = progress < 0.72;
      slash.scale.setScalar(isHades ? 1.18 : 1.0);

      if (!isHades) return { hitFlash: 0, hitstopActive: false, shakeX: 0, shakeY: 0, recoil: 0 };

      const hitstopActive = progress > 0.14 && progress < 0.22;
      const hitFlash = progress > 0.14 && progress < 0.34 ? Math.max(0, 1.0 - (progress - 0.14) / 0.20) : 0;
      const shakeAmp = progress > 0.14 && progress < 0.40 ? (1.0 - (progress - 0.14) / 0.26) * 0.09 : 0;
      const shakeX = Math.sin(progress * 95.0) * shakeAmp;
      const shakeY = Math.cos(progress * 112.0) * shakeAmp * 0.7;
      const recoil = progress > 0.18 && progress < 0.65 ? Math.sin(((progress - 0.18) / 0.47) * Math.PI) : 0;
      return { hitFlash, hitstopActive, shakeX, shakeY, recoil };
    }
  };
}

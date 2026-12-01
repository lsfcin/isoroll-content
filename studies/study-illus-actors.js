// Articulated 0-UV Traveler hero, 2nd-asset Stone Guardian proof, and 60fps graphic ink-rimmed spell VFX.
import * as THREE from './vendor/three.module.min.js';
import { buildPartMesh } from './study-illus-scene.js';
import { PALETTES } from './study-illus-shaders.js';

const TAU = Math.PI * 2;

export function createIllustrativeActors(scene, actorMat) {
  const heroRoot = new THREE.Group();
  scene.add(heroRoot);

  // Traveler parts with distinct Object-IDs (130..149) for crisp internal ink contours
  const hips = new THREE.Group(); hips.position.set(0, 0.56, 0); heroRoot.add(hips);
  const torso = buildPartMesh(actorMat, 130, ({ cyl, box }) => {
    cyl(0.16, 0.21, 0.44, 12, 0, 0.20, 0, '#2c4f5c', 0.60, 1.0);
    cyl(0.20, 0.20, 0.07, 12, 0, 0.08, 0, '#5a3a30', 0.65, 1.0);
    box(0.08, 0.06, 0.04, 0, 0.08, 0.19, '#e6bd6c', 0.85, 1.0);
  });
  hips.add(torso);

  const scarf = buildPartMesh(actorMat, 131, ({ cyl, sphere }) => {
    cyl(0.21, 0.18, 0.13, 14, 0, 0.44, 0.01, '#d9534f', 0.72, 1.0);
    sphere(0.05, 1, 1, 0.7, 0.11, 0.43, 0.17, '#e6bd6c', 0.85, 1.0);
  });
  hips.add(scarf);

  const head = new THREE.Group(); head.position.set(0, 0.58, 0.02); hips.add(head);
  head.add(buildPartMesh(actorMat, 132, ({ sphere }) => {
    sphere(0.15, 1.0, 1.06, 0.96, 0, 0.04, 0.02, '#c88762', 0.78, 1.0);
  }));
  head.add(buildPartMesh(actorMat, 133, ({ sphere, cyl }) => {
    sphere(0.19, 1.02, 1.04, 1.06, 0, 0.08, -0.04, '#e69d3e', 0.70, 1.0);
    cyl(0.04, 0.12, 0.22, 10, 0, 0.14, -0.19, '#e69d3e', 0.68, 1.0, -0.85, 0);
  }));

  const capePivot = new THREE.Group(); capePivot.position.set(0, 0.42, -0.10); hips.add(capePivot);
  capePivot.add(buildPartMesh(actorMat, 134, ({ cyl }) => {
    cyl(0.18, 0.31, 0.64, 12, 0, -0.30, -0.08, '#963652', 0.58, 1.0, 0.20, 0);
  }));

  const legs = [-1, 1].map((s, idx) => {
    const p = new THREE.Group(); p.position.set(s * 0.10, -0.02, 0); hips.add(p);
    p.add(buildPartMesh(actorMat, 135 + idx, ({ cyl, sphere }) => {
      cyl(0.075, 0.06, 0.44, 10, 0, -0.22, 0, '#44353c', 0.55, 1.0);
      sphere(0.075, 1.0, 0.72, 1.45, 0, -0.45, 0.04, '#5a3a30', 0.52, 1.0);
    }));
    return p;
  });

  const arms = [-1, 1].map((s, idx) => {
    const p = new THREE.Group(); p.position.set(s * 0.22, 0.36, 0); hips.add(p);
    p.add(buildPartMesh(actorMat, 137 + idx, ({ cyl, sphere }) => {
      sphere(0.08, 1, 1, 1, 0, -0.02, 0, '#963652', 0.75, 1.0);
      cyl(0.055, 0.048, 0.30, 8, 0, -0.18, 0.02, '#2c4f5c', 0.68, 1.0);
      sphere(0.05, 1, 1, 1, 0, -0.34, 0.03, '#c88762', 0.80, 1.0);
    }));
    return p;
  });

  arms[1].add(buildPartMesh(actorMat, 139, ({ cyl, sphere }) => {
    cyl(0.024, 0.02, 1.15, 8, 0.03, -0.15, 0.09, '#5e3d32', 0.70, 1.0, 0.18, 0);
    sphere(0.065, 1, 1.3, 1, 0.03, 0.42, 0.18, '#ffe08c', 0.90, 1.0);
  }));

  // 2nd Asset Proof (< 25 lines): 0-UV Monolith Guardian with discrete Object-IDs
  const guardian = new THREE.Group();
  guardian.position.set(-1.35, 0, -0.15);
  guardian.rotation.y = 0.55;
  scene.add(guardian);
  guardian.add(buildPartMesh(actorMat, 160, ({ box }) => {
    box(0.56, 0.62, 0.42, 0, 0.66, 0, '#62797c', 0.64, 1.0);
    box(0.32, 0.22, 0.28, 0, 1.08, 0.03, '#8da09d', 0.75, 1.0);
  }));
  guardian.add(buildPartMesh(actorMat, 161, ({ box }) => {
    for (const s of [-1, 1]) {
      box(0.22, 0.32, 0.24, s * 0.42, 0.76, 0, '#c85e4b', 0.74, 1.0);
      box(0.18, 0.44, 0.20, s * 0.42, 0.42, 0.04, '#506468', 0.62, 1.0);
      box(0.20, 0.36, 0.22, s * 0.16, 0.18, 0, '#45575b', 0.50, 1.0);
    }
  }));
  guardian.add(buildPartMesh(actorMat, 162, ({ box }) => {
    box(0.08, 0.04, 0.04, -0.07, 1.09, 0.18, '#f7d572', 1.0, 1.0);
    box(0.08, 0.04, 0.04, 0.07, 1.09, 0.18, '#f7d572', 1.0, 1.0);
  }));

  function updateActors(x, y, z, heading, gait, weight, timeStepped, spellP) {
    heroRoot.position.set(x, y, z);
    heroRoot.rotation.y = heading;
    const stride = Math.sin(gait) * weight;
    const bounce = Math.abs(Math.cos(gait)) * 0.03 * weight;
    hips.position.y = 0.56 + bounce + Math.sin(timeStepped * 2.2) * 0.012 * (1 - weight);
    legs[0].rotation.x = stride * 0.52;
    legs[1].rotation.x = -stride * 0.52;
    arms[0].rotation.x = -stride * 0.44;
    arms[1].rotation.x = spellP > 0 ? -1.45 * Math.sin(Math.min(1, spellP * 2.2) * Math.PI) : stride * 0.44;
    capePivot.rotation.x = 0.18 * weight + Math.sin(timeStepped * 4.5) * 0.05;
    head.rotation.y = Math.sin(timeStepped * 1.4) * 0.08;
    guardian.position.y = Math.sin(timeStepped * 2.0) * 0.028;
    guardian.rotation.z = Math.sin(timeStepped * 1.1) * 0.025;
  }

  return {
    updateActors,
    setGuardianVisible(v) { guardian.visible = v; }
  };
}

// Pure graphic 60fps ShaderMaterial VFX: flat core + ink outline, zero blurred glow.
export function createGraphicVfx(scene) {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);

  const vert = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
  const slashFrag = `
    precision highp float;
    uniform float uP;
    uniform vec3 uCore;
    uniform vec3 uAccent;
    uniform vec3 uInk;
    varying vec2 vUv;
    void main() {
      float sweep = smoothstep(uP * 1.35, uP * 1.35 - 0.15, vUv.x) * smoothstep(uP * 1.1 - 0.35, uP * 1.1, vUv.x);
      float arch = sin(vUv.x * 3.14159);
      float band = step(abs(vUv.y - 0.52), 0.34 * arch * sweep);
      float inner = step(abs(vUv.y - 0.52), 0.16 * arch * sweep);
      float rim = step(abs(vUv.y - 0.52), 0.41 * arch * sweep) - band;
      if (band + rim < 0.5) discard;
      vec3 col = mix(uAccent, uCore, inner);
      col = mix(col, uInk, rim);
      gl_FragColor = vec4(col, 1.0);
    }
  `;
  const ringFrag = `
    precision highp float;
    uniform float uP;
    uniform vec3 uCore;
    uniform vec3 uInk;
    varying vec2 vUv;
    void main() {
      float r = length(vUv * 2.0 - 1.0);
      float wave = mix(0.18, 0.92, pow(uP, 0.65));
      float w = mix(0.11, 0.03, uP);
      float fill = step(abs(r - wave), w);
      float rim = step(abs(r - wave), w + 0.045) - fill;
      if (fill + rim < 0.5 || r > 0.98) discard;
      gl_FragColor = vec4(mix(uCore, uInk, rim), 1.0 - pow(uP, 2.2));
    }
  `;

  const slashMat = new THREE.ShaderMaterial({
    uniforms: {
      uP: { value: 0 },
      uCore: { value: new THREE.Color(PALETTES.sable.vfxCore) },
      uAccent: { value: new THREE.Color(PALETTES.sable.vfxAccent) },
      uInk: { value: new THREE.Color(PALETTES.sable.ink) }
    },
    vertexShader: vert, fragmentShader: slashFrag, side: THREE.DoubleSide, depthWrite: false, toneMapped: false
  });
  const ringMat = new THREE.ShaderMaterial({
    uniforms: {
      uP: { value: 0 },
      uCore: { value: new THREE.Color(PALETTES.sable.vfxCore) },
      uInk: { value: new THREE.Color(PALETTES.sable.ink) }
    },
    vertexShader: vert, fragmentShader: ringFrag, transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false
  });

  const arcGeo = new THREE.RingGeometry(0.45, 1.38, 28, 1, -Math.PI * 0.42, Math.PI * 0.84);
  arcGeo.rotateX(-Math.PI / 2);
  const slash = new THREE.Mesh(arcGeo, slashMat);
  slash.position.y = 0.72;
  slash.userData.noOutline = true;
  slash.userData.noShadow = true;

  const ring = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  ring.userData.noOutline = true;
  ring.userData.noShadow = true;

  const sparkGeo = new THREE.OctahedronGeometry(0.075, 0);
  const sparkMat = new THREE.ShaderMaterial({
    uniforms: { uCol: { value: new THREE.Color(PALETTES.sable.vfxCore) } },
    vertexShader: `void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uCol; void main(){ gl_FragColor = vec4(uCol, 1.0); }`,
    toneMapped: false
  });
  const sparks = Array.from({ length: 7 }, (_, i) => {
    const m = new THREE.Mesh(sparkGeo, sparkMat);
    m.userData.ang = (i / 7 - 0.5) * 2.1;
    m.userData.noOutline = true;
    m.userData.noShadow = true;
    root.add(m);
    return m;
  });
  root.add(slash, ring);

  return {
    setPalette(key) {
      const p = PALETTES[key] || PALETTES.sable;
      slashMat.uniforms.uCore.value.set(p.vfxCore);
      slashMat.uniforms.uAccent.value.set(p.vfxAccent);
      slashMat.uniforms.uInk.value.set(p.ink);
      ringMat.uniforms.uCore.value.set(p.vfxCore);
      ringMat.uniforms.uInk.value.set(p.ink);
      sparkMat.uniforms.uCol.value.set(p.vfxCore);
    },
    update(active, progress, x, y, z, heading) {
      root.visible = active;
      if (!active) return;
      root.position.set(x, y, z);
      root.rotation.y = heading;
      slashMat.uniforms.uP.value = progress;
      ringMat.uniforms.uP.value = progress;
      slash.visible = progress < 0.72;
      for (const s of sparks) {
        const d = 0.45 + progress * 1.35;
        s.position.set(Math.sin(s.userData.ang) * d, 0.70 + Math.sin(progress * Math.PI) * 0.35, Math.cos(s.userData.ang) * d);
        const sc = Math.max(0.01, 1 - progress);
        s.scale.setScalar(sc);
      }
    }
  };
}

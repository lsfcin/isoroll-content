// Study #2 60fps ShaderMaterial VFX: polar cel crescent slash plus an optional Hades 5-step hit-juice.
import * as THREE from './vendor/index.js';
import { PALETTES } from './toon-palettes.js';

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

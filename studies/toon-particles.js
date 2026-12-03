// Study #2 optional 1-draw-call 60fps dust/ember motes (off by default).
import * as THREE from './vendor/index.js';
import { PALETTES } from './toon-palettes.js';

export function createAmbientParticles(scene) {
  const COUNT = 28;
  const geo = new THREE.OctahedronGeometry(0.028, 0);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uCol: { value: new THREE.Color(PALETTES.orbitals.particleCol) } },
    vertexShader: `
      void main() {
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      precision highp float;
      uniform vec3 uCol;
      void main() { gl_FragColor = vec4(uCol * 1.18, 1.0); }
    `,
    depthWrite: false,
    toneMapped: false
  });

  const mesh = new THREE.InstancedMesh(geo, mat, COUNT);
  mesh.visible = false;
  mesh.renderOrder = 10;
  mesh.userData.noOutline = true;
  mesh.userData.noShadow = true;
  scene.add(mesh);

  const seeds = Array.from({ length: COUNT }, (_, i) => ({
    ang: (i / COUNT) * Math.PI * 2 + (i % 5) * 0.37,
    rad: 0.75 + ((i * 29) % 34) * 0.11,
    speed: 0.24 + (i % 7) * 0.06,
    phase: (i * 0.618) % 1.0,
    spin: (i % 2 === 0 ? 1 : -1) * (1.2 + (i % 4) * 0.4)
  }));
  const dummy = new THREE.Object3D();

  return {
    setPalette(key) {
      const p = PALETTES[key] || PALETTES.orbitals;
      mat.uniforms.uCol.value.set(p.particleCol);
    },
    setVisible(v) { mesh.visible = v; },
    update(time60) {
      if (!mesh.visible) return;
      for (let i = 0; i < COUNT; i++) {
        const s = seeds[i];
        const cycle = (s.phase + time60 * s.speed * 0.28) % 1.0;
        const y = 0.25 + cycle * 3.1;
        const drift = Math.sin(time60 * 0.8 + s.ang * 2.0) * 0.22;
        const x = Math.cos(s.ang + time60 * 0.08) * s.rad + drift;
        const z = Math.sin(s.ang + time60 * 0.08) * s.rad;
        const scale = Math.sin(cycle * Math.PI) * 1.05;
        dummy.position.set(x, y, z);
        dummy.rotation.set(time60 * s.spin, time60 * s.spin * 0.7, 0);
        dummy.scale.setScalar(Math.max(0.01, scale));
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
}

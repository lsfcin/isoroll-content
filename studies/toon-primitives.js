// Study #2 v2 primitive actors: the Astra hero and Sentinel built from toon primitives (GLB fallback).
import * as THREE from './vendor/index.js';
import { buildToonMesh } from './toon-mesh.js';

export function buildV2Hero(heroRoot, heroMat, hullMat) {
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
  return { v2Hero, hips, head, capePivot, legs, arms };
}

export function buildV2Sentinel(scene, sentinelMat, hullMat) {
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
  return { sentinelRoot, v2Sent, baseSX, baseSZ };
}

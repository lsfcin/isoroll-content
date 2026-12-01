// Study #2 stage layout: brazier light positions plus ground height, water and walkability queries.
import * as THREE from './vendor/index.js';

export const LIGHT_POSITIONS = [
  new THREE.Vector3(-1.85, 1.08, -0.68),
  new THREE.Vector3(1.85, 1.08, -0.68)
];

export function groundHeightAt(x, z, stageMode = 's1', preset = 'orbitals') {
  if (stageMode === 's1') {
    if (preset === 'orbitals') {
      if (z < -1.8) return 0.36;
      if (z < 0.3) return 0.18;
      return 0.0;
    }
    if (preset === 'hades') {
      return z < -1.9 ? 0.36 : 0.0;
    }
    return 0.0;
  }
  if (x >= -1.75 && x <= 1.75 && z >= -3.65 && z <= -1.0) return 0.56;
  if (x >= -1.15 && x <= 1.15 && z > -1.0 && z <= 0.05) {
    const t = 1 - (z + 1.0) / 1.05;
    return Math.ceil(t * 4) * 0.14;
  }
  return 0.0;
}

export function isWaterAt(x, z, stageMode = 's1') {
  if (stageMode === 's1') return false;
  return Math.hypot(x, z) > 4.30;
}

export function isWalkableAt(x, z, stageMode = 's1', preset = 'orbitals') {
  if (stageMode === 's1') {
    if (preset === 'orbitals') {
      if (Math.abs(x) > 1.75 || z > 3.6 || z < -2.2) return false;
      return true;
    }
    if (preset === 'hades') {
      if (Math.abs(x) > 3.4 || z > 3.2 || z < -2.3) return false;
      if (Math.hypot(x - 1.85, z + 0.68) < 0.50 || Math.hypot(x + 1.85, z + 0.68) < 0.50) return false;
      return true;
    }
    // frieren clearing
    if (Math.hypot(x, z) > 3.6) return false;
    if (Math.hypot(x + 2.5, z + 0.5) < 0.65 || Math.hypot(x - 2.6, z - 0.6) < 0.65) return false;
    return true;
  }
  if (Math.hypot(x, z) > 3.92) return false;
  if (Math.abs(x - 1.55) < 0.65 && Math.abs(z + 2.35) < 0.65) return false;
  if (Math.abs(x + 1.55) < 0.65 && Math.abs(z + 2.35) < 0.65) return false;
  if (Math.hypot(x - 1.85, z + 0.68) < 0.52 || Math.hypot(x + 1.85, z + 0.68) < 0.52) return false;
  if (Math.hypot(x - 2.90, z - 0.95) < 0.58 || Math.hypot(x + 2.85, z - 0.25) < 0.58) return false;
  if (Math.hypot(x - 2.15, z - 1.85) < 0.52) return false;
  return true;
}

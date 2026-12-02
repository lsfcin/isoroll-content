// Tileable cloud mask for the sky pass (skycloud): fBm built once in JS, so the shader needs a single texture read.
import * as THREE from './vendor/index.js';

const W = 256, H = 128;
const SHIFT = 9; // texels below the body that the G channel looks: sets how thick the shaded underside is

const hash = (x, y, seed) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const smooth = t => t * t * (3 - 2 * t);

// Value noise whose lattice wraps at (cx, cy) cells, so every octave tiles with the texture.
function noise(u, v, cx, cy, seed) {
  const x = u * cx, y = v * cy, ix = Math.floor(x), iy = Math.floor(y);
  const fx = smooth(x - ix), fy = smooth(y - iy);
  const at = (i, j) => hash(((i % cx) + cx) % cx, ((j % cy) + cy) % cy, seed);
  const top = at(ix, iy) + (at(ix + 1, iy) - at(ix, iy)) * fx;
  const bot = at(ix, iy + 1) + (at(ix + 1, iy + 1) - at(ix, iy + 1)) * fx;
  return top + (bot - top) * fy;
}

// R = density, equalised to a flat histogram so the cover slider is the covered fraction; G = the density sampled SHIFT texels below on screen (row 0 is v = 0),
// so the shader marks the underside as "body whose lower neighbour is clear" with the same single read.
export function makeCloudTexture() {
  const d = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let sum = 0, amp = 1, norm = 0;
    for (let o = 0; o < 5; o++, amp *= 0.5) { // 4x2 cells at the base, doubling per octave
      sum += amp * noise(x / W, y / H, 4 << o, 2 << o, o + 7);
      norm += amp;
    }
    d[y * W + x] = sum / norm;
  }
  const order = Array.from(d.keys()).sort((a, b) => d[a] - d[b]);
  const flat = new Float32Array(W * H);
  order.forEach((idx, rank) => { flat[idx] = rank / (order.length - 1); });
  const px = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    px[i] = Math.round(flat[y * W + x] * 255);
    px[i + 1] = Math.round(flat[((y - SHIFT + H) % H) * W + x] * 255);
    px[i + 3] = 255;
  }
  const tex = new THREE.DataTexture(px, W, H, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

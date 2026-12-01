// Orthographic camera framing, render-target resize and click-to-ground picking shared by both studies.
import * as THREE from './vendor/index.js';

// pick(clientX, clientY): the point where the click ray meets the ground (heightAt refines the plane 3 times), or null. The Vector3 is reused.
export function createGroundPicker(canvas, camera, heightAt) {
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hit = new THREE.Vector3();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  return (sx, sy) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(2 * (sx - r.left) / r.width - 1, 1 - 2 * (sy - r.top) / r.height);
    ray.setFromCamera(ndc, camera);
    plane.constant = 0;
    if (!ray.ray.intersectPlane(plane, hit)) return null;
    for (let i = 0; i < 3; i++) { plane.constant = -heightAt(hit.x, hit.z); ray.ray.intersectPlane(plane, hit); }
    return hit;
  };
}

// One exponential rate for yaw (Q/E), pitch (T) and the orthographic frame, so the three arrive together.
export const VIEW_EASE_RATE = 14;
export const PITCH_OBLIQUE = Math.atan(0.5);
export const PITCH_TOP = 1.48;
export const easeToward = (value, target, dt) => value + (target - value) * (1 - Math.exp(-VIEW_EASE_RATE * dt));
export const easePitch = (pitch, overhead, dt) => easeToward(pitch, overhead ? PITCH_TOP : PITCH_OBLIQUE, dt);

// Zoom limits: desktop may go farther out than a phone (or the 390px phone frame).
const MIN_ZOOM_DESKTOP = 0.4, MIN_ZOOM_MOBILE = 0.55, MAX_ZOOM = 2.0;
export const isMobileView = stageWrap => stageWrap.classList.contains('phone-frame') || window.innerWidth < 900;
export const clampZoom = (zoom, stageWrap) => Math.max(isMobileView(stageWrap) ? MIN_ZOOM_MOBILE : MIN_ZOOM_DESKTOP, Math.min(MAX_ZOOM, zoom));

// 0 at the oblique pitch, 1 at the top-view pitch: the eased pitch itself, so the frame follows the same curve.
const topWeight = pitch => Math.max(0, Math.min(1, (pitch - PITCH_OBLIQUE) / (PITCH_TOP - PITCH_OBLIQUE)));
const lerp = (a, b, t) => a + (b - a) * t;
const TOP_EPSILON = 1e-4;

// Returns syncSize(w, h), called every frame: it only works when the size, the zoom or the eased view weight changed.
// `getPitch()` is the sim's current (eased) pitch.
export function createSizeSync({ camera, renderer, pipeline, state, getPitch, onResize = () => {} }) {
  let lastW = 0, lastH = 0, lastZoom = 0, lastTop = -1;
  return function syncSize(w, h) {
    const top = topWeight(getPitch());
    const sameSize = w === lastW && h === lastH;
    if (sameSize && state.zoom === lastZoom && Math.abs(top - lastTop) < TOP_EPSILON) return;
    const resized = !sameSize;
    lastW = w; lastH = h; lastZoom = state.zoom; lastTop = top;
    const minW = lerp(9.4, 11.4, top);
    const baseH = lerp(7.6, 11.2, top);
    const orthoH = Math.max(baseH, minW * h / Math.max(1, w)) / state.zoom;
    const orthoW = orthoH * w / Math.max(1, h);
    camera.left = -orthoW / 2; camera.right = orthoW / 2;
    camera.top = orthoH / 2; camera.bottom = -orthoH / 2;
    camera.updateProjectionMatrix();
    if (resized) {
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      pipeline.resize(w, h, dpr);
    }
    onResize();
  };
}

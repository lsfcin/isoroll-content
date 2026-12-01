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

export function createSizeSync({ camera, renderer, pipeline, state, onResize = () => {} }) {
  let lastW = 0, lastH = 0, lastZoom = 0, lastOver = null;
  return function syncSize(w, h) {
    if (w === lastW && h === lastH && state.zoom === lastZoom && state.overhead === lastOver) return;
    lastW = w; lastH = h; lastZoom = state.zoom; lastOver = state.overhead;
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    const minW = state.overhead ? 11.4 : 9.4;
    const baseH = state.overhead ? 11.2 : 7.6;
    const orthoH = Math.max(baseH, minW * h / Math.max(1, w)) / state.zoom;
    const orthoW = orthoH * w / Math.max(1, h);
    camera.left = -orthoW / 2; camera.right = orthoW / 2;
    camera.top = orthoH / 2; camera.bottom = -orthoH / 2;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    pipeline.resize(w, h, dpr);
    onResize();
  };
}

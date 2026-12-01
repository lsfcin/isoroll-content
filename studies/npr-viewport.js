// Orthographic camera framing and render-target resize shared by both studies.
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

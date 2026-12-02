// Honest per-frame telemetry (draws, triangles, GPU time) and deterministic freeze mode shared by both studies.
import * as THREE from './vendor/index.js';

const WINDOW = 90;
const GPU_WINDOW = 60;
const READY_FRAMES = 10;
export const FROZEN_SPELL_AGE = 0.5;

const mean = a => a.reduce((s, v) => s + v, 0) / Math.max(1, a.length);
const quantile = (a, q) => {
  const s = [...a].sort((p, r) => p - r);
  return s[Math.floor(s.length * q)] || 0;
};
const p95Of = a => quantile(a, 0.95);
const p50Of = a => quantile(a, 0.5);

// Seconds from `?freeze=<s>` or null when the page runs live.
export function parseFreeze(search) {
  const v = new URLSearchParams(search).get('freeze');
  if (v === null || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(0, n) : null;
}

// Named GPU timers over TIME_ELAPSED_EXT: queries cannot nest, so begin(name)/end() pairs run one after another; results polled async.
export function createGpuTimer(gl, maxPending = 4) {
  const ext = gl.getExtension?.('EXT_disjoint_timer_query_webgl2') ?? null;
  const pending = [];
  const samples = new Map();
  let active = null;
  const list = name => {
    if (!samples.has(name)) samples.set(name, []);
    return samples.get(name);
  };
  return {
    supported: Boolean(ext),
    begin(name = 'frame') {
      if (!ext || active || pending.length >= maxPending) return;
      active = { name, query: gl.createQuery() };
      gl.beginQuery(ext.TIME_ELAPSED_EXT, active.query);
    },
    end() {
      if (!active) return;
      gl.endQuery(ext.TIME_ELAPSED_EXT);
      pending.push(active);
      active = null;
    },
    poll() {
      while (pending.length && gl.getQueryParameter(pending[0].query, gl.QUERY_RESULT_AVAILABLE)) {
        const { name, query } = pending.shift();
        if (gl.getParameter(ext.GPU_DISJOINT_EXT)) samples.clear();
        else {
          const s = list(name);
          s.push(gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6);
          if (s.length > GPU_WINDOW) s.shift();
        }
        gl.deleteQuery(query);
      }
    },
    samples: name => samples.get(name) ?? [],
    means: () => Object.fromEntries([...samples].map(([n, s]) => [n, mean(s)]))
  };
}

// `?prof=1`: time each render pass on its own instead of the whole frame.
export function parseProf(search) {
  return new URLSearchParams(search).get('prof') === '1';
}

// `?sync=1`: force GPU completion with a 1x1 readPixels and record true frame wall time.
export function parseSync(search) {
  return new URLSearchParams(search).get('sync') === '1';
}

// opts: { renderer, el, freeze (seconds|null), prof (bool, per-pass GPU timing), sync (bool, readPixels GPU sync), gate (() => boolean, extra readiness), extra (() => object merged into __studyStats) }.
// Call beginFrame() first in the frame and endFrame(nowMs, rawDeltaMs, countFps) last.
export function createTelemetry({ renderer, el, freeze = null, prof = false, sync = typeof location !== 'undefined' && parseSync(location.search), gate = () => true, extra = () => ({}) }) {
  renderer.info.autoReset = false;
  el.title = 'fps/p95: intervalo entre frames (vsync) · gpu: EXT_disjoint_timer_query, frame inteiro (prof=1: soma dos passes) · draws/tris: frame inteiro';
  const gl = renderer.getContext();
  const gpu = createGpuTimer(gl, prof ? 64 : 4);
  const frameTimes = [];
  const syncTimes = [];
  const syncBuf = sync ? new Uint8Array(4) : null;
  const drawHist = [];
  const triHist = [];
  let lastReport = 0, warmup = 6, busy = false, calm = 0, ready = false, frameStartMs = 0;

  // Loading manager: textures and GLB items hold readiness back until they all finished.
  const mgr = THREE.DefaultLoadingManager;
  mgr.onStart = () => { busy = true; calm = 0; };
  mgr.onLoad = () => { busy = false; calm = 0; };

  function report(nowMs) {
    lastReport = nowMs;
    const avg = mean(frameTimes);
    const fps = Math.round(1000 / Math.max(1, avg));
    const p95 = p95Of(frameTimes);
    const passes = prof ? gpu.means() : {};
    const passSum = Object.values(passes).reduce((t, v) => t + v, 0);
    const frameSamples = gpu.samples('frame');
    const hasGpu = prof ? passSum > 0 : frameSamples.length > 0;
    const gpuMs = !hasGpu ? null : prof ? passSum : mean(frameSamples);
    const draws = freeze !== null ? drawHist[drawHist.length - 1] : Math.round(mean(drawHist));
    const tris = freeze !== null ? triHist[triHist.length - 1] : Math.round(mean(triHist));
    const syncMs = sync && syncTimes.length > 0 ? mean(syncTimes) : null;
    const syncP95 = sync && syncTimes.length > 0 ? p95Of(syncTimes) : null;
    const gpuTxt = gpuMs === null ? 'gpu n/a' : `gpu ${gpuMs.toFixed(1)}ms`;
    el.textContent = `${fps} fps · p95 ${p95.toFixed(1)}ms · ${gpuTxt} · ${draws} draws · ${(tris / 1000).toFixed(1)}k tris`;
    window.__studyStats = { fps, p95, gpuMs, gpuP95: gpuMs === null || prof ? null : p95Of(frameSamples), syncMs, syncP95, passes, p50: p50Of(frameTimes), draws, tris, ...extra() };
  }

  return {
    // timePass(name, fn): runs fn inside its own GPU query when prof is on, else just runs it.
    timePass: prof ? (name, fn) => {
      gpu.begin(name);
      const r = fn();
      gpu.end();
      return r;
    } : (name, fn) => fn(),
    beginFrame() {
      if (sync) frameStartMs = performance.now();
      renderer.info.reset();
      if (!prof) gpu.begin();
    },
    endFrame(nowMs, rawDeltaMs, countFps = true) {
      if (!prof) gpu.end();
      let syncMsVal = 0;
      if (sync) {
        renderer.setRenderTarget(null);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, syncBuf);
        syncMsVal = performance.now() - frameStartMs;
      }
      gpu.poll();
      drawHist.push(renderer.info.render.calls);
      triHist.push(renderer.info.render.triangles);
      if (drawHist.length > WINDOW) { drawHist.shift(); triHist.shift(); }
      if (warmup > 0) warmup--;
      else if (countFps) {
        frameTimes.push(rawDeltaMs);
        if (frameTimes.length > WINDOW) frameTimes.shift();
        if (sync) {
          syncTimes.push(syncMsVal);
          if (syncTimes.length > WINDOW) syncTimes.shift();
        }
      }
      if (!ready && !busy && gate()) {
        if (++calm >= READY_FRAMES) { ready = true; window.__studyReady = true; report(nowMs); }
      }
      if (frameTimes.length > 0 && (nowMs - lastReport > 250 || freeze !== null)) report(nowMs);
    }
  };
}



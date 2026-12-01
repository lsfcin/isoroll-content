// Honest per-frame telemetry (draws, triangles, GPU time) and deterministic freeze mode shared by both studies.
import * as THREE from './vendor/index.js';

const WINDOW = 90;
const GPU_WINDOW = 60;
const READY_FRAMES = 10;
export const FROZEN_SPELL_AGE = 0.5;

const mean = a => a.reduce((s, v) => s + v, 0) / Math.max(1, a.length);
const p95Of = a => {
  const s = [...a].sort((p, q) => p - q);
  return s[Math.floor(s.length * 0.95)] || 0;
};

// Seconds from `?freeze=<s>` or null when the page runs live.
export function parseFreeze(search) {
  const v = new URLSearchParams(search).get('freeze');
  if (v === null || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(0, n) : null;
}

// GPU timer over TIME_ELAPSED_EXT: begin/end around the whole frame, results polled async.
function createGpuTimer(gl) {
  const ext = gl.getExtension?.('EXT_disjoint_timer_query_webgl2') ?? null;
  const pending = [];
  const samples = [];
  let active = null;
  return {
    supported: Boolean(ext),
    samples,
    begin() {
      if (!ext || active || pending.length >= 4) return;
      active = gl.createQuery();
      gl.beginQuery(ext.TIME_ELAPSED_EXT, active);
    },
    end() {
      if (!active) return;
      gl.endQuery(ext.TIME_ELAPSED_EXT);
      pending.push(active);
      active = null;
    },
    poll() {
      while (pending.length && gl.getQueryParameter(pending[0], gl.QUERY_RESULT_AVAILABLE)) {
        const q = pending.shift();
        if (gl.getParameter(ext.GPU_DISJOINT_EXT)) samples.length = 0;
        else {
          samples.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6);
          if (samples.length > GPU_WINDOW) samples.shift();
        }
        gl.deleteQuery(q);
      }
    }
  };
}

// opts: { renderer, el, freeze (seconds|null), gate (() => boolean, extra readiness), extra (() => object merged into __studyStats) }.
// Call beginFrame() first in the frame and endFrame(nowMs, rawDeltaMs, countFps) last.
export function createTelemetry({ renderer, el, freeze = null, gate = () => true, extra = () => ({}) }) {
  renderer.info.autoReset = false;
  el.title = 'fps/p95: intervalo entre frames (vsync) · gpu: EXT_disjoint_timer_query, frame inteiro · draws/tris: frame inteiro';
  const gpu = createGpuTimer(renderer.getContext());
  const frameTimes = [];
  const drawHist = [];
  const triHist = [];
  let lastReport = 0, warmup = 6, busy = false, calm = 0, ready = false;

  // Loading manager: textures and GLB items hold readiness back until they all finished.
  const mgr = THREE.DefaultLoadingManager;
  mgr.onStart = () => { busy = true; calm = 0; };
  mgr.onLoad = () => { busy = false; calm = 0; };

  function report(nowMs) {
    lastReport = nowMs;
    const avg = mean(frameTimes);
    const fps = Math.round(1000 / Math.max(1, avg));
    const p95 = p95Of(frameTimes);
    const gpuMs = gpu.samples.length ? mean(gpu.samples) : null;
    const draws = freeze !== null ? drawHist[drawHist.length - 1] : Math.round(mean(drawHist));
    const tris = freeze !== null ? triHist[triHist.length - 1] : Math.round(mean(triHist));
    const gpuTxt = gpuMs === null ? 'gpu n/a' : `gpu ${gpuMs.toFixed(1)}ms`;
    el.textContent = `${fps} fps · p95 ${p95.toFixed(1)}ms · ${gpuTxt} · ${draws} draws · ${(tris / 1000).toFixed(1)}k tris`;
    window.__studyStats = { fps, p95, gpuMs, gpuP95: gpuMs === null ? null : p95Of(gpu.samples), draws, tris, ...extra() };
  }

  return {
    beginFrame() {
      renderer.info.reset();
      gpu.begin();
    },
    endFrame(nowMs, rawDeltaMs, countFps = true) {
      gpu.end();
      gpu.poll();
      drawHist.push(renderer.info.render.calls);
      triHist.push(renderer.info.render.triangles);
      if (drawHist.length > WINDOW) { drawHist.shift(); triHist.shift(); }
      if (warmup > 0) warmup--;
      else if (countFps) {
        frameTimes.push(rawDeltaMs);
        if (frameTimes.length > WINDOW) frameTimes.shift();
      }
      if (!ready && !busy && gate()) {
        if (++calm >= READY_FRAMES) { ready = true; window.__studyReady = true; report(nowMs); }
      }
      if (frameTimes.length > 0 && (nowMs - lastReport > 250 || freeze !== null)) report(nowMs);
    }
  };
}



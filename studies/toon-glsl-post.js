// GLSL for the Study #2 composite pass (sky, outlines); the FXAA and resolve passes live in npr-aa-glsl.js.
import { SKYCLOUD_GLSL } from './toon-glsl-skycloud.js';
import { OLGAP_COMP } from './toon-glsl-olgap.js';
import { INKBOIL_COMP } from './toon-glsl-inkboil.js';
import { VIGNETTE_COMP } from './toon-glsl-vignette.js';
import { SUNRIM_COMP } from './toon-glsl-sunrim.js';
export const COMP_FRAG = `
  precision highp float;
  uniform sampler2D tBeauty;
  uniform sampler2D tMask;
  uniform vec2 uTexel;
  uniform vec3 uSkyTop;
  uniform vec3 uSkyBot;
  uniform vec3 uInkColor;
  uniform float uLineScale;
  uniform float uOutlineMode; // 0:tinted, 1:hull, 2:dark, 3:off
  uniform float uTintStrength;
  uniform float uWorldOutline;
  uniform float uDpr;
  varying vec2 vUv;
  ${SKYCLOUD_GLSL}
  ${OLGAP_COMP}
  ${INKBOIL_COMP}
  ${VIGNETTE_COMP}
  ${SUNRIM_COMP}
  vec3 toSRGB(vec3 c) {
    vec3 x = clamp(c, 0.0, 1.0);
    return mix(x * 12.92, 1.055 * pow(x, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), x));
  }

  void main() {
    vec4 b = texture2D(tBeauty, vUv);
    vec3 sky = mix(uSkyBot, uSkyTop, smoothstep(0.06, 0.94, vUv.y));
    if (uSkyCloud > 0.5) sky = skyWithClouds(sky, vUv); // sky pixels only: the scene covers it through (1 - b.a)
    vec3 base = b.rgb + sky * (1.0 - b.a);

    float needPostEdge = (uOutlineMode < 0.5 || abs(uOutlineMode - 2.0) < 0.25 || (abs(uOutlineMode - 1.0) < 0.25 && uWorldOutline > 0.015)) ? 1.0 : 0.0;
    vec3 outCol = base;

    if (needPostEdge > 0.5) {
      vec2 s1 = uTexel * clamp(uDpr, 1.0, 1.5);
      if (uSunRim > 0.5) base = sunRimComp(base, vUv, s1); // under the ink line: the outline stays on top of the rim
      // Constant screen-space thickness across all zoom levels (zoomThin removed per v2 eyeball)
      float effScale = clamp(uLineScale, 0.60, 1.50);

      vec2 mUv = uInkBoil > 0.5 ? vUv + inkBoilOffset(vUv, s1) : vUv; // where the ink is read; beauty and sky keep vUv
      vec4 mc = texture2D(tMask, mUv);
      float bestE = mc.r;
      vec2 bestTapUv = mUv;
      vec2 bestOff = mc.ba;
      float bestActor = olgapActor(mc.g);

      if (effScale > 1.0) {
        // Continuous sub-pixel float dilation over LinearFilter mask (no discrete jumps)
        float rad = (effScale - 1.0) * 0.92;
        float blend = smoothstep(1.0, 1.5, effScale);
        float maxTap = bestE;
        for (int i = 0; i < 4; i++) {
          vec2 dir = i == 0 ? vec2(1.0, 0.0) : i == 1 ? vec2(-1.0, 0.0) :
                     i == 2 ? vec2(0.0, 1.0) : vec2(0.0, -1.0);
          vec2 tapUv = clamp(mUv + dir * (rad * s1), vec2(0.001), vec2(0.999));
          vec4 m = texture2D(tMask, tapUv);
          float w = (olgapActor(m.g) < 0.5 && olgapActor(mc.g) < 0.5) ? 0.72 : 1.0;
          float val = m.r * w;
          if (val > maxTap) {
            maxTap = val;
            bestTapUv = tapUv;
            bestOff = m.ba;
            bestActor = olgapActor(m.g);
          }
        }
        bestE = mix(bestE, maxTap, blend);
      }

      float lo = effScale < 1.0 ? mix(0.46, 0.20, effScale) : 0.18;
      float hi = effScale < 1.0 ? mix(0.80, 0.52, effScale) : 0.52;
      float alphaScale = effScale < 1.0 ? clamp(effScale * 1.05, 0.45, 1.0) : 1.0;
      float ink = smoothstep(lo, hi, bestE) * alphaScale;
      if (uOlGap > 0.5) ink = olgapInk(tMask, mUv, uTexel, ink, bestTapUv, bestOff, bestActor);

      vec3 inkCol = uInkColor;
      if (uOutlineMode < 0.5) {
        // Hue-preserving anime outline tint (clearly visible across 0..100%)
        vec2 fgUv = clamp(bestTapUv + bestOff * s1, vec2(0.001), vec2(0.999));
        vec4 fgSample = texture2D(tBeauty, fgUv);
        vec3 fgCol = fgSample.a > 0.1 ? fgSample.rgb : base;
        vec3 satTint = clamp(pow(max(fgCol, vec3(0.01)), vec3(1.15)) * 0.52, 0.0, 1.0);
        inkCol = mix(uInkColor, satTint, uTintStrength * mix(0.75, 1.0, bestActor));
      }
      outCol = mix(base, inkCol, ink * 0.94);
    }

    if (uVignette > 0.5) outCol = mix(outCol, uInkColor, vignetteAmount(vUv)); // last colour step: on top of the ink, before any resample
    gl_FragColor = vec4(toSRGB(outCol), 1.0);
  }
`;

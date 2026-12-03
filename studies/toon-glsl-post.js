// GLSL for the Study #2 composite pass (sky, outlines); the FXAA and resolve passes live in npr-aa-glsl.js.
import { OLGAP_COMP } from './toon-glsl-olgap.js';
import { VIGNETTE_COMP } from './toon-glsl-vignette.js';
import { SUNRIM_COMP } from './toon-glsl-sunrim.js';
const TO_SRGB = `
  vec3 toSRGB(vec3 c) {
    vec3 x = clamp(c, 0.0, 1.0);
    return mix(x * 12.92, 1.055 * pow(x, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), x));
  }
`;

export const COMP_FLAT_FRAG = `
  precision highp float;
  uniform sampler2D tBeauty;
  varying vec2 vUv;
  ${TO_SRGB}
  void main() {
    gl_FragColor = vec4(toSRGB(texture2D(tBeauty, vUv).rgb), 1.0);
  }
`;

export const COMP_FRAG = `
  precision highp float;
  uniform sampler2D tBeauty;
  uniform sampler2D tMask;
  uniform vec2 uTexel;
  uniform vec3 uSkyTop;
  uniform vec3 uSkyBot;
  uniform vec3 uInkColor;
  uniform float uLineScale;
  uniform float uOutlineOn;
  uniform float uTintStrength;
  uniform float uDpr;
  uniform sampler2D tInkTiles;
  uniform float uInkTiles;
  uniform vec2 uTileGrid;
  varying vec2 vUv;
  ${OLGAP_COMP}
  ${VIGNETTE_COMP}
  ${SUNRIM_COMP}
  ${TO_SRGB}

  void main() {
    vec4 b = texture2D(tBeauty, vUv);
    vec3 sky = mix(uSkyBot, uSkyTop, smoothstep(0.06, 0.94, vUv.y));
    vec3 base = b.rgb + sky * (1.0 - b.a);

    vec3 outCol = base;

    if (uOutlineOn > 0.5) {
      vec2 s1 = uTexel * clamp(uDpr, 1.0, 1.5);
      bool skipSun = false;
      bool skipInk = false;
      if (uInkTiles > 0.5) {
        ivec2 tile = ivec2(gl_FragCoord.xy) / 16;
        ivec2 maxTile = ivec2(uTileGrid) - 1;
        if (tile.x > 0 && tile.y > 0 && tile.x < maxTile.x && tile.y < maxTile.y) {
          vec4 td = texelFetch(tInkTiles, tile, 0);
          skipInk = td.r == 0.0;
          skipSun = (td.b - td.g <= 0.011) && (uSunRimW * clamp(uDpr, 1.0, 1.5) <= 16.0);
        }
      }
      if (uSunRim > 0.5 && !skipSun) base = sunRimComp(base, vUv, s1, b.a); // under the ink line: the outline stays on top of the rim
      if (skipInk) {
        outCol = base;
      } else {
        // Constant screen-space thickness across all zoom levels (zoomThin removed per v2 eyeball)
        float effScale = clamp(uLineScale, 0.60, 1.50);

        vec4 mc = texture2D(tMask, vUv);
        float bestE = mc.r;
        vec2 bestTapUv = vUv;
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
            vec2 tapUv = clamp(vUv + dir * (rad * s1), vec2(0.001), vec2(0.999));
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
        if (uOlGap > 0.5) ink = olgapInk(tMask, vUv, uTexel, ink, bestTapUv, bestOff, bestActor);

        vec3 inkCol = uInkColor;
        if (uTintStrength > 0.001) {
          // Hue-preserving anime outline tint (clearly visible across 0..100%)
          vec2 fgUv = clamp(bestTapUv + bestOff * s1, vec2(0.001), vec2(0.999));
          vec4 fgSample = texture2D(tBeauty, fgUv);
          vec3 fgCol = fgSample.a > 0.1 ? fgSample.rgb : base;
          vec3 satTint = clamp(pow(max(fgCol, vec3(0.01)), vec3(1.15)) * 0.52, 0.0, 1.0);
          inkCol = mix(uInkColor, satTint, uTintStrength * mix(0.75, 1.0, bestActor));
        }
        outCol = mix(base, inkCol, ink * 0.94);
      }
    }

    if (uVignette > 0.5) outCol = mix(outCol, uInkColor, vignetteAmount(vUv)); // last colour step: on top of the ink, before any resample
    gl_FragColor = vec4(toSRGB(outCol), 1.0);
  }
`;

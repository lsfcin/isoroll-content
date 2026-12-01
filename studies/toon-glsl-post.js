// GLSL for the Study #2 composite (sky, outlines, grain) and FXAA full-screen passes.
export const COMP_FRAG = `
  precision highp float;
  uniform sampler2D tBeauty;
  uniform sampler2D tMask;
  uniform sampler2D tBackdrop;
  uniform float uHasBackdrop;
  uniform float uGrainOn;
  uniform float uTime;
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

  vec3 toSRGB(vec3 c) {
    vec3 x = clamp(c, 0.0, 1.0);
    return mix(x * 12.92, 1.055 * pow(x, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), x));
  }

  void main() {
    vec4 b = texture2D(tBeauty, vUv);
    vec3 sky = mix(uSkyBot, uSkyTop, smoothstep(0.06, 0.94, vUv.y));
    if (uHasBackdrop > 0.5) {
      vec3 bgTex = pow(max(texture2D(tBackdrop, vUv).rgb, vec3(0.0001)), vec3(2.2));
      sky = bgTex;
    }
    vec3 base = b.rgb + sky * (1.0 - b.a);

    float needPostEdge = (uOutlineMode < 0.5 || abs(uOutlineMode - 2.0) < 0.25 || (abs(uOutlineMode - 1.0) < 0.25 && uWorldOutline > 0.015)) ? 1.0 : 0.0;
    vec3 outCol = base;

    if (needPostEdge > 0.5) {
      vec2 s1 = uTexel * clamp(uDpr, 1.0, 1.5);
      // Constant screen-space thickness across all zoom levels (zoomThin removed per v2 eyeball)
      float effScale = clamp(uLineScale, 0.60, 1.50);

      vec4 mc = texture2D(tMask, vUv);
      float bestE = mc.r;
      vec2 bestTapUv = vUv;
      vec2 bestOff = mc.ba;
      float bestActor = mc.g;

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
          float w = (m.g < 0.5 && mc.g < 0.5) ? 0.72 : 1.0;
          float val = m.r * w;
          if (val > maxTap) {
            maxTap = val;
            bestTapUv = tapUv;
            bestOff = m.ba;
            bestActor = m.g;
          }
        }
        bestE = mix(bestE, maxTap, blend);
      }

      float lo = effScale < 1.0 ? mix(0.46, 0.20, effScale) : 0.18;
      float hi = effScale < 1.0 ? mix(0.80, 0.52, effScale) : 0.52;
      float alphaScale = effScale < 1.0 ? clamp(effScale * 1.05, 0.45, 1.0) : 1.0;
      float ink = smoothstep(lo, hi, bestE) * alphaScale;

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

    vec3 finalSrgb = toSRGB(outCol);
    if (uGrainOn > 0.5) {
      float n = fract(sin(dot(vUv * 512.0 + floor(uTime * 12.0) * 17.3, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
      finalSrgb = clamp(finalSrgb + vec3(n * 0.032), 0.0, 1.0);
    }
    gl_FragColor = vec4(finalSrgb, 1.0);
  }
`;

// Compact 5-tap FXAA pass on sRGB buffer to eliminate diagonal stair-stepping ("serrilhado")
export const FXAA_FRAG = `
  precision highp float;
  uniform sampler2D tComp;
  uniform vec2 uTexel;
  uniform float uAaOn;
  varying vec2 vUv;

  float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

  void main() {
    vec3 cM = texture2D(tComp, vUv).rgb;
    if (uAaOn < 0.5) {
      gl_FragColor = vec4(cM, 1.0);
      return;
    }
    vec3 cNW = texture2D(tComp, vUv + vec2(-uTexel.x, uTexel.y)).rgb;
    vec3 cNE = texture2D(tComp, vUv + vec2(uTexel.x, uTexel.y)).rgb;
    vec3 cSW = texture2D(tComp, vUv + vec2(-uTexel.x, -uTexel.y)).rgb;
    vec3 cSE = texture2D(tComp, vUv + vec2(uTexel.x, -uTexel.y)).rgb;

    float lNW = luma(cNW), lNE = luma(cNE), lSW = luma(cSW), lSE = luma(cSE), lM = luma(cM);
    float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE)));
    float lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));
    float contrast = lMax - lMin;
    if (contrast < max(0.0312, lMax * 0.125)) {
      gl_FragColor = vec4(cM, 1.0);
      return;
    }

    vec2 dir = vec2(-((lNW + lNE) - (lSW + lSE)), (lNW + lSW) - (lNE + lSE));
    float dirReduce = max((lNW + lNE + lSW + lSE) * 0.03125, 0.0078125);
    float rcpMin = 1.0 / (min(abs(dir.x), abs(dir.y)) + dirReduce);
    dir = clamp(dir * rcpMin, vec2(-4.0), vec2(4.0)) * uTexel;

    vec3 rgbA = 0.5 * (texture2D(tComp, vUv + dir * (1.0 / 3.0 - 0.5)).rgb +
                       texture2D(tComp, vUv + dir * (2.0 / 3.0 - 0.5)).rgb);
    vec3 rgbB = rgbA * 0.5 + 0.25 * (texture2D(tComp, vUv + dir * -0.5).rgb +
                                     texture2D(tComp, vUv + dir * 0.5).rgb);
    float lB = luma(rgbB);
    gl_FragColor = vec4((lB < lMin || lB > lMax) ? rgbA : rgbB, 1.0);
  }
`;

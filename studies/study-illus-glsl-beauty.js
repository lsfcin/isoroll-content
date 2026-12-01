// GLSL for the Study #1 beauty pass: flat banded sun lighting, binary sun shadow, pen hatching and the water surface.
export const BEAUTY_VERT = `
  attribute vec3 color;
  attribute float aAo;
  uniform mat4 uLightVP;
  varying vec3 vColor;
  varying vec3 vWorldPos;
  varying vec3 vWorldNorm;
  varying float vAo;
  varying vec4 vLightClip;
  void main() {
    vColor = color;
    vAo = aAo;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNorm = normalize((modelMatrix * vec4(normal, 0.0)).xyz);
    vLightClip = uLightVP * vec4(wp.xyz + vWorldNorm * 0.075, 1.0);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const BEAUTY_FRAG = `
  precision highp float;
  uniform sampler2D tShadow;
  uniform vec2 uShadowTexel;
  uniform vec3 uSunDir;
  uniform vec3 uLitTint;
  uniform vec3 uMidTint;
  uniform vec3 uShadowTint;
  uniform vec3 uShadowDeep;
  uniform vec3 uWaterColor;
  uniform vec3 uWaterFoam;
  uniform float uBandMode;
  uniform float uHatchOn;
  uniform float uScreenW;
  uniform float uIsWater;
  uniform float uTime;
  varying vec3 vColor;
  varying vec3 vWorldPos;
  varying vec3 vWorldNorm;
  varying float vAo;
  varying vec4 vLightClip;

  float unpackDepth16(vec2 rg) { return rg.r + rg.g / 255.0; }

  float sampleBinaryShadow(vec4 clip) {
    vec3 proj = clip.xyz / max(clip.w, 0.0001) * 0.5 + 0.5;
    if (proj.x < 0.01 || proj.x > 0.99 || proj.y < 0.01 || proj.y > 0.99 || proj.z > 0.99) return 1.0;
    float bias = 0.0036;
    float lit = 0.0;
    lit += step(proj.z - bias, unpackDepth16(texture2D(tShadow, proj.xy).rg));
    lit += step(proj.z - bias, unpackDepth16(texture2D(tShadow, proj.xy + vec2(uShadowTexel.x, 0.0)).rg));
    lit += step(proj.z - bias, unpackDepth16(texture2D(tShadow, proj.xy - vec2(uShadowTexel.x, 0.0)).rg));
    lit += step(proj.z - bias, unpackDepth16(texture2D(tShadow, proj.xy + vec2(0.0, uShadowTexel.y)).rg));
    lit += step(proj.z - bias, unpackDepth16(texture2D(tShadow, proj.xy - vec2(0.0, uShadowTexel.y)).rg));
    return smoothstep(0.32, 0.68, lit / 5.0);
  }

  float hatchPattern(vec3 wp, vec3 n) {
    vec3 an = abs(normalize(n));
    vec2 p = an.y > 0.55 ? wp.xz : (an.x > an.z ? wp.zy : wp.xy);
    float phase = (p.x * 1.15 + p.y * 0.85) * 4.2;
    float w = abs(fract(phase) - 0.5) * 2.0;
    float fw = max(fwidth(w) * 1.35, 0.06);
    return 1.0 - smoothstep(0.18 - fw, 0.18 + fw, w);
  }

  void main() {
    float sh = sampleBinaryShadow(vLightClip);
    if (uIsWater > 0.5) {
      vec3 baseW = mix(uWaterColor * uShadowTint * 1.45, uWaterColor * uLitTint, mix(0.40, 1.0, sh));
      float r = length(vWorldPos.xz);
      float wCell = floor(vWorldPos.z * 0.85);
      float wShift = fract(wCell * 0.37) * 3.0;
      float lineX = fract(vWorldPos.x * 0.32 + wShift + uTime * 0.04);
      float lineZ = abs(fract(vWorldPos.z * 0.85) - 0.5);
      float ripple = step(0.18, lineX) * step(lineX, 0.44) * (1.0 - smoothstep(0.025, 0.055, lineZ));
      float shore = 1.0 - smoothstep(0.06, 0.20, vAo);
      vec3 wc = mix(baseW, uWaterFoam, max(shore * 0.90, ripple * 0.36));
      float horizonFade = 1.0 - smoothstep(7.2, 14.5, r);
      gl_FragColor = vec4(wc, horizonFade);
      return;
    }

    vec3 n = normalize(vWorldNorm);
    float ndotl = dot(n, normalize(uSunDir));
    float L = min(ndotl, mix(-0.35, 1.0, sh));
    float fw = clamp(fwidth(L) * 1.35, 0.014, 0.055);
    vec3 col;
    float deepMask;

    if (uBandMode < 2.5) {
      float lit = smoothstep(0.06 - fw, 0.06 + fw, L);
      col = mix(vColor * uShadowTint, vColor * uLitTint, lit);
      deepMask = 1.0 - lit;
    } else {
      float b0 = smoothstep(-0.08 - fw, -0.08 + fw, L);
      float b1 = smoothstep(0.42 - fw, 0.42 + fw, L);
      vec3 shCol = vColor * uShadowTint;
      vec3 midCol = vColor * uMidTint;
      vec3 litCol = vColor * uLitTint;
      col = mix(shCol, mix(midCol, litCol, b1), b0);
      deepMask = 1.0 - b0;
    }

    // Contact / crevice AO as clean graphic step, never noisy grain
    float aoStep = mix(0.76, 1.0, smoothstep(0.28, 0.62, vAo));
    col *= aoStep;

    // Desktop-only pen hatching inside deep shadows
    float desktop = smoothstep(640.0, 740.0, uScreenW);
    float h = hatchPattern(vWorldPos, n);
    col = mix(col, col * (uShadowDeep / max(uShadowTint, vec3(0.08))), deepMask * h * uHatchOn * desktop * 0.42);
    gl_FragColor = vec4(col, 1.0);
  }
`;

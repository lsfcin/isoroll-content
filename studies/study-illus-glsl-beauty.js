// GLSL for the Study #1 beauty pass: banded sun lighting (hard or soft terminator), sun shadow (hard 5-tap or soft Vogel PCF), pen hatching, water.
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
  uniform float uLightSoft;
  uniform float uBandSoft;
  uniform float uShadowSoft;
  uniform float uShadowRadius;
  uniform float uHatchK;
  uniform float uScreenW;
  uniform float uIsWater;
  uniform float uTime;
  varying vec3 vColor;
  varying vec3 vWorldPos;
  varying vec3 vWorldNorm;
  varying float vAo;
  varying vec4 vLightClip;

  const int SH_TAPS = 12;

  float unpackDepth16(vec2 rg) { return rg.r + rg.g / 255.0; }

  // 1 = lit at one shadow-map tap; the bias is in the map's normalised depth.
  float litAt(vec2 uv, float z) { return step(z - 0.0036, unpackDepth16(texture2D(tShadow, uv).rg)); }

  // Shadow-map coordinates; z > 1 flags a point outside the map (always lit).
  vec3 shadowCoord(vec4 clip) {
    vec3 proj = clip.xyz / max(clip.w, 0.0001) * 0.5 + 0.5;
    bool outside = proj.x < 0.01 || proj.x > 0.99 || proj.y < 0.01 || proj.y > 0.99 || proj.z > 0.99;
    return outside ? vec3(0.0, 0.0, 2.0) : proj;
  }

  float sampleBinaryShadow(vec3 proj) {
    float lit = litAt(proj.xy, proj.z);
    lit += litAt(proj.xy + vec2(uShadowTexel.x, 0.0), proj.z);
    lit += litAt(proj.xy - vec2(uShadowTexel.x, 0.0), proj.z);
    lit += litAt(proj.xy + vec2(0.0, uShadowTexel.y), proj.z);
    lit += litAt(proj.xy - vec2(0.0, uShadowTexel.y), proj.z);
    return smoothstep(0.32, 0.68, lit / 5.0);
  }

  // Vogel disk tap i of n, rotated by rot.
  vec2 vogel(int i, float n, float rot) {
    float a = float(i) * 2.399963 + rot;
    return vec2(cos(a), sin(a)) * sqrt((float(i) + 0.5) / n);
  }

  // Soft edge: SH_TAPS Vogel taps over uShadowRadius shadow texels, the disk turned per pixel by interleaved gradient noise.
  float sampleSoftShadow(vec3 proj) {
    float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    float lit = 0.0;
    for (int i = 0; i < SH_TAPS; i++) lit += litAt(proj.xy + vogel(i, float(SH_TAPS), ign * 6.2831853) * uShadowRadius * uShadowTexel, proj.z);
    return smoothstep(0.0, 1.0, lit / float(SH_TAPS));
  }

  float sampleShadow(vec4 clip) {
    vec3 proj = shadowCoord(clip);
    if (proj.z > 1.0) return 1.0;
    return uShadowSoft > 0.5 ? sampleSoftShadow(proj) : sampleBinaryShadow(proj);
  }

  // Light left at one band edge. Hard: step on min(sun, shadow). Soft light: the sun term crosses the edge over +-uBandSoft on a
  // wrapped N.L; soft shadow: the PCF fraction itself is the shadow term. Both off = the original flat step.
  float bandLit(float edge, float ndotl, float shL, float sh, float fw) {
    if (uLightSoft < 0.5 && uShadowSoft < 0.5) return smoothstep(edge - fw, edge + fw, min(ndotl, shL));
    float wrap = uBandSoft * 0.5;
    float w = uLightSoft > 0.5 ? uBandSoft : clamp(fwidth(ndotl) * 1.35, 0.014, 0.055);
    float sun = smoothstep(edge - w, edge + w, uLightSoft > 0.5 ? (ndotl + wrap) / (1.0 + wrap) : ndotl);
    float shadow = uShadowSoft > 0.5 ? sh : smoothstep(edge - fw, edge + fw, shL);
    return min(sun, shadow);
  }

  // Pen lines; their half-width scales with cover (0..1) so hatching thins out toward the edge of a soft shadow.
  float hatchPattern(vec3 wp, vec3 n, float cover) {
    vec3 an = abs(normalize(n));
    vec2 p = an.y > 0.55 ? wp.xz : (an.x > an.z ? wp.zy : wp.xy);
    float phase = (p.x * 1.15 + p.y * 0.85) * 4.2;
    float w = abs(fract(phase) - 0.5) * 2.0;
    float fw = max(fwidth(w) * 1.35, 0.06);
    float lw = 0.18 * mix(0.45, 1.0, cover);
    return 1.0 - smoothstep(lw - fw, lw + fw, w);
  }

  void main() {
    float sh = sampleShadow(vLightClip);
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
    float shL = mix(-0.35, 1.0, sh);
    float fw = clamp(fwidth(min(ndotl, shL)) * 1.35, 0.014, 0.055);
    vec3 col;
    float deepMask;

    if (uBandMode < 2.5) {
      float lit = bandLit(0.06, ndotl, shL, sh, fw);
      col = mix(vColor * uShadowTint, vColor * uLitTint, lit);
      deepMask = 1.0 - lit;
    } else {
      float b0 = bandLit(-0.08, ndotl, shL, sh, fw);
      float b1 = bandLit(0.42, ndotl, shL, sh, fw);
      vec3 shCol = vColor * uShadowTint;
      vec3 midCol = vColor * uMidTint;
      vec3 litCol = vColor * uLitTint;
      col = mix(shCol, mix(midCol, litCol, b1), b0);
      deepMask = 1.0 - b0;
    }

    // Contact / crevice AO as clean graphic step, never noisy grain
    float aoStep = mix(0.76, 1.0, smoothstep(0.28, 0.62, vAo));
    col *= aoStep;

    // Desktop-only pen hatching inside deep shadows. cover follows the (soft) shadow term itself, so lines live only where it
    // is mostly dark and fade out across the penumbra instead of leaking past it; uHatchK is the strength (0 = off).
    float desktop = smoothstep(640.0, 740.0, uScreenW);
    float cover = smoothstep(0.4, 0.95, deepMask);
    float h = hatchPattern(vWorldPos, n, cover);
    col = mix(col, col * (uShadowDeep / max(uShadowTint, vec3(0.08))), cover * h * uHatchK * desktop);
    gl_FragColor = vec4(col, 1.0);
  }
`;

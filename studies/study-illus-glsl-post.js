// GLSL for the Study #1 sun depth, edge-id and ink composite passes.
export const SUN_DEPTH_VERT = `
  varying float vDepth;
  void main() {
    vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    vDepth = clip.z * 0.5 + 0.5;
    gl_Position = clip;
  }
`;

export const SUN_DEPTH_FRAG = `
  precision highp float;
  varying float vDepth;
  void main() {
    float v = clamp(vDepth, 0.0, 1.0) * 255.0;
    gl_FragColor = vec4(floor(v) / 255.0, fract(v), 0.0, 1.0);
  }
`;

export const EDGE_VERT = `
  varying vec3 vViewNorm;
  void main() {
    vViewNorm = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const EDGE_FRAG = `
  precision highp float;
  uniform float uObjId;
  varying vec3 vViewNorm;
  void main() {
    gl_FragColor = vec4(normalize(vViewNorm) * 0.5 + 0.5, clamp(uObjId / 255.0, 0.0, 1.0));
  }
`;
export const COMP_VERT = `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

export const COMP_FRAG = `
  precision highp float;
  uniform sampler2D tBeauty;
  uniform sampler2D tEdge;
  uniform sampler2D tDepth;
  uniform vec2 uTexel;
  uniform vec3 uSkyTop;
  uniform vec3 uSkyBot;
  uniform vec3 uInkColor;
  uniform float uLineScale;
  uniform float uPureBlack;
  uniform float uDpr;
  varying vec2 vUv;

  vec3 toSRGB(vec3 c) {
    vec3 x = clamp(c, 0.0, 1.0);
    return mix(x * 12.92, 1.055 * pow(x, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), x));
  }

  float tierFromId(float idNorm) {
    float id = idNorm * 255.0;
    if (id >= 0.5 && id < 39.5) return 0.0;
    if (id < 119.5) return 1.0;
    return 2.0;
  }

  float edgeAt(vec2 uv, vec2 s1, out float tier) {
    vec4 e00 = texture2D(tEdge, uv);
    vec4 e10 = texture2D(tEdge, uv + vec2(s1.x, 0.0));
    vec4 e01 = texture2D(tEdge, uv + vec2(0.0, s1.y));
    vec4 e11 = texture2D(tEdge, uv + s1);

    float d00 = texture2D(tDepth, uv).r;
    float d10 = texture2D(tDepth, uv + vec2(s1.x, 0.0)).r;
    float d01 = texture2D(tDepth, uv + vec2(0.0, s1.y)).r;
    float d11 = texture2D(tDepth, uv + s1).r;

    float idEdge = step(0.002, max(abs(e00.a - e11.a), abs(e01.a - e10.a)));
    float depthEdge = smoothstep(0.011, 0.024, max(abs(d00 - d11), abs(d01 - d10)));
    vec3 n00 = e00.rgb * 2.0 - 1.0, n10 = e10.rgb * 2.0 - 1.0;
    vec3 n01 = e01.rgb * 2.0 - 1.0, n11 = e11.rgb * 2.0 - 1.0;
    float normalEdge = smoothstep(0.46, 0.74, max(length(n00 - n11), length(n01 - n10)));

    float minD = d00;
    float fgId = e00.a;
    if (d10 < minD) { minD = d10; fgId = e10.a; }
    if (d01 < minD) { minD = d01; fgId = e01.a; }
    if (d11 < minD) { fgId = e11.a; }
    tier = tierFromId(fgId);

    if (tier < 0.5) return max(idEdge, depthEdge);
    return max(idEdge, max(depthEdge, normalEdge));
  }

  float sampleRing(vec2 uv, vec2 s1, float r, float centerTier) {
    float m = 0.0;
    for (int i = 0; i < 8; i++) {
      vec2 dir = i == 0 ? vec2(1.0, 0.0) : i == 1 ? vec2(-1.0, 0.0) :
                 i == 2 ? vec2(0.0, 1.0) : i == 3 ? vec2(0.0, -1.0) :
                 i == 4 ? vec2(0.7071, 0.7071) : i == 5 ? vec2(-0.7071, 0.7071) :
                 i == 6 ? vec2(0.7071, -0.7071) : vec2(-0.7071, -0.7071);
      float st;
      float e = edgeAt(uv + dir * (r * s1), s1, st);
      // Keep pure ground-to-ground creases thinner without clipping actor/arch contours
      float allow = (centerTier < 0.5 && st < 0.5) ? 0.55 : 1.0;
      m = max(m, e * allow);
    }
    return m;
  }

  void main() {
    vec4 b = texture2D(tBeauty, vUv);
    vec3 sky = mix(uSkyBot, uSkyTop, smoothstep(0.08, 0.92, vUv.y));
    vec3 base = b.rgb + sky * (1.0 - b.a);

    vec2 s1 = uTexel * clamp(uDpr, 1.0, 1.5);
    float tierC;
    float ink = edgeAt(vUv, s1, tierC);

    if (uLineScale <= 1.05) {
      ink *= clamp(uLineScale, 0.5, 1.0);
    } else {
      float rad = (uLineScale - 1.0) * 0.5 * (tierC < 0.5 ? 0.65 : 1.0);
      ink = max(ink, sampleRing(vUv, s1, rad, tierC));
      if (uLineScale > 1.85) {
        ink = max(ink, sampleRing(vUv, s1, rad * 0.5, tierC));
      }
    }

    ink = smoothstep(0.20, 0.55, ink);
    vec3 inkCol = mix(uInkColor, vec3(0.003, 0.002, 0.005), uPureBlack);
    vec3 outCol = mix(base, inkCol, ink * 0.98);
    gl_FragColor = vec4(toSRGB(outCol), 1.0);
  }
`;

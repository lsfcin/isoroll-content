// GLSL for the Study #2 depth-pack, edge G-buffer, inverted-hull and edge-mask passes.
import { OLGAP_MASK } from './toon-glsl-olgap.js';
// Alpha cut-out: a material compiled with the ALPHA_CUTOUT define also samples tAlbedo and discards texels under ALPHA_CUT,
// the same test as the beauty pass; materials without the define compile no texture read and no discard.
export const ALPHA_CUT = 0.35;
export const ALPHA_DECLS = `
  #ifdef ALPHA_CUTOUT
  uniform sampler2D tAlbedo;
  varying vec2 vUv;
  #endif
`;
export const ALPHA_TEST = `
  #ifdef ALPHA_CUTOUT
  if (texture2D(tAlbedo, vUv).a < ${ALPHA_CUT.toFixed(2)}) discard;
  #endif
`;
const ALPHA_VARYING = `
  #ifdef ALPHA_CUTOUT
  varying vec2 vUv;
  #endif
`;
const ALPHA_VUV = `
    #ifdef ALPHA_CUTOUT
    vUv = uv;
    #endif
`;

// Shared depth packer that works identically for orthographic sun AND perspective point-light cameras
export const DEPTH_PACK_VERT = `
  varying vec2 vClipZW;${ALPHA_VARYING}
  void main() {${ALPHA_VUV}
    vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    vClipZW = clip.zw;
    gl_Position = clip;
  }
`;

export const DEPTH_PACK_FRAG = `
  precision highp float;
  varying vec2 vClipZW;${ALPHA_DECLS}
  void main() {${ALPHA_TEST}
    float ndcZ = vClipZW.x / max(vClipZW.y, 0.0001);
    float v = clamp(ndcZ * 0.5 + 0.5, 0.0, 1.0) * 255.0;
    gl_FragColor = vec4(floor(v) / 255.0, fract(v), 0.0, 1.0);
  }
`;

export const EDGE_VERT = `
  varying vec3 vViewNorm;${ALPHA_VARYING}
  void main() {${ALPHA_VUV}
    vViewNorm = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const EDGE_FRAG = `
  precision highp float;
  uniform float uObjId;
  varying vec3 vViewNorm;${ALPHA_DECLS}
  void main() {${ALPHA_TEST}
    gl_FragColor = vec4(normalize(vViewNorm) * 0.5 + 0.5, clamp(uObjId / 255.0, 0.0, 1.0));
  }
`;

export const HULL_VERT = `
  attribute vec3 aSmoothNormal;
  attribute vec3 color;
  uniform float uHullWorldWidth;
  varying vec3 vColor;
  void main() {
    vColor = color;
    vec3 extrudeN = length(aSmoothNormal) > 0.01 ? normalize(aSmoothNormal) : normalize(normal);
    vec3 displaced = position + extrudeN * uHullWorldWidth;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
  }
`;

export const HULL_FRAG = `
  precision highp float;
  uniform vec3 uInkColor;
  uniform float uTintStrength;
  varying vec3 vColor;
  void main() {
    vec3 satTint = clamp(pow(max(vColor, vec3(0.01)), vec3(1.15)) * 0.52, 0.0, 1.0);
    gl_FragColor = vec4(mix(uInkColor, satTint, uTintStrength), 1.0);
  }
`;

// Shared by the mask, composite and FXAA full-screen passes (byte-identical in all three originals)
export const FULLSCREEN_VERT = `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

export const MASK_FRAG = `
  precision highp float;
  uniform sampler2D tEdge;
  uniform sampler2D tDepth;
  uniform vec2 uTexel;
  uniform float uDpr;
  uniform float uOutlineMode; // 0:tinted, 1:hull, 2:dark, 3:off
  uniform float uWorldOutline;
  uniform float uHierarchyOn;
  uniform float uSilBoost;
  varying vec2 vUv;
  ${OLGAP_MASK}

  float tierFromId(float idNorm) {
    float id = idNorm * 255.0;
    if (id >= 0.5 && id < 39.5) return 0.0; // ground / steps
    if (id < 119.5) return 1.0;            // props / architecture
    return 2.0;                            // actors
  }

  void main() {
    vec2 s1 = uTexel * clamp(uDpr, 1.0, 1.5);
    vec4 e00 = texture2D(tEdge, vUv);
    vec4 e10 = texture2D(tEdge, vUv + vec2(s1.x, 0.0));
    vec4 e01 = texture2D(tEdge, vUv + vec2(0.0, s1.y));
    vec4 e11 = texture2D(tEdge, vUv + s1);

    float d00 = texture2D(tDepth, vUv).r;
    float d10 = texture2D(tDepth, vUv + vec2(s1.x, 0.0)).r;
    float d01 = texture2D(tDepth, vUv + vec2(0.0, s1.y)).r;
    float d11 = texture2D(tDepth, vUv + s1).r;

    float idEdge = step(0.002, max(abs(e00.a - e11.a), abs(e01.a - e10.a)));
    float depthEdge = smoothstep(0.011, 0.024, max(abs(d00 - d11), abs(d01 - d10)));
    vec3 n00 = e00.rgb * 2.0 - 1.0, n10 = e10.rgb * 2.0 - 1.0;
    vec3 n01 = e01.rgb * 2.0 - 1.0, n11 = e11.rgb * 2.0 - 1.0;
    float normalEdge = smoothstep(0.48, 0.76, max(length(n00 - n11), length(n01 - n10)));

    float minD = d00;
    float fgId = e00.a;
    vec2 fgOff = vec2(0.0, 0.0);
    if (d10 < minD) { minD = d10; fgId = e10.a; fgOff = vec2(1.0, 0.0); }
    if (d01 < minD) { minD = d01; fgId = e01.a; fgOff = vec2(0.0, 1.0); }
    if (d11 < minD) { fgId = e11.a; fgOff = vec2(1.0, 1.0); }

    float tier = tierFromId(fgId);
    float intMul = uHierarchyOn > 0.5 ? 0.56 : 1.0;
    float edge = 0.0;
    if (tier < 0.5) {
      edge = max(depthEdge, idEdge * intMul) * 0.55 * uWorldOutline;
    } else if (tier < 1.5) {
      edge = max(depthEdge, max(idEdge, normalEdge * 0.72) * intMul) * uWorldOutline;
    } else {
      // Actors: zero internal normal creases; outer depth silhouette stronger than interior part seams
      float actorAllowed = abs(uOutlineMode - 1.0) < 0.25 ? 0.0 : 1.0;
      float outerEdge = depthEdge * (1.0 + uSilBoost * 0.35);
      edge = max(outerEdge, idEdge * (uHierarchyOn > 0.5 ? 0.68 : 1.0)) * actorAllowed;
    }

    gl_FragColor = vec4(clamp(edge, 0.0, 1.0), olgapActorChannel(step(1.5, tier), d00, d10, d01, d11), fgOff.x, fgOff.y);
  }
`;

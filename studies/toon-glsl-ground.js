// GLSL for the Study #2 ground shadow bake (shedge=ch): the bake pass and the one-tap lookup the beauty pass reads
import { PCSS_CHAIN } from './toon-glsl-shadows.js';

export const GROUND_HALF = 7; // the bake covers world x and z in [-7, 7] m
export const GROUND_CAM = { y: 8, near: 0.1, far: 12 }; // height pass: ortho camera straight down, depth range = far - near
const BAKE_TAPS = { search: 24, filter: 48 }; // it runs once per static redraw, so many taps are fine

// Beauty side: x = baked sun visibility, y = 1 when this receiver is covered, z = the baked shadow opacity (sunfade). Covered = a static receiver facing up whose height
// matches the baked one; walls, undersides, actors and anything beyond the texture fall back to the live path.
export const GROUND_LOOKUP = `  uniform sampler2D tGround;
  uniform float uGroundOn;

  vec3 groundShadow(vec3 geoN) {
    vec2 uv = vec2(vWorldPos.x + ${GROUND_HALF.toFixed(1)}, ${GROUND_HALF.toFixed(1)} - vWorldPos.z) / ${(2 * GROUND_HALF).toFixed(1)};
    bool outside = uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0;
    if (uGroundOn < 0.5 || uIsActor > 0.5 || geoN.y < 0.8 || outside) return vec3(1.0, 0.0, 1.0);
    vec3 baked = texture2D(tGround, uv).rgb;
    return vec3(baked.x, step(abs(baked.y - vWorldPos.y), 0.04), baked.z);
  }

`;

export const GROUND_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

// R = sun visibility of the topmost surface at this xz (PCSS against the static sun map), G = its height (-100: nothing there), B = the shadow's faded opacity (1 with sunfade off).
export const GROUND_FRAG = `
  precision highp float;
  uniform sampler2D tHeight; // packed depth seen from above
  uniform sampler2D tShadow;
  uniform mat4 uLightVP;
  uniform vec2 uSunTexel;
  uniform vec4 uSunMap;
  uniform float uSunBias;
  uniform vec3 uSunFade; // (sunfade, sunfloor, sunreach)
  varying vec2 vUv;
${PCSS_CHAIN}
  void main() {
    float depth = unpackDepth16(texture2D(tHeight, vUv).rg);
    if (depth > 0.9999) { gl_FragColor = vec4(1.0, -100.0, 1.0, 1.0); return; }
    float y = ${GROUND_CAM.y.toFixed(1)} - ${GROUND_CAM.near.toFixed(1)} - depth * ${(GROUND_CAM.far - GROUND_CAM.near).toFixed(1)};
    vec2 xz = vec2(vUv.x * 2.0 - 1.0, 1.0 - vUv.y * 2.0) * ${GROUND_HALF.toFixed(1)};
    vec4 clip = uLightVP * vec4(xz.x, y + 0.025, xz.y, 1.0); // the beauty pass's 0.025 normal offset, straight up
    vec3 proj = clip.xyz / clip.w * 0.5 + 0.5;
    bool outside = proj.x < 0.01 || proj.x > 0.99 || proj.y < 0.01 || proj.y > 0.99 || proj.z > 0.99;
    vec2 litBlocker = outside ? vec2(1.0, -1.0) : pcssLitBlocker(tShadow, uSunMap, proj.xy, proj.z, uSunTexel, uSunBias, ${BAKE_TAPS.search}, ${BAKE_TAPS.filter});
    float opacity = uSunFade.x > 0.5 ? fadeOpacity(uSunMap, litBlocker.y, proj.z, uSunBias, uSunFade.y, uSunFade.z) : 1.0; // baked beside the lit part: ch matches the live path
    gl_FragColor = vec4(litBlocker.x, y, opacity, 1.0);
  }
`;

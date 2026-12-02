// GLSL for the Study #2 beauty pass, part 2: fragment main (albedo, normals, water, cel shading) joined into BEAUTY_FRAG.
import { BEAUTY_FRAG_DECLS, BEAUTY_FRAG_POINT } from './toon-glsl-beauty-lib.js';
import { SHADOW_FRAG } from './toon-glsl-shadows.js';
import { STYLE_FRAG } from './toon-glsl-style.js';
import { WARM_FRAG } from './toon-glsl-warm.js';
import { CLOUDSH_FRAG } from './toon-glsl-cloudsh.js';
import { GROUND_LOOKUP } from './toon-glsl-ground.js';
import { ALPHA_CUT } from './toon-glsl-gbuffer.js';
import { TERRACE_FRAG } from './toon-glsl-terrace.js';
import { ILM_FRAG } from './toon-glsl-ilm.js';

const BEAUTY_FRAG_SURFACE = `  void main() {
    vec2 uvEff = vUv;
    vec3 geoN = normalize(vGeoNorm);
    if (uHasNormal > 0.5 && uNormalOn > 0.5 && geoN.y > 0.80 && uParallax > 0.001) {
      float h0 = texture2D(tNormal, vUv).a;
      vec2 vDirXZ = normalize(uViewDir.xz + vec2(1e-4));
      uvEff = vUv + vDirXZ * (h0 - 0.5) * uParallax;
    }

    vec4 albTex = uHasAlbedo > 0.5 ? texture2D(tAlbedo, uvEff) : vec4(1.0);
#ifdef ALPHA_CUTOUT
    if (albTex.a < ${ALPHA_CUT.toFixed(2)}) discard;
#endif
    vec3 texLin = max(albTex.rgb, vec3(0.0001));
    vec3 baseAlb = vColor * mix(vec3(1.0), texLin, uHasAlbedo);

    if (uAntiRepeat > 0.5) {
      vec2 macroCell = floor(vWorldPos.xz * 0.55);
      float macroHash = fract(sin(dot(macroCell, vec2(127.1, 311.7))) * 43758.5453);
      baseAlb *= mix(0.88, 1.08, macroHash);
    }

    if (vEmissive > 0.5) {
      vec3 em = mix(baseAlb * 1.38, vec3(1.22, 1.18, 1.12), uHitFlash);
      gl_FragColor = vec4(em, 1.0);
      return;
    }

    vec3 nShade = normalize(vShadeNorm);
    vec2 nmXY = vec2(0.0);
    float hVal = 0.5;
    if (uHasNormal > 0.5 && uNormalOn > 0.5) {
      vec4 nmH = texture2D(tNormal, uvEff);
      nmXY = (nmH.xy * 2.0 - 1.0) * uNormalScale;
      hVal = nmH.a;
      if (geoN.y > 0.80) {
        nShade = normalize(vec3(nShade.x + nmXY.x, nShade.y, nShade.z + nmXY.y));
      } else {
        nShade = normalize(nShade + vec3(nmXY.x * 0.45, nmXY.y * 0.45, 0.0));
      }
    }
    if (uTerrace > 0.5) nShade = terraceNormal(nShade); // after the normal map; geoN (shadow offset, facing) stays smooth
    float sh = sampleSunShadow(vLightClip, vDynClip, geoN);
    if (uCloudSh > 0.5) sh *= cloudLit(vWorldPos); // a cloud is one more sun occluder: same band, colour and edge style as a cast shadow
    float shEff = mix(sh, max(sh, 0.72), uFaceLift);

    vec3 ptAcc = vec3(0.0);
    if (uLocalLightsOn > 0.5) {
      ptAcc += evalOnePointLight(tPtShadow0, tPtDyn0, vPtClip0, vPtDynClip0, uPtPos0, uPtCol0, geoN, nShade, baseAlb);
      ptAcc += evalOnePointLight(tPtShadow1, tPtDyn1, vPtClip1, vPtDynClip1, uPtPos1, uPtCol1, geoN, nShade, baseAlb);
    }

    if (uIsWater > 0.5) {
      vec3 wBase = mix(uWaterColor * uShadowTint * 1.45, uWaterColor * uLitTint, mix(0.35, 1.0, sh));
      wBase += ptAcc * 0.65;
      float r = length(vWorldPos.xz);
      float wCell = floor(vWorldPos.z * 0.90);
      float wShift = fract(wCell * 0.41) * 3.0;
      float lineX = fract(vWorldPos.x * 0.36 + wShift + uTime * 0.08);
      float lineZ = abs(fract(vWorldPos.z * 0.90) - 0.5);
      float ripple = step(0.16, lineX) * step(lineX, 0.42) * (1.0 - smoothstep(0.025, 0.055, lineZ));
      float shore = 1.0 - smoothstep(0.05, 0.21, vAo);
      vec3 wc = mix(wBase, uWaterFoam, max(shore * 0.88, ripple * 0.34));
      float horizonFade = 1.0 - smoothstep(7.4, 14.5, r);
      gl_FragColor = vec4(wc, horizonFade);
      return;
    }

`;

// Cel bands of the beauty pass: the colour and lit amount of a surface whose light reads L (2 or 3 bands, uBands). The colour cuts at the shadow
// band edge in the shadow style (shadeCut, toon-glsl-style.js); the lit amount (alpha) stays the plain step, which later effects are gated by.
const BEAUTY_CEL_BANDS = `  vec4 celBands(float L, vec3 baseAlb, vec3 shadowShade) {
    float fw = bandWidth(L);
    if (uBands < 2.5) {
      float lit = bandStep(L, 0.05, fw);
      return vec4(mix(baseAlb * shadowShade, baseAlb * uLitTint, shadeCut(L, 0.05, fw)), lit);
    }
    float b0 = bandStep(L, -0.08, fw);
    float b1 = bandStep(L, 0.38, fw);
    return vec4(mix(baseAlb * shadowShade, mix(baseAlb * uMidTint, baseAlb * uLitTint, b1), shadeCut(L, -0.08, fw)), b0);
  }

`;

const BEAUTY_FRAG_CEL = `    vec3 sun = normalize(uSunDir);
    float ndotl = dot(nShade, sun) + ilmShift(); // ILM: shifts the cel edge per vertex (spec stays gated by vSpecMask and lit)
    float ndotlEff = mix(ndotl, max(ndotl, -0.05), uFaceLift * 0.45);
    float L = min(ndotlEff, mix(-0.32, 1.0, shEff));
    float fw = clamp(fwidth(L) * 1.15, 0.008, 0.032);
    vec3 shadowShade = warmShade(mix(uShadowTint, uShadowTint * 0.42, uInkCrush), castShare(shEff, ndotlEff));
    vec4 cel = celBands(L, baseAlb, shadowShade); // rgb = colour, a = lit
    vec3 col = cel.rgb;
    float lit = cel.a;

    // Hard cel-shaded normal + height (alpha) micro-relief on floors and stone surfaces
    if (uHasNormal > 0.5 && uNormalOn > 0.5) {
      float slope = dot(nmXY, normalize(sun.xz + vec2(1e-4)));
      float groove = smoothstep(0.32, 0.14, hVal);
      float crevice = max(smoothstep(-0.16, -0.34, slope) * (1.0 - step(0.85, hVal)), groove);
      float ridge = smoothstep(0.24, 0.40, slope) * step(0.68, hVal) * (1.0 - groove) * lit;
      col = mix(col, min(baseAlb, vec3(0.20)) * shadowShade * 0.65, groove * 0.88);
      col = mix(col, baseAlb * shadowShade * 0.90, crevice * (1.0 - groove) * 0.68);
      col = mix(col, baseAlb * uLitTint * 1.22, ridge * 0.42);
    }

    if (uDappledOn > 0.5) {
      float dap = sin(vWorldPos.x * 1.35 + 0.3) * cos(vWorldPos.z * 1.25 - 0.4)
                + 0.45 * sin((vWorldPos.x - vWorldPos.z) * 2.1);
      float dapMask = smoothstep(0.28, 0.56, dap) * sh;
      col = mix(col, baseAlb * uLitTint * 1.16, dapMask * 0.42);
    }

    // Hard stepped bounce inside shadow cavities (zero smooth cosine gradient)
    col += baseAlb * uBounceTint * step(0.35, -nShade.y) * (1.0 - lit) * 0.16;

    // Hard contact crevice AO step (deepened under Hades ink crush)
    float aoFw = clamp(fwidth(vAo) * 1.2, 0.01, 0.04);
    float aoFloor = mix(0.76, 0.36, uInkCrush);
    col *= mix(aoFloor, 1.0, smoothstep(0.32 - aoFw, 0.32 + aoFw, vAo));

    // Hard-stepped narrow terminator strip (zero smooth Gaussian fade)
    float termBand = smoothstep(-0.02 - fw, -0.02 + fw, L) * (1.0 - smoothstep(0.07 - fw, 0.07 + fw, L)) * step(0.25, shEff);
    col = mix(col, col * uTermColor * 1.22 + uTermColor * 0.14, termBand * mix(0.22, 0.78, uIsActor) * uTermOn);

    // Real shadowed quantized cel local point lights
    col += ptAcc;

    // Hard orthographic rim light using view-space normal Z
    vec3 vn = normalize(vViewShadeNorm);
    float fres = 1.0 - max(vn.z, 0.0);
    float rimFw = clamp(fwidth(fres) * 1.2, 0.01, 0.04);
    float rimMask = smoothstep(uRimThresh - rimFw, uRimThresh + rimFw, fres);
    col = mix(col, max(col, uRimColor), rimMask * lit * mix(0.10, 0.85, uIsActor) * uRimOn);

    // Hard stepped cel specular
    vec3 H = normalize(sun + normalize(uViewDir));
    float sp = pow(max(dot(nShade, H), 0.0), 18.0);
    float spFw = clamp(fwidth(sp) * 1.2, 0.01, 0.04);
    float specStep = smoothstep(0.74 - spFw, 0.74 + spFw, sp) * step(0.35, vSpecMask) * lit * uSpecOn;
    col += uSpecColor * specStep * 0.65;

    // 5-step hit-juice white flash on struck target
    col = mix(col, vec3(1.20, 1.16, 1.08), uHitFlash);
    gl_FragColor = vec4(col, 1.0);
  }
`;

export { BEAUTY_VERT } from './toon-glsl-beauty-lib.js';
export const BEAUTY_FRAG = BEAUTY_FRAG_DECLS + TERRACE_FRAG + ILM_FRAG + GROUND_LOOKUP + STYLE_FRAG + WARM_FRAG + CLOUDSH_FRAG + SHADOW_FRAG + BEAUTY_FRAG_POINT + BEAUTY_CEL_BANDS + BEAUTY_FRAG_SURFACE + BEAUTY_FRAG_CEL;

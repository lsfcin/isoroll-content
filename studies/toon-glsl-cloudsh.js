// GLSL for the Study #2 ground cloud shadows (cloudsh, cloudshcover, cloudsize, cloudspeed, cloudtaps): the cloud mask (toon-cloud-tex.js) read in world space, as a drifting extra occluder of the sun.
// Declares its uniforms; read by the beauty main, which multiplies the sun visibility by it. Joined after SHADOW_FRAG (shedge, shrad, the sun map texel, Vogel disk).
export const CLOUDSH_FRAG = `  uniform sampler2D tCloud;
  uniform float uCloudSh; // cloudsh: 0 off, 1 on
  uniform float uCloudShCover; // cloudshcover: covered fraction of the ground, 0-1 (the mask is histogram-flat)
  uniform float uCloudSize; // cloudsize: width of one mask tile in metres (the tile is 2:1, so its height is half)
  uniform float uCloudDrift; // accumulated rightwards drift in metres (integrated in JS from cloudspeed)
  uniform float uCloudTaps; // cloudtaps: 0 = 12 Vogel taps, 1 = one read, 2 = one read with a wider edge

  const float CLOUD_EDGE = 0.08; // mask-space width of a cloud edge

  // 1 = clear at ground-plane point xz (metres), 0 = under a cloud, with mask-space half-width \`edge\`.
  float cloudAtEdge(vec2 xz, float edge) {
    float m = texture2D(tCloud, xz / vec2(uCloudSize, 0.5 * uCloudSize) + vec2(uCloudDrift / uCloudSize, 0.0)).r;
    float thr = 1.0 - uCloudShCover;
    return 1.0 - smoothstep(thr - edge, thr + edge, m);
  }

  // 1 = clear at ground-plane point xz (metres), 0 = under a cloud.
  float cloudAt(vec2 xz) {
    return cloudAtEdge(xz, CLOUD_EDGE);
  }

  // Sun visibility factor from the clouds above point p: 1 = clear, 0 = under a cloud. p slides along the sun ray down to the ground plane, so a roof
  // or a wall shades where its own height puts it. The ramp is fed to the shadow band (L), so the edge is drawn in the brush shadow style.
  // cloudtaps=1: one read; cloudtaps=1w: one read with edge widened by radM / uCloudSize; cloudtaps=12 (default) + shedge=soft: mean over 12 turned Vogel taps, radius shrad texels in metres.
  float cloudLit(vec3 p) {
    vec2 xz = p.xz - uSunDir.xz / max(uSunDir.y, 0.25) * p.y;
    if (uCloudTaps > 0.5 && uCloudTaps < 1.5) return cloudAt(xz);
    if (uShEdge < 0.5) return cloudAt(xz);
    float radM = uShRad * uSunTexel.x / max(uSunMap.z, 1e-4);
    if (uCloudTaps > 1.5) return cloudAtEdge(xz, CLOUD_EDGE + radM / uCloudSize);
    float rot = softRot();
    float lit = 0.0;
    for (int i = 0; i < SOFT_TAPS; i++) lit += cloudAt(xz + vogelTap(i, SOFT_TAPS, 0.5, rot) * radM);
    return smoothstep(0.0, 1.0, lit / float(SOFT_TAPS));
  }
`;

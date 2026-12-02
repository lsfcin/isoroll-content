// GLSL for the Study #2 ground cloud shadows (cloudsh, cloudshcover): the sky's cloud mask read in world space, as a drifting extra occluder of the sun.
// Declares its uniforms; read by the beauty main, which multiplies the sun visibility by it. tCloud is the texture the sky pass already owns (shared uniform).
export const CLOUDSH_FRAG = `  uniform sampler2D tCloud;
  uniform float uCloudSh; // cloudsh: 0 off, 1 on
  uniform float uCloudShCover; // cloudshcover: covered fraction of the ground, 0-1 (the mask is histogram-flat)

  const vec2 CLOUD_TILE_M = vec2(28.0, 14.0); // one mask tile in metres (2:1, square texels): blobs a few metres wide, several in view
  const float CLOUD_DRIFT = 0.006; // tiles per second, rightwards like the sky's clouds
  const float CLOUD_EDGE = 0.08; // mask-space width of a cloud edge: wide enough for the dots style's shade ramp, the flat style still cuts it crisp

  // Sun visibility factor from the clouds above point p: 1 = clear, 0 = under a cloud. p slides along the sun ray down to the ground plane, so a roof
  // or a wall shades where its own height puts it. The ramp is fed to the shadow band (L), so the edge is drawn in the shadow style (flat, dots, brush).
  float cloudLit(vec3 p) {
    vec2 xz = p.xz - uSunDir.xz / max(uSunDir.y, 0.25) * p.y;
    float m = texture2D(tCloud, xz / CLOUD_TILE_M + vec2(uTime * CLOUD_DRIFT, 0.0)).r;
    float thr = 1.0 - uCloudShCover;
    return 1.0 - smoothstep(thr - CLOUD_EDGE, thr + CLOUD_EDGE, m);
  }
`;

// GLSL for Study #2 ink-tile classification (16x16 max mask, min/max depth) and 3x3 tile dilation.
export const INK_TILE_SIZE = 16;

export const INK_TILE_CLASSIFY_FRAG = `
  precision highp float;
  uniform sampler2D tMask;
  uniform sampler2D tDepth;
  uniform vec2 uInkSize;

  void main() {
    ivec2 tile = ivec2(gl_FragCoord.xy);
    ivec2 base = tile * ${INK_TILE_SIZE};
    ivec2 maxCoord = max(ivec2(uInkSize) - 1, ivec2(0));
    float maxM = 0.0;
    float minD = 1.0;
    float maxD = 0.0;
    for (int y = 0; y < ${INK_TILE_SIZE}; y++) {
      for (int x = 0; x < ${INK_TILE_SIZE}; x++) {
        ivec2 p = clamp(base + ivec2(x, y), ivec2(0), maxCoord);
        float m = texelFetch(tMask, p, 0).r;
        float d = texelFetch(tDepth, p, 0).r;
        maxM = max(maxM, m);
        minD = min(minD, d);
        maxD = max(maxD, d);
      }
    }
    gl_FragColor = vec4(maxM, minD, maxD, 1.0);
  }
`;

export const INK_TILE_DILATE_FRAG = `
  precision highp float;
  uniform sampler2D tTiles;
  uniform vec2 uTileSize;

  void main() {
    ivec2 tile = ivec2(gl_FragCoord.xy);
    ivec2 maxTile = max(ivec2(uTileSize) - 1, ivec2(0));
    float maxM = 0.0;
    float minD = 1.0;
    float maxD = 0.0;
    for (int dy = -1; dy <= 1; dy++) {
      for (int dx = -1; dx <= 1; dx++) {
        ivec2 t = clamp(tile + ivec2(dx, dy), ivec2(0), maxTile);
        vec4 v = texelFetch(tTiles, t, 0);
        maxM = max(maxM, v.r);
        minD = min(minD, v.g);
        maxD = max(maxD, v.b);
      }
    }
    gl_FragColor = vec4(maxM, minD, maxD, 1.0);
  }
`;

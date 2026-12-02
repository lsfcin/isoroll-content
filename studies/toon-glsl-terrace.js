// GLSL for terraced normals (terrace=1): snaps the shade normal to a grid of angles so curves light in flat facets, like painted planes.
// The grid is fixed in world space (elevation and azimuth, in steps of 90 deg / uTerraceN) and not tied to the light: a cut around the
// sun would only repeat the cel bands. Axis-aligned normals (flat floors, walls) land exactly on the grid, so they stay unchanged.
export const TERRACE_FRAG = `  uniform float uTerrace;
  uniform float uTerraceN; // steps per quarter turn (slider 3-12)
  vec3 terraceNormal(vec3 n) {
    float q = 1.5707963 / floor(uTerraceN + 0.5);
    float el = floor(asin(clamp(n.y, -1.0, 1.0)) / q + 0.5) * q;
    float az = floor(atan(n.z, n.x) / q + 0.5) * q; // at a pole cos(el) = 0, so a noisy azimuth does not matter
    return vec3(cos(el) * cos(az), sin(el), cos(el) * sin(az));
  }

`;

// Study #2 alpha cut-out: which meshes have one, and one cached material per cut-out albedo map for the depth and edge passes.

// The albedo map whose alpha the beauty material cuts out, or null (set by createSurfaceMaterial).
export const cutoutMap = mesh => mesh.material?.userData?.cutoutMap ?? null;

// make(map) builds a material for a cut-out map, make(null) the plain one; forMesh(mesh) picks and caches by map.
export function createCutoutVariants(make) {
  const plain = make(null);
  const byMap = new Map();
  return {
    forMesh(mesh) {
      const map = cutoutMap(mesh);
      if (!map) return plain;
      let m = byMap.get(map);
      if (!m) byMap.set(map, m = make(map));
      return m;
    },
    all: () => [plain, ...byMap.values()],
    dispose() { for (const m of [plain, ...byMap.values()]) m.dispose(); }
  };
}

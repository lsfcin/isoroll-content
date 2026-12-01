// Study #2 actor shadows without the per-frame actor depth maps. actsh=proj: each actor mesh is flattened onto its floor from the sun and from each
// brazier (three.js ShadowMesh idea) and drawn over the beauty target; ctshadow=1: a contact shadow under the actors (npr-contact-shadow.js).
import * as THREE from './vendor/index.js';
import { createCutoutVariants } from './toon-cutout.js';
import { actorBounds, withDepthSwap, LAYER_ACTOR } from './npr-shadow-proxies.js';
import { PROJ_VERT, PROJ_FRAG, BRAZIER_UNIFORMS } from './npr-actor-shadow-glsl.js';
import { createFloorClip, tagFloorLevels, decalParams, ensureStencil, drawOver, unculled, STENCIL_SUN, STENCIL_PT } from './npr-shadow-decal.js';
import { createContactShadow } from './npr-contact-shadow.js';

// URL: actsh=map|proj (default map), ctshadow=0|1 (default 0). A page reload applies a change.
export function parseActorShadow(search) {
  const q = new URLSearchParams(search);
  return { proj: q.get('actsh') === 'proj', contact: q.get('ctshadow') === '1' };
}

// One cut-out variant set of the projection material. kind: 'sun' (multiply), 'addback' (the brazier light the multiply took, put back), 0 | 1 (that
// brazier's own shadow subtracts its light). light = the shared uniform holding the sun direction or the brazier position.
function projectionVariants(shared, floor, kind, light, bit) {
  const point = typeof kind === 'number';
  return createCutoutVariants(map => new THREE.ShaderMaterial({
    uniforms: {
      ...floor.uniforms, tAlbedo: { value: map }, uPlane: { value: 0 }, uLightPos: light,
      uShFade: point ? shared.uShFade : shared.uSunFade, uLitTint: shared.uLitTint, uShadowTint: shared.uShadowTint, uInkCrush: shared.uInkCrush,
      ...Object.fromEntries(BRAZIER_UNIFORMS.map(k => [k, shared[k]]))
    },
    defines: { ...(map ? { ALPHA_CUTOUT: 1 } : {}), ...(point ? { POINT: 1 } : {}), ...(kind === 1 ? { LIGHT1: 1 } : {}), ...(kind === 'addback' ? { ADDBACK: 1 } : {}) },
    vertexShader: PROJ_VERT, fragmentShader: PROJ_FRAG, ...decalParams(point ? 'subtract' : kind === 'addback' ? 'add' : 'multiply', bit)
  }));
}

// shared = the pipeline's shared uniforms. Returns null when neither option is on (nothing is built, nothing changes).
// Per frame: prepare() before the beauty pass, draw() right after it.
export function createActorShadow(renderer, shared) {
  const mode = parseActorShadow(location.search);
  if (!mode.proj && !mode.contact) return null;
  const floor = createFloorClip();
  const sun = projectionVariants(shared, floor, 'sun', shared.uSunDir, STENCIL_SUN);
  const addBack = projectionVariants(shared, floor, 'addback', shared.uSunDir, STENCIL_SUN);
  const braziers = [0, 1].map(i => projectionVariants(shared, floor, i, shared[`uPtPos${i}`], STENCIL_PT[i]));
  const contact = mode.contact ? createContactShadow(renderer, shared, floor, mode.proj) : null;
  const box = new THREE.Box3();
  let floorsKnown = false;

  return {
    prepare(scene, beauty, opts) {
      const roots = opts.actorRoots ?? [];
      ensureStencil(beauty);
      if (opts.shadowDirty !== false || !floorsKnown) { floor.collect(scene); floorsKnown = true; }
      tagFloorLevels(roots, opts.groundAt);
      if (contact) contact.prepare(scene, roots);
    },
    draw(scene, camera, opts, beauty) {
      const roots = opts.actorRoots ?? [];
      box.makeEmpty();
      roots.forEach(r => actorBounds(r, box));
      if (box.isEmpty()) return;
      renderer.setRenderTarget(beauty);
      drawOver(renderer, camera, LAYER_ACTOR, () => {
        const flatten = variants => withDepthSwap(roots, variants, () => renderer.render(scene, camera));
        if (mode.proj) unculled(roots, () => {
          const near = [0, 1].map(i => opts.localLightsOn && box.distanceToPoint(shared[`uPtPos${i}`].value) < shared.uPtRad.value);
          flatten(sun);
          if (near.some(Boolean)) flatten(addBack);
          braziers.forEach((v, i) => near[i] && flatten(v));
        });
        contact?.draw(camera, roots);
      });
    },
    dispose() {
      [sun, addBack, ...braziers].forEach(v => v.dispose());
      contact?.dispose();
    }
  };
}

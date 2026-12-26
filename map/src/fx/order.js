const RINGS = [10, 22, 45, 90]; // metres in front of the camera, which is what three.js gives as `z`
const ring = (z) => { let i = 0; while (i < RINGS.length && z > RINGS[i]) i++; return i; };

/**
 * The order solid things are drawn in. three.js goes material by material, so a far wall is often painted in full and then
 * covered. Here it is near to far, ring by ring, and by material within a ring to spare changing them more than needed.
 * Leaves and other things with holes in them come after everything whole: they hide little, and cost most where hidden.
 */
export function nearestFirst(a, b) {
  return a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || (a.material.alphaTest > 0) - (b.material.alphaTest > 0)
    || ring(a.z) - ring(b.z) || a.material.id - b.material.id || a.materialVariant - b.materialVariant || a.z - b.z || a.id - b.id;
}

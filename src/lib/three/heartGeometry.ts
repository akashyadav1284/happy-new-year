import * as THREE from "three";

/**
 * Builds a symmetrical, softly contoured 3D liquid-glass heart geometry
 * centered at the origin so rotation, scaling, and orbiting particles align cleanly.
 */
export function createHeartGeometry(options?: {
  curveSegments?: number;
  bevelSegments?: number;
  scale?: number;
}): THREE.ExtrudeGeometry {
  const curveSegments = options?.curveSegments ?? 44;
  const bevelSegments = options?.bevelSegments ?? 14;
  const scale = options?.scale ?? 1;

  const shape = new THREE.Shape();

  // Parametric-inspired smooth cubic-bezier heart contour (upright orientation)
  shape.moveTo(0, -1.05);
  shape.bezierCurveTo(-0.35, -0.78, -1.18, -0.25, -1.18, 0.38);
  shape.bezierCurveTo(-1.18, 0.92, -0.68, 1.18, -0.22, 1.02);
  shape.bezierCurveTo(-0.08, 0.96, -0.02, 0.86, 0, 0.74);
  shape.bezierCurveTo(0.02, 0.86, 0.08, 0.96, 0.22, 1.02);
  shape.bezierCurveTo(0.68, 1.18, 1.18, 0.92, 1.18, 0.38);
  shape.bezierCurveTo(1.18, -0.25, 0.35, -0.78, 0, -1.05);

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.36,
    bevelEnabled: true,
    bevelSegments,
    steps: 2,
    bevelSize: 0.26,
    bevelThickness: 0.28,
    curveSegments,
  });

  geometry.center();
  geometry.computeVertexNormals();

  if (scale !== 1) {
    geometry.scale(scale, scale, scale);
  }

  return geometry;
}

/**
 * Lightweight mini heart geometry for orbiting accents in the hero universe.
 */
export function createMiniHeartGeometry(): THREE.ExtrudeGeometry {
  return createHeartGeometry({
    curveSegments: 18,
    bevelSegments: 5,
    scale: 0.14,
  });
}

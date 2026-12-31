import * as THREE from "three";

export type YearDigit = "2" | "0" | "6" | "7";

/**
 * Builds sculpted editorial 3D digit geometries for "2026" and "2027"
 * without requiring external typeface JSON network requests.
 */
export function createDigitGeometry(
  digit: YearDigit,
  options?: { bevelSegments?: number; curveSegments?: number }
): THREE.ExtrudeGeometry {
  const bevelSegments = options?.bevelSegments ?? 6;
  const curveSegments = options?.curveSegments ?? 28;

  const shape = new THREE.Shape();

  if (digit === "2") {
    // Graceful curved top loop sweeping down to a crisp base
    shape.moveTo(-0.56, 0.56);
    shape.bezierCurveTo(-0.52, 1.02, -0.18, 1.22, 0.12, 1.22);
    shape.bezierCurveTo(0.48, 1.22, 0.66, 0.96, 0.66, 0.64);
    shape.bezierCurveTo(0.66, 0.26, 0.34, -0.04, -0.18, -0.58);
    shape.lineTo(-0.32, -0.74);
    shape.lineTo(0.68, -0.74);
    shape.lineTo(0.68, -1.04);
    shape.lineTo(-0.68, -1.04);
    shape.lineTo(-0.68, -0.82);
    shape.bezierCurveTo(-0.24, -0.32, 0.34, 0.22, 0.34, 0.62);
    shape.bezierCurveTo(0.34, 0.84, 0.22, 0.96, 0.04, 0.96);
    shape.bezierCurveTo(-0.18, 0.96, -0.3, 0.82, -0.34, 0.56);
    shape.closePath();
  } else if (digit === "0") {
    // Sculpted oval with refined counter hole
    shape.moveTo(0, 1.22);
    shape.bezierCurveTo(0.46, 1.22, 0.68, 0.72, 0.68, 0.08);
    shape.bezierCurveTo(0.68, -0.58, 0.46, -1.06, 0, -1.06);
    shape.bezierCurveTo(-0.46, -1.06, -0.68, -0.58, -0.68, 0.08);
    shape.bezierCurveTo(-0.68, 0.72, -0.46, 1.22, 0, 1.22);

    const hole = new THREE.Path();
    hole.moveTo(0, 0.94);
    hole.bezierCurveTo(-0.26, 0.94, -0.38, 0.56, -0.38, 0.08);
    hole.bezierCurveTo(-0.38, -0.42, -0.26, -0.78, 0, -0.78);
    hole.bezierCurveTo(0.26, -0.78, 0.38, -0.42, 0.38, 0.08);
    hole.bezierCurveTo(0.38, 0.56, 0.26, 0.94, 0, 0.94);
    shape.holes.push(hole);
  } else if (digit === "6") {
    // Flowing upper arc curving into a luminous lower bowl
    shape.moveTo(0.48, 1.06);
    shape.bezierCurveTo(0.32, 1.18, 0.14, 1.22, -0.02, 1.22);
    shape.bezierCurveTo(-0.48, 1.22, -0.68, 0.68, -0.68, 0.04);
    shape.bezierCurveTo(-0.68, -0.64, -0.42, -1.06, 0.04, -1.06);
    shape.bezierCurveTo(0.44, -1.06, 0.68, -0.72, 0.68, -0.32);
    shape.bezierCurveTo(0.68, 0.08, 0.42, 0.36, 0.06, 0.36);
    shape.bezierCurveTo(-0.14, 0.36, -0.3, 0.26, -0.38, 0.12);
    shape.bezierCurveTo(-0.36, 0.62, -0.22, 0.94, 0.06, 0.94);
    shape.bezierCurveTo(0.2, 0.94, 0.3, 0.9, 0.38, 0.84);
    shape.closePath();

    const hole = new THREE.Path();
    hole.moveTo(0.02, 0.1);
    hole.bezierCurveTo(0.24, 0.1, 0.38, -0.08, 0.38, -0.34);
    hole.bezierCurveTo(0.38, -0.62, 0.24, -0.8, 0.02, -0.8);
    hole.bezierCurveTo(-0.22, -0.8, -0.38, -0.58, -0.38, -0.32);
    hole.bezierCurveTo(-0.38, -0.06, -0.22, 0.1, 0.02, 0.1);
    shape.holes.push(hole);
  } else {
    // Digit "7": poised top bar with an elegant swept diagonal stem
    shape.moveTo(-0.64, 1.18);
    shape.lineTo(0.68, 1.18);
    shape.lineTo(0.68, 0.92);
    shape.bezierCurveTo(0.36, 0.38, 0.08, -0.32, -0.08, -1.04);
    shape.lineTo(-0.42, -1.04);
    shape.bezierCurveTo(-0.24, -0.28, 0.04, 0.42, 0.34, 0.9);
    shape.lineTo(-0.64, 0.9);
    shape.closePath();
  }

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.28,
    bevelEnabled: true,
    bevelSegments,
    steps: 1,
    bevelSize: 0.06,
    bevelThickness: 0.08,
    curveSegments,
  });

  geometry.center();
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Samples uniform 3D positions across a BufferGeometry's triangle surface
 * for crisp particle shatter and reconstruction (e.g. "6" morphing into "7").
 */
export function sampleGeometrySurfacePoints(
  geometry: THREE.BufferGeometry,
  count: number
): Float32Array {
  const nonIndexed = geometry.index ? geometry.toNonIndexed() : geometry;
  const posAttr = nonIndexed.getAttribute("position");
  const triCount = Math.floor(posAttr.count / 3);

  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const cross = new THREE.Vector3();

  const areas = new Float32Array(triCount);
  let totalArea = 0;

  for (let i = 0; i < triCount; i++) {
    a.fromBufferAttribute(posAttr, i * 3);
    b.fromBufferAttribute(posAttr, i * 3 + 1);
    c.fromBufferAttribute(posAttr, i * 3 + 2);
    ab.subVectors(b, a);
    ac.subVectors(c, a);
    cross.crossVectors(ab, ac);
    const area = 0.5 * cross.length();
    totalArea += area;
    areas[i] = totalArea;
  }

  const points = new Float32Array(count * 3);
  if (triCount === 0 || totalArea === 0) return points;

  // Deterministic pseudo-random sequence so SSR/hydration & reruns stay stable
  let seed = 20270101;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let i = 0; i < count; i++) {
    const target = rand() * totalArea;
    // Binary search for triangle by cumulative area
    let lo = 0;
    let hi = triCount - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (areas[mid] < target) lo = mid + 1;
      else hi = mid;
    }

    a.fromBufferAttribute(posAttr, lo * 3);
    b.fromBufferAttribute(posAttr, lo * 3 + 1);
    c.fromBufferAttribute(posAttr, lo * 3 + 2);

    let r1 = rand();
    let r2 = rand();
    if (r1 + r2 > 1) {
      r1 = 1 - r1;
      r2 = 1 - r2;
    }
    const r0 = 1 - r1 - r2;

    points[i * 3] = a.x * r0 + b.x * r1 + c.x * r2;
    points[i * 3 + 1] = a.y * r0 + b.y * r1 + c.y * r2;
    points[i * 3 + 2] = a.z * r0 + b.z * r1 + c.z * r2;
  }

  return points;
}

import { BufferAttribute, BufferGeometry } from "three";
import { STRIP } from "./placement";

/** How tightly the strips curl. 0 is flat, and 1 / CURL is the radius of the arch. */
export const CURL = 1 / 6;

/** The point `s` along a strip and `up` above it, once the strip is bent. The crest is at 0, 0. */
export function onStrip(s: number, up: number, curl: number): { y: number; z: number; angle: number } {
  const angle = s * curl;
  if (Math.abs(curl) < 1e-4) return { y: up, z: s, angle };
  return {
    y: (Math.cos(angle) - 1) / curl + up * Math.cos(angle),
    z: Math.sin(angle) / curl + up * Math.sin(angle),
    angle,
  };
}

const STEPS = 180;

export interface Bendable {
  geometry: BufferGeometry;
  bendTo: (curl: number) => void;
}

/**
 * A long bar that can be bent again at any time. Its first material is the face, its second the rest.
 * The slanted corners are there to catch the light.
 */
export function bendable(width: number, thickness: number, bevel: number): Bendable {
  const half = width / 2;
  const corners: [x: number, up: number][] = [
    [-half + bevel, 0],
    [half - bevel, 0],
    [half, -bevel],
    [half, -thickness],
    [-half, -thickness],
    [-half, -bevel],
  ];
  const flat: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const geometry = new BufferGeometry();
  corners.forEach(([x1, up1], side) => {
    const [x2, up2] = corners[(side + 1) % corners.length]!;
    const length = Math.hypot(x2 - x1, up2 - up1);
    const normal = [-(up2 - up1) / length, (x2 - x1) / length] as const;
    const first = flat.length / 5;
    for (let step = 0; step <= STEPS; step++) {
      const along = step / STEPS;
      const s = STRIP.start + (STRIP.end - STRIP.start) * along;
      flat.push(x1, up1, s, ...normal, x2, up2, s, ...normal);
      uv.push((x1 + half) / width, 1 - along, (x2 + half) / width, 1 - along);
      if (step === STEPS) continue;
      const at = first + step * 2;
      index.push(at, at + 2, at + 1, at + 1, at + 2, at + 3);
    }
    if (side === 0) geometry.addGroup(0, STEPS * 6, 0);
  });
  geometry.addGroup(STEPS * 6, index.length - STEPS * 6, 1);
  const count = flat.length / 5;
  const position = new BufferAttribute(new Float32Array(count * 3), 3);
  const normals = new BufferAttribute(new Float32Array(count * 3), 3);
  geometry.setAttribute("position", position);
  geometry.setAttribute("normal", normals);
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  geometry.setIndex(index);

  let bent = Number.NaN;
  const bendTo = (curl: number) => {
    if (Math.abs(curl - bent) < 1e-5) return;
    bent = curl;
    for (let vertex = 0; vertex < count; vertex++) {
      const [x, up, s, across, out] = flat.slice(vertex * 5, vertex * 5 + 5) as [number, number, number, number, number];
      const { y, z, angle } = onStrip(s, up, curl);
      position.setXYZ(vertex, x, y, z);
      normals.setXYZ(vertex, across, out * Math.cos(angle), out * Math.sin(angle));
    }
    position.needsUpdate = true;
    normals.needsUpdate = true;
    geometry.computeBoundingSphere();
  };
  bendTo(CURL);
  return { geometry, bendTo };
}

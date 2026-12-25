import { type PerspectiveCamera, Vector3 } from "three";

/** Where the camera stands, described the way a photographer would. */
export interface Shot {
  /** What it looks at, in scene units. */
  at: readonly [x: number, y: number, z: number];
  distance: number;
  /** Degrees above the ground. 90 looks straight down. */
  tilt: number;
  /** Degrees walked around the strips. */
  turn: number;
  /** Degrees the camera itself is tipped over. */
  roll?: number;
}

/** The part of the window the shot is composed for, in pixels. The rest of the scene fills around it. */
export interface Frame {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const FIELD_OF_VIEW = 26;
const RADIANS = Math.PI / 180;

export function aim(camera: PerspectiveCamera, shot: Shot, frame: Frame, window: { width: number; height: number }): void {
  const tilt = shot.tilt * RADIANS;
  const turn = shot.turn * RADIANS;
  const [x, y, z] = shot.at;
  const flat = Math.cos(tilt) * shot.distance;
  camera.fov = FIELD_OF_VIEW;
  camera.aspect = frame.width / frame.height;
  camera.position.set(x + Math.sin(turn) * flat, y + Math.sin(tilt) * shot.distance, z + Math.cos(turn) * flat);
  camera.lookAt(x, y, z);
  if (shot.roll) camera.rotateZ(shot.roll * RADIANS);
  camera.setViewOffset(frame.width, frame.height, -frame.x, -frame.y, window.width, window.height);
  camera.updateMatrixWorld();
}

/** Moves a shot back, and sideways, until every point fits its frame. */
export function fit(camera: PerspectiveCamera, shot: Shot, points: readonly Vector3[], frame: Frame): Shot {
  const whole = { x: 0, y: 0, width: frame.width, height: frame.height };
  const view = { ...shot };
  const right = new Vector3();
  const up = new Vector3();
  for (let step = 0; step < 24; step++) {
    aim(camera, view, whole, frame);
    const seen = points.map((point) => point.clone().project(camera));
    const xs = seen.map((point) => point.x);
    const ys = seen.map((point) => point.y);
    const reach = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 2;
    const half = Math.tan((FIELD_OF_VIEW / 2) * RADIANS) * view.distance;
    const across = ((Math.max(...xs) + Math.min(...xs)) / 2) * half * camera.aspect;
    const along = ((Math.max(...ys) + Math.min(...ys)) / 2) * half;
    right.setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(across);
    up.setFromMatrixColumn(camera.matrixWorld, 1).multiplyScalar(along);
    const at = new Vector3(...view.at).add(right).add(up);
    view.at = [at.x, at.y, at.z];
    view.distance *= 1 + (reach - 1) * 0.8;
  }
  return view;
}

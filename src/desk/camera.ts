import { type PerspectiveCamera, Vector3 } from "three";
import { MAT_TURN } from "./placement";

/** Where the camera stands, described the way a photographer would. */
export interface Shot {
  /** What it looks at, in scene units. */
  at: readonly [x: number, y: number, z: number];
  distance: number;
  /** Degrees above the desk. 90 looks straight down. */
  tilt: number;
  /** Degrees walked around the desk. */
  turn: number;
  /** Depth of sharp focus, in scene units. Smaller blurs more. */
  focus: number;
}

/** The part of the window the shot is composed for, in pixels. The rest of the scene fills around it. */
export interface Frame {
  x: number;
  y: number;
  width: number;
  height: number;
}

const UP = new Vector3(0, 1, 0);

/** From a place on the turned mat to a place in the scene. */
export const inScene = (x: number, y: number, z: number) => new Vector3(x, y, z).applyAxisAngle(UP, MAT_TURN);

export const FIELD_OF_VIEW = 26;
const RADIANS = Math.PI / 180;

export function aim(
  camera: PerspectiveCamera,
  shot: Omit<Shot, "focus">,
  frame: Frame,
  window: { width: number; height: number },
): void {
  const tilt = shot.tilt * RADIANS;
  const turn = shot.turn * RADIANS;
  const [x, y, z] = shot.at;
  const flat = Math.cos(tilt) * shot.distance;
  camera.fov = FIELD_OF_VIEW;
  camera.aspect = frame.width / frame.height;
  camera.position.set(x + Math.sin(turn) * flat, y + Math.sin(tilt) * shot.distance, z + Math.cos(turn) * flat);
  camera.lookAt(x, y, z);
  camera.setViewOffset(frame.width, frame.height, -frame.x, -frame.y, window.width, window.height);
  camera.updateMatrixWorld();
}

/** Moves a shot back, and along the desk, until every point fits its frame. */
export function fit(
  camera: PerspectiveCamera,
  shot: Shot,
  points: readonly Vector3[],
  frame: Frame,
  margin = 0.96,
): Shot {
  const whole = { x: 0, y: 0, width: frame.width, height: frame.height };
  const view = { ...shot };
  const spread = () => {
    aim(camera, view, whole, frame);
    const seen = points.map((point) => point.clone().project(camera));
    const xs = seen.map((point) => point.x);
    const ys = seen.map((point) => point.y);
    return { left: Math.min(...xs), right: Math.max(...xs), low: Math.min(...ys), high: Math.max(...ys) };
  };
  for (let step = 0; step < 24; step++) {
    const box = spread();
    const reach = Math.max(box.right - box.left, box.high - box.low) / 2 / margin;
    const half = Math.tan((FIELD_OF_VIEW / 2) * RADIANS) * view.distance;
    const across = ((box.left + box.right) / 2) * half * camera.aspect;
    const along = (-(box.high + box.low) / 2) * (half / Math.sin(view.tilt * RADIANS));
    const turn = view.turn * RADIANS;
    view.at = [
      view.at[0] + across * Math.cos(turn) + along * Math.sin(turn),
      view.at[1],
      view.at[2] - across * Math.sin(turn) + along * Math.cos(turn),
    ];
    view.distance *= 1 + (reach - 1) * 0.8;
  }
  return view;
}

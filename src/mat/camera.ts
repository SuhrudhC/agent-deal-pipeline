import { PerspectiveCamera, Vector3 } from "three";
import { TABLE, tableEdge } from "./placement";

export const FIELD_OF_VIEW = 28;
const TILT = (64 * Math.PI) / 180;
/** How much of the view the table may fill. The bottom leaves room for labels and the key. */
const VIEW = { side: 0.96, top: 0.95, bottom: -0.82 };

const CORNERS = [
  [TABLE.matLeft, TABLE.matTop],
  [TABLE.matRight, TABLE.matTop],
  [TABLE.matLeft, tableEdge + 0.4],
  [TABLE.matRight, tableEdge + 0.4],
].map(([x, z]) => new Vector3(x, 0, z));

/** A fixed view, as close as it can be while the whole table still fits. */
export function fitCamera(aspect: number): PerspectiveCamera {
  const camera = new PerspectiveCamera(FIELD_OF_VIEW, aspect, 1, 120);
  const middle = new Vector3((TABLE.matLeft + TABLE.matRight) / 2, 0, (TABLE.matTop + tableEdge) / 2);
  const look = (distance: number) => {
    camera.position.set(middle.x, Math.sin(TILT) * distance, middle.z + Math.cos(TILT) * distance);
    camera.lookAt(middle);
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    return CORNERS.map((corner) => corner.clone().project(camera));
  };
  /** Slides the view along the table until top and bottom margins are used evenly, then checks the fit. */
  const aim = (distance: number) => {
    let seen = look(distance);
    for (let step = 0; step < 6; step++) {
      const heights = seen.map((corner) => corner.y);
      const off = (Math.max(...heights) - VIEW.top + Math.min(...heights) - VIEW.bottom) / 2;
      middle.z -= off * distance * 0.25;
      seen = look(distance);
    }
    return seen.every(({ x, y }) => Math.abs(x) < VIEW.side && y < VIEW.top + 0.01 && y > VIEW.bottom - 0.01);
  };
  let near = 8;
  let far = 100;
  for (let step = 0; step < 24; step++) {
    const half = (near + far) / 2;
    if (aim(half)) far = half;
    else near = half;
  }
  aim(far);
  return camera;
}

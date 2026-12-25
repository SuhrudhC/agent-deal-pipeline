import { CURL } from "./bend";

/** What scrolling and holding change about the scene. Animated in place, read every frame. */
export interface SceneState {
  /** How tightly the strips curl. */
  curl: number;
  /** 0 lines the strips up as a chart. 1 lets them rise and fall like ribbons. */
  splay: number;
  /** A jolt of colour fringe when someone lets go. */
  shock: number;
}

export const restingState = (splay = 0): SceneState => ({ curl: CURL, splay, shock: 0 });

/** Where each strip drifts to when the strips are ribbons: along the depth, and up. */
export const SPLAY: readonly (readonly [z: number, y: number])[] = [
  [-1.5, -0.9],
  [1.1, 0.35],
  [-0.5, -0.45],
  [1.6, 0.9],
  [0.2, -0.1],
];

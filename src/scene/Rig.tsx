"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { easing } from "maath";
import { useEffect, useRef } from "react";
import type { PerspectiveCamera } from "three";
import { aim, type Frame, type Shot } from "./camera";
import type { Press } from "./usePress";

const SETTLED = 0.0015;

/**
 * Flies the camera to a shot, leans it a little with the pointer, and swings it while someone
 * holds and drags. It asks for frames only while something is still moving.
 */
export function Rig({
  shot,
  frame,
  still,
  press,
  speed = 0.55,
  leans,
}: {
  shot: () => Shot;
  frame: Frame;
  still: boolean;
  press: Press;
  speed?: number;
  /** Whether the scene should lean for this movement. Not while it is covered. */
  leans: (event: PointerEvent) => boolean;
}) {
  const { camera, size, invalidate, gl } = useThree();
  const now = useRef<Record<"x" | "y" | "z" | "distance" | "tilt" | "turn" | "roll" | "leanX" | "leanY", number> | null>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const wanted = useRef(leans);
  useEffect(() => {
    wanted.current = leans;
  });

  useEffect(() => {
    if (still) return;
    const lean = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || !wanted.current(event)) return;
      pointer.current = { x: event.clientX / window.innerWidth - 0.5, y: event.clientY / window.innerHeight - 0.5 };
      invalidate();
    };
    window.addEventListener("pointermove", lean, { passive: true });
    return () => window.removeEventListener("pointermove", lean);
  }, [invalidate, still]);

  useEffect(() => {
    const restored = () => invalidate();
    const canvas = gl.domElement;
    canvas.addEventListener("webglcontextrestored", restored);
    return () => canvas.removeEventListener("webglcontextrestored", restored);
  }, [gl, invalidate]);

  useEffect(() => invalidate());

  useFrame((_, delta) => {
    const want = shot();
    const drag = press.drag.current;
    const goal = {
      x: want.at[0],
      y: want.at[1],
      z: want.at[2],
      distance: want.distance,
      tilt: want.tilt,
      turn: want.turn,
      roll: want.roll ?? 0,
      leanX: pointer.current.x * 6 - drag.x * 0.09,
      leanY: pointer.current.y * 4 + drag.y * 0.07,
    };
    const current = (now.current ??= { ...goal, leanX: 0, leanY: 0 });
    let moving = false;
    for (const key of Object.keys(goal) as (keyof typeof goal)[]) {
      if (still) current[key] = goal[key];
      else {
        const quick = key === "leanX" || key === "leanY" ? 0.25 : speed;
        easing.damp(current, key, goal[key], quick, Math.min(delta, 1 / 20));
        if (Math.abs(current[key] - goal[key]) > SETTLED) moving = true;
      }
    }
    aim(
      camera as PerspectiveCamera,
      {
        at: [current.x, current.y, current.z],
        distance: current.distance,
        tilt: Math.min(Math.max(current.tilt + current.leanY, 2), 86),
        turn: current.turn + current.leanX,
        roll: current.roll,
      },
      frame,
      size,
    );
    if (moving) invalidate();
  }, -2);
  return null;
}

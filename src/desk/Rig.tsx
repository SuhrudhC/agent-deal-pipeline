"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { easing } from "maath";
import { useEffect, useRef } from "react";
import type { PerspectiveCamera } from "three";
import { aim, type Frame, type Shot } from "./camera";

const SETTLED = 0.0015;

/**
 * Flies the camera to a shot and leans it a little with the pointer.
 * It asks for frames only while something is still moving.
 */
export function Rig({ shot, frame, still, speed = 0.55 }: { shot: () => Shot; frame: Frame; still: boolean; speed?: number }) {
  const { camera, size, invalidate, gl } = useThree();
  const now = useRef<{ x: number; y: number; z: number; distance: number; tilt: number; turn: number; leanX: number; leanY: number } | null>(null);
  const pointer = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (still) return;
    const lean = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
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
    const goal = {
      x: want.at[0],
      y: want.at[1],
      z: want.at[2],
      distance: want.distance,
      tilt: want.tilt,
      turn: want.turn,
      leanX: pointer.current.x * 5,
      leanY: pointer.current.y * 3,
    };
    const current = (now.current ??= { ...goal, leanX: 0, leanY: 0 });
    let moving = false;
    for (const key of Object.keys(goal) as (keyof typeof goal)[]) {
      if (still) current[key] = goal[key];
      else {
        easing.damp(current, key, goal[key], speed, Math.min(delta, 1 / 20));
        if (Math.abs(current[key] - goal[key]) > SETTLED) moving = true;
      }
    }
    aim(
      camera as PerspectiveCamera,
      {
        at: [current.x, current.y, current.z],
        distance: current.distance,
        tilt: Math.min(current.tilt + current.leanY, 86),
        turn: current.turn + current.leanX,
      },
      frame,
      size,
    );
    if (moving) invalidate();
  }, -2);
  return null;
}

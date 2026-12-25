"use client";

import dynamic from "next/dynamic";
import { useCallback, useState } from "react";
import { Guard } from "./DeskPanel";

const StoryDesk = dynamic(() => import("./StoryDesk"), { ssr: false });

/** The desk behind the landing page. A photo of it shows first, and stays if the 3D cannot run. */
export function Story() {
  const [ready, setReady] = useState(false);
  const show = useCallback(() => setReady(true), []);
  const hide = useCallback(() => setReady(false), []);
  return (
    <div className="scene" aria-hidden="true">
      <div className="scene-photo" />
      <div className={`scene-stage ${ready ? "ready" : ""}`}>
        <Guard onFail={hide}>
          <StoryDesk onReady={show} onLost={hide} />
        </Guard>
      </div>
    </div>
  );
}

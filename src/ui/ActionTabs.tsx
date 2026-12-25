"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

export interface Action {
  id: string;
  label: string;
  panel: ReactNode;
}

/** The things that can be done to a deal, one at a time. All stay mounted, so nothing typed is lost. */
export function ActionTabs({ actions, start, stage }: { actions: Action[]; start: string; stage: string }) {
  const [chosen, setChosen] = useState(start);
  // A new stage has a new first job. Saving anything else leaves the tab alone.
  const shown = useRef(stage);
  useEffect(() => {
    if (shown.current === stage) return;
    shown.current = stage;
    setChosen(start);
  }, [stage, start]);
  const active = actions.some(({ id }) => id === chosen) ? chosen : actions[0]?.id;
  const prefix = useId();
  const list = useRef<HTMLDivElement>(null);
  const step = (event: KeyboardEvent) => {
    const by = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (by === 0) return;
    event.preventDefault();
    const at = actions.findIndex(({ id }) => id === active);
    const next = (at + by + actions.length) % actions.length;
    setChosen(actions[next]!.id);
    (list.current?.children[next] as HTMLElement | undefined)?.focus();
  };
  return (
    <div className="action-tabs">
      <div role="tablist" aria-label="What do you want to do?" ref={list} onKeyDown={step}>
        {actions.map(({ id, label }) => (
          <button
            key={id}
            role="tab"
            type="button"
            id={`${prefix}-${id}`}
            aria-selected={id === active}
            aria-controls={`${prefix}-${id}-panel`}
            tabIndex={id === active ? 0 : -1}
            onClick={() => setChosen(id)}
          >
            {label}
          </button>
        ))}
      </div>
      {actions.map(({ id, panel }) => (
        <div key={id} role="tabpanel" id={`${prefix}-${id}-panel`} aria-labelledby={`${prefix}-${id}`} hidden={id !== active}>
          {panel}
        </div>
      ))}
    </div>
  );
}

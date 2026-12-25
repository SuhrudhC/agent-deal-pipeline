"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { LIVE_STAGES, STAGE_LABEL, STAGE_LIMITS } from "@/domain/stages";
import { MAX_USED, silenceUsed } from "@/scene/placement";
import { plural } from "@/view/format";

const MOST = 6;
const SHOWN = 3;
const STEP_MS = 520;

function verdict(days: number, limit: number): string {
  if (days > limit) return "On the list";
  if (days === limit) return "At the limit";
  return `${plural(limit - days, "day")} left`;
}

/** The rule itself, to play with: drag the days, and see which stages run out of patience first. */
export function QuietLimits() {
  const root = useRef<HTMLDivElement>(null);
  const touched = useRef(false);
  const [days, setDays] = useState(SHOWN);
  const [dragged, setDragged] = useState(false);

  // Plays the first days by itself, once, unless someone has already taken hold of it.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        watch.disconnect();
        let day = 0;
        setDays(0);
        timer = setInterval(() => {
          day += 1;
          if (touched.current || day > SHOWN) clearInterval(timer);
          else setDays(day);
        }, STEP_MS);
      },
      { threshold: 0.5 },
    );
    watch.observe(root.current!);
    return () => {
      watch.disconnect();
      clearInterval(timer);
    };
  }, []);

  const listed = LIVE_STAGES.filter((stage) => days > STAGE_LIMITS[stage].quietDays).length;
  return (
    <div className="limits" ref={root}>
      <div className="limits-text">
        <h3>How long is too quiet?</h3>
        <p>It depends on the stage. Drag to let the days pass.</p>
        <label htmlFor="quiet-days">
          <strong>{days === 0 ? "You spoke today" : `${plural(days, "working day")} since you spoke`}</strong>
        </label>
        <input
          id="quiet-days"
          type="range"
          min={0}
          max={MOST}
          value={days}
          style={{ "--at": days / MOST } as CSSProperties}
          onChange={(event) => {
            touched.current = true;
            setDragged(true);
            setDays(Number(event.target.value));
          }}
        />
        <p className="limits-count" role={dragged ? "status" : undefined}>
          {listed === 0 ? "None of these need a call yet." : `${listed} of ${LIVE_STAGES.length} would be on today’s list.`}
        </p>
        <p className="small">A deal whose next step is still ahead gets twice as long. The limits are our own rules of thumb, not an industry standard.</p>
      </div>
      <dl>
        {LIVE_STAGES.map((stage) => {
          const limit = STAGE_LIMITS[stage].quietDays;
          return (
            <div key={stage} data-listed={days > limit || undefined}>
              <dt>{STAGE_LABEL[stage]}</dt>
              <dd>
                <span className="quiet-strip" aria-hidden="true">
                  <span className="quiet-limit">{plural(limit, "day")}</span>
                  <span className="quiet-house" style={{ "--slid": silenceUsed({ days, limit }) / MAX_USED } as CSSProperties}>
                    <svg viewBox="0 0 40 44">
                      <path d="M4 18 20 4l16 14v22H4z" />
                    </svg>
                  </span>
                </span>
                {verdict(days, limit)}
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}

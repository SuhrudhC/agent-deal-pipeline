import { LIVE_STAGES, STAGE_LABEL, isLive, stageIndex, type Stage } from "@/domain/stages";

/** How far along a deal is. */
export function Stepper({ stage }: { stage: Stage }) {
  if (!isLive(stage)) return <p className="ended">{STAGE_LABEL[stage]}</p>;
  const at = stageIndex(stage);
  return (
    <ol className="stepper" aria-label="Stage">
      {LIVE_STAGES.map((name, index) => (
        <li key={name} aria-current={index === at ? "step" : undefined} data-past={index < at || undefined}>
          {STAGE_LABEL[name]}
        </li>
      ))}
    </ol>
  );
}

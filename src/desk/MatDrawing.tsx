import { LIVE_STAGES, STAGE_LABEL } from "@/domain/stages";
import { TABLE, depthOf, laneCentre, limitEdge, placeDeals, tableEdge, type MatDeal } from "./placement";

/** The same mat, drawn flat. Phones see it until the 3D is ready, and keep it where 3D cannot run. */
export function MatDrawing({ deals }: { deals: MatDeal[] }) {
  const { blockWidth: w, blockDepth: d } = TABLE;
  const matLeft = -5.6;
  const matRight = 5.2;
  const matTop = -5.2;
  const bottom = tableEdge + 0.7;
  const right = matRight - matLeft;
  const past = deals.filter((deal) => deal.days > deal.limit).length;
  return (
    <svg
      className="mat-drawing"
      viewBox={`${matLeft - 0.3} ${matTop - 0.3} ${right + 0.6} ${bottom - matTop + 0.6}`}
      role="img"
      aria-label={`${deals.length} live deals on the mat, ${past} past their silence limit`}
    >
      <rect x={matLeft - 0.3} y={matTop - 0.3} width={right + 0.6} height={bottom - matTop + 0.6} fill="#6b4a33" />
      <rect x={matLeft} y={matTop} width={right} height={limitEdge - matTop} rx={0.15} fill="#1f5a41" />
      {[0, 0.5].map((used) => (
        <line key={used} x1={-5} x2={5} y1={depthOf(used)} y2={depthOf(used)} stroke="#9db8a3" strokeWidth={0.02} />
      ))}
      {LIVE_STAGES.map((stage, index) => (
        <g key={stage}>
          <line
            x1={laneCentre(index) - 1}
            x2={laneCentre(index) - 1}
            y1={TABLE.zeroAt}
            y2={limitEdge}
            stroke="#9db8a3"
            strokeWidth={0.03}
          />
          <text x={laneCentre(index) - 0.93} y={TABLE.zeroAt - 0.55} fontSize={0.33} fontWeight={800} fill="#f3f7ec">
            {STAGE_LABEL[stage].replace("Under contract", "Contract")}
          </text>
        </g>
      ))}
      <rect x={matLeft} y={limitEdge - 0.13} width={right} height={0.13} fill="#ffc62e" />
      {placeDeals(deals).map(({ id, x, z, level }) => (
        <path
          key={id}
          transform={`translate(${x + level * 0.06} ${z - level * 0.12})`}
          d={`M${-w / 2} ${d / 2}V${-d * 0.12}L0 ${-d / 2}L${w / 2} ${-d * 0.12}V${d / 2}Z`}
          fill="#d9a066"
          stroke="#7a4f26"
          strokeWidth={0.04}
        />
      ))}
    </svg>
  );
}

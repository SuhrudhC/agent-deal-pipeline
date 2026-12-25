import { isPastLimit } from "@/domain/attention";
import { LIVE_STAGES, STAGE_LABEL } from "@/domain/stages";
import { STRIP, laneCentre, placeDeals, slideOf, type SceneDeal } from "./placement";

const TOP = -1.1;
const BOTTOM = slideOf(2) + 0.6;

/** The same strips, drawn flat. Shown until the 3D is ready, and kept where 3D cannot run. */
export function StripsDrawing({ deals, lit = null }: { deals: SceneDeal[]; lit?: ReadonlySet<string> | null }) {
  const { houseWidth: w, houseDepth: d } = STRIP;
  const past = deals.filter(isPastLimit).length;
  return (
    <svg
      className="strips-drawing"
      viewBox={`-5.2 ${TOP - 0.2} 10.4 ${BOTTOM - TOP + 0.4}`}
      role="img"
      aria-label={`${deals.length} live deals on the strips, ${past} past the limit`}
    >
      {LIVE_STAGES.map((stage, lane) => (
        <g key={stage} transform={`translate(${laneCentre(lane) - STRIP.width / 2} 0)`}>
          <rect y={TOP} width={STRIP.width} height={BOTTOM - TOP} rx={0.12} fill="#1a6a4b" />
          <line x2={STRIP.width} y1={slideOf(0) - 0.35} y2={slideOf(0) - 0.35} stroke="#effaec" strokeOpacity={0.5} strokeWidth={0.03} />
          <rect y={slideOf(1) + d / 2} width={STRIP.width} height={0.3} fill="#ffc21a" />
          <text x={STRIP.width / 2} y={TOP + 0.62} textAnchor="middle" fontSize={0.3} fontWeight={600} fill="#effaec">
            {STAGE_LABEL[stage].replace("Under contract", "Contract")}
          </text>
        </g>
      ))}
      {placeDeals(deals).map(({ id, x, s, level }) => (
        <path
          key={id}
          opacity={lit && !lit.has(id) ? 0.3 : 1}
          style={{ transform: `translate(${x + level * 0.06}px, ${s - level * 0.12}px)` }}
          d={`M${-w / 2} ${d / 2}V${-d * 0.12}L0 ${-d / 2}L${w / 2} ${-d * 0.12}V${d / 2}Z`}
          fill="#d99a5b"
          stroke="#6b3f1a"
          strokeWidth={0.04}
        />
      ))}
    </svg>
  );
}

import type { AttentionKind } from "@/domain/attention";

/** One drawn set, one stroke. The same shapes mark rows in the list and blocks on the mat. */
const PATHS: Record<AttentionKind, string> = {
  contract_late: "M5 18V3h10l-2.5 4L15 11H5",
  closing_now: "M7.5 10.5a4 4 0 1 1 2.8 2.8L9 14.500H7.500V16H6v1.500H3V15z",
  new_not_called: "M3 3h9l5 5v9H3zM12 3v5h5",
  overdue: "M3 5h14v12H3zM3 9h14M7 2.500V6M13 2.500V6M8 11.500l4 3.500M12 11.500 8 15",
  question: "M3 4h14v10H9l-4 3.500V14H3zM8 7.500c0-2 4-2 4 0 0 1.200-2 1.200-2 2.500M10 11.800v.2",
  not_answering: "M5 4v12M10 4v12M15 4v12",
  kept_pushing: "M4 5l4 5-4 5M8.500 5l4 5-4 5M13 5l4 5-4 5",
  quiet: "M3 8v4h3l5 4V4L6 8zM14 8l4 4M18 8l-4 4",
  closing_soon: "M10 3a7 7 0 1 1 0 14 7 7 0 0 1 0-14M10 6v4l3 2",
  due_today: "M4 10.500l4 4 8-9",
  stuck: "M5 3h10M5 17h10M6 3c0 4 8 5 8 8s0 3 0 6M14 3c0 4-8 5-8 8s0 3 0 6",
  check_back: "M4 10a6 6 0 1 0 2-4.500M4 3v4h4",
};

export function ReasonIcon({ kind, size = 20 }: { kind: AttentionKind; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true" className="icon">
      <path d={PATHS[kind]} />
    </svg>
  );
}

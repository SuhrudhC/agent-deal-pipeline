import type { Metadata } from "next";
import { AGENTS, type AgentId } from "@/domain/agents";
import { STAGE_LABEL, type Stage } from "@/domain/stages";
import { getPageData } from "@/server/page";
import { AllDeals } from "@/ui/AllDeals";

export const metadata: Metadata = { title: "All deals" };

const oneOf = <T extends string>(known: Record<T, string>, value: unknown): T | "" =>
  typeof value === "string" && Object.hasOwn(known, value) ? (value as T) : "";

export default async function Deals({ searchParams }: PageProps<"/deals">) {
  const [{ mine, today, role }, query] = await Promise.all([getPageData(), searchParams]);
  const everyone = role === "manager";
  const start = {
    stage: oneOf<Stage>(STAGE_LABEL, query.stage),
    agent: everyone ? oneOf<AgentId>(AGENTS, query.agent) : ("" as const),
    stuck: query.stuck === "1",
  };
  return (
    <>
      <h1>All deals</h1>
      <div className="panel">
        <AllDeals key={`${start.stage} ${start.agent} ${start.stuck}`} deals={mine} today={today} everyone={everyone} start={start} />
      </div>
    </>
  );
}

import Link from "next/link";
import type { ReactNode } from "react";
import { daysBetween } from "@/domain/calendar";
import { openDemo } from "@/server/actions";
import { getPageData } from "@/server/page";
import { teamView } from "@/view/team";
import { isLive } from "@/domain/stages";
import { DeskPanel, type DeskDeal } from "@/desk/DeskPanel";
import { DemoMenu } from "@/ui/DemoMenu";
import { Tabs } from "@/ui/Tabs";

export default async function DeskLayout({ children }: { children: ReactNode }) {
  const { role, workspace, today, deals, mine, rows } = await getPageData();
  const isAgent = role === "agent";
  const canOpen = new Set(mine.map((deal) => deal.id));
  const onMat = deals.flatMap((deal): DeskDeal[] => {
    const { stage } = deal.facts;
    if (!isLive(stage) || !deal.silence) return [];
    const { id, agent, agentName, address } = deal;
    return [
      {
        id,
        agent,
        agentName,
        address,
        stage,
        days: deal.silence.days,
        limit: deal.silence.limit,
        reason: deal.reasons[0] ?? null,
        href: canOpen.has(id) ? `/deal/${encodeURIComponent(id)}` : null,
      },
    ];
  });
  const { jam } = teamView(rows, deals, today);
  return (
    <div className="desk">
      <header className="bar">
        <Link href={isAgent ? "/today" : "/team"} className="wordmark">
          Slipmat
        </Link>
        <Tabs
          tabs={
            isAgent
              ? [
                  { href: "/today", label: "Today" },
                  { href: "/deals", label: "All deals" },
                  { href: "/team", label: "What Priya sees" },
                ]
              : [
                  { href: "/team", label: "Pipeline" },
                  { href: "/deals", label: "All deals" },
                ]
          }
        />
        <form action={openDemo.bind(null, isAgent ? "manager" : "agent")}>
          <button className="link">{isAgent ? "Switch to Priya" : "Switch to Daniel"}</button>
        </form>
        <DemoMenu
          sharePath={`/join/${workspace.token}`}
          seededDaysAgo={daysBetween(workspace.seededOn, today)}
        />
      </header>
      <main className="sheet">{children}</main>
      <DeskPanel deals={onMat} role={role} jam={jam && { stage: jam.stage, stuck: jam.stuck }} />
    </div>
  );
}

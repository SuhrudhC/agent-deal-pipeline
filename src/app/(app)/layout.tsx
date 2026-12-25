import Link from "next/link";
import type { ReactNode } from "react";
import { daysBetween } from "@/domain/calendar";
import { isLive } from "@/domain/stages";
import { ScenePanel, type PanelDeal } from "@/scene/ScenePanel";
import { openDemo } from "@/server/actions";
import { getPageData } from "@/server/page";
import { DemoMenu } from "@/ui/DemoMenu";
import { Tabs } from "@/ui/Tabs";
import { morning } from "@/view/morning";
import { teamView } from "@/view/team";

const PEOPLE = [
  { role: "agent", name: "Daniel", job: "agent" },
  { role: "manager", name: "Priya", job: "manager" },
] as const;

export default async function AppLayout({ children }: { children: ReactNode }) {
  const { role, workspace, today, deals, mine, rows } = await getPageData();
  const isAgent = role === "agent";
  const canOpen = new Set(mine.map((deal) => deal.id));
  const onStrips = deals.flatMap((deal): PanelDeal[] => {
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
        ...deal.silence,
        outlook: deal.outlook,
        reason: deal.reasons[0] ?? null,
        stuck: deal.reasons.some((reason) => reason.kind === "stuck"),
        href: canOpen.has(id) ? `/deal/${encodeURIComponent(id)}` : null,
      },
    ];
  });
  const { jam } = teamView(rows, deals, today);
  return (
    <div className="app">
      <header className="bar">
        <Link href="/" className="wordmark home" aria-label="Slipmat, home">
          <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
            <path d="M3 9 10 3l7 6v8H3z" />
          </svg>
          Slipmat
        </Link>
        <Tabs
          tabs={
            isAgent
              ? [
                  { href: "/today", label: "Today", count: morning(mine, today).toDo.length },
                  { href: "/deals", label: "All deals" },
                  { href: "/team", label: "Team" },
                ]
              : [
                  { href: "/team", label: "Team" },
                  { href: "/deals", label: "All deals" },
                ]
          }
        />
        <div className="view-as" role="group" aria-label="Whose view">
          {PEOPLE.map(({ role: who, name, job }) =>
            who === role ? (
              <span key={who} aria-current="true">
                {name}, {job}
              </span>
            ) : (
              <form key={who} action={openDemo.bind(null, who)}>
                <button aria-label={`Switch to ${name}`}>
                  {name}, {job}
                </button>
              </form>
            ),
          )}
        </div>
        <DemoMenu sharePath={`/join/${workspace.token}`} seededDaysAgo={daysBetween(workspace.seededOn, today)} />
      </header>
      <main className="sheet">{children}</main>
      <ScenePanel deals={onStrips} role={role} today={today} jam={jam && { stage: jam.stage, stuck: jam.stuck }} />
    </div>
  );
}

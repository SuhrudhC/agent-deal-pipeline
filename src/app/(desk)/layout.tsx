import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { daysBetween } from "@/domain/calendar";
import { openDemo } from "@/server/actions";
import { getSession } from "@/server/session";
import { DemoMenu } from "@/ui/DemoMenu";
import { Tabs } from "@/ui/Tabs";

export default async function DeskLayout({ children }: { children: ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/?expired=1");
  const { role, workspace, today } = session;
  const isAgent = role === "agent";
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
    </div>
  );
}

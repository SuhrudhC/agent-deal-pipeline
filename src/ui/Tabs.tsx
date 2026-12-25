"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function Tabs({ tabs }: { tabs: { href: "/today" | "/deals" | "/team"; label: string; count?: number }[] }) {
  const path = usePathname();
  return (
    <nav aria-label="Pages" className="tabs">
      {tabs.map(({ href, label, count }) => (
        <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>
          {label}
          {count !== undefined && count > 0 && <span className="badge">{count}</span>}
        </Link>
      ))}
    </nav>
  );
}

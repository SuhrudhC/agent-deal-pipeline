"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function Tabs({ tabs }: { tabs: { href: "/today" | "/deals" | "/team"; label: string }[] }) {
  const path = usePathname();
  return (
    <nav aria-label="Views" className="tabs">
      {tabs.map(({ href, label }) => (
        <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>
          {label}
        </Link>
      ))}
    </nav>
  );
}

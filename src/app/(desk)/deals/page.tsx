import type { Metadata } from "next";
import { getPageData } from "@/server/page";
import { AllDeals } from "@/ui/AllDeals";

export const metadata: Metadata = { title: "All deals" };

export default async function Deals() {
  const { mine, today } = await getPageData();
  return (
    <>
      <h1>All deals</h1>
      <AllDeals deals={mine} today={today} />
    </>
  );
}

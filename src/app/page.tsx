import { openDemo } from "@/server/actions";
import { OpenButton } from "@/ui/OpenButton";

export default async function Landing({ searchParams }: PageProps<"/">) {
  const { expired } = await searchParams;
  return (
    <main className="landing">
      <div className="landing-mat">
        <h1>Deals slip when nobody calls.</h1>
        <p>
          On Slipmat, every day of silence slides a deal closer to the edge. Reach the seller and it
          goes back to the top.
        </p>
        {expired && <p role="status">That link has expired. Open a fresh demo below.</p>}
        <div className="doors">
          <form action={openDemo.bind(null, "agent")}>
            <OpenButton>Open as Daniel</OpenButton>
            <p>An agent with 27 live deals. See who needs a call today.</p>
          </form>
          <form action={openDemo.bind(null, "manager")}>
            <OpenButton>Open as Priya</OpenButton>
            <p>His manager. See where the team’s deals are stuck, without a meeting.</p>
          </form>
        </div>
        <p className="landing-note">
          No sign up. You get your own copy to change, filled with invented people and deals.
        </p>
      </div>
    </main>
  );
}

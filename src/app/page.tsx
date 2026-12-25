import { Story } from "@/desk/Story";
import { openDemo } from "@/server/actions";
import { OpenButton } from "@/ui/OpenButton";

function Doors() {
  return (
    <div className="doors">
      <form action={openDemo.bind(null, "agent")}>
        <OpenButton>Open as Daniel</OpenButton>
        <p>An agent. See who needs a call today.</p>
      </form>
      <form action={openDemo.bind(null, "manager")}>
        <OpenButton>Open as Priya</OpenButton>
        <p>Daniel’s manager. See where deals are stuck.</p>
      </form>
    </div>
  );
}

export default async function Landing({ searchParams }: PageProps<"/">) {
  const { expired, full } = await searchParams;
  return (
    <main className="landing">
      <Story />
      <section className="hero" data-step>
        <div className="hero-name">
          <p>Deals slip when nobody calls.</p>
          <h1>Slipmat</h1>
        </div>
        <p className="hero-claim">
          Every day of silence slides a deal closer to the edge. Reach the seller and it goes back to
          the top.
        </p>
        <div className="glass">
          {expired && <p role="status">That link has expired. Open a fresh demo here.</p>}
          {full && <p role="status">Every demo copy is in use right now. Try again in a day.</p>}
          <Doors />
          <p className="glass-note">No sign up. You get your own copy, filled with invented people and deals.</p>
        </div>
        <p className="scroll-hint">Scroll to see it slip</p>
      </section>
      <section className="beat" data-step>
        <div>
          <h2>Nobody calls. It slides.</h2>
          <p>Every stage has a limit on quiet days. The yellow edge is that limit.</p>
        </div>
      </section>
      <section className="beat right" data-step>
        <div>
          <h2>Past the limit, it falls off.</h2>
          <p>Texts nobody answers do not count. A deal on the wood moves up Daniel’s list for the morning.</p>
        </div>
      </section>
      <section className="beat" data-step>
        <div>
          <h2>Reach the seller. It is back.</h2>
          <p>Only a real conversation puts a deal back at the top of the mat.</p>
        </div>
      </section>
      <section className="beat last" data-step>
        <div>
          <h2>The whole pipeline, one look.</h2>
          <Doors />
        </div>
      </section>
    </main>
  );
}

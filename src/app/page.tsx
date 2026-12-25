import type { CSSProperties } from "react";
import { HoldButton } from "@/landing/HoldButton";
import { HowItWorks } from "@/landing/HowItWorks";
import { LandingShell } from "@/landing/LandingShell";
import { QuietLimits } from "@/landing/QuietLimits";
import { ScrollWords } from "@/landing/ScrollWords";
import { openDemo } from "@/server/actions";
import { OpenButton } from "@/ui/OpenButton";

function Doors() {
  return (
    <div className="doors">
      <form action={openDemo.bind(null, "agent")}>
        <OpenButton main>Open as Daniel</OpenButton>
        <p>The agent. See who to call today.</p>
      </form>
      <form action={openDemo.bind(null, "manager")}>
        <OpenButton>Open as Priya</OpenButton>
        <p>The manager. See where deals are stuck.</p>
      </form>
    </div>
  );
}

const HEADLINE = ["Never lose", "a deal", "to silence."];

const READING = [
  { view: "stages", title: "Each strip is a stage.", text: "A deal starts as a lead and moves right until the house is under contract." },
  { view: "slide", title: "Each house is a deal. It slides.", text: "Every working day without a word from the seller takes it further down." },
  { view: "limit", title: "The yellow line is the limit.", text: "Past it, the deal is on today’s list. A text nobody answers does not stop the slide." },
  { view: "back", title: "Talk to the seller. It is back on top.", text: "Only a real conversation counts." },
];

export default async function Landing({ searchParams }: PageProps<"/">) {
  const { expired, full } = await searchParams;
  return (
    <LandingShell>
      <header className="top">
        <a href="#top" className="wordmark">
          Slipmat
        </a>
        <nav aria-label="On this page">
          <a href="#how">What it does</a>
          <a href="#picture">Read the picture</a>
          <a href="#who">Who it is for</a>
        </nav>
        <a href="#open" className="button primary">
          Try the demo
        </a>
      </header>

      <section className="hero" id="top" data-view="hero" data-hold>
        <h1>
          {HEADLINE.map((line, index) => (
            <span key={line} className="rise" style={{ "--i": index } as CSSProperties}>
              <span>{line} </span>
            </span>
          ))}
        </h1>
        <div className="hero-side">
          {expired && <p role="status">That link has expired. Open a fresh demo here.</p>}
          {full && <p role="status">Every demo copy is in use right now. Try again in a few days.</p>}
          <p className="hero-claim">
            Slipmat is a deal tracker for real estate agents. It counts the days since anyone spoke to each seller, and
            tells you who to call before the deal slips away.
          </p>
          <Doors />
          <p className="small">Free demo, no sign up. The people and deals are invented.</p>
        </div>
        <HoldButton />
      </section>

      <HowItWorks />

      <div id="picture" className="reading">
        {READING.map(({ view, title, text }) => (
          <section key={view} className="beat" data-view={view}>
            <div>
              <h2>{title}</h2>
              <p>{text}</p>
            </div>
          </section>
        ))}
      </div>

      <section className="paper who" id="who" aria-labelledby="who-title">
        <ScrollWords id="who-title">Two people open it. Each gets one answer.</ScrollWords>
        <div className="who-pair">
          <article>
            <h3>Daniel, the agent</h3>
            <p className="ask">Who do I call next?</p>
            <p>About 30 live deals, and a phone between houses. He starts at the top, calls, logs it, and moves on.</p>
            <form action={openDemo.bind(null, "agent")}>
              <OpenButton main>Open Daniel’s list</OpenButton>
            </form>
          </article>
          <article>
            <h3>Priya, his manager</h3>
            <p className="ask">Where are we stuck?</p>
            <p>Three agents and no time for status meetings. She sees the jam, opens the deals in it, and asks one question.</p>
            <form action={openDemo.bind(null, "manager")}>
              <OpenButton>Open Priya’s team</OpenButton>
            </form>
          </article>
        </div>
        <QuietLimits />
      </section>

      <section className="finish" id="open" data-view="all" data-hold>
        <h2>The list is ready. Who is first?</h2>
        <Doors />
        <p className="small">You get your own copy to change, break and reset.</p>
      </section>
    </LandingShell>
  );
}

import Link from "next/link";

export default function NotFound() {
  return (
    <main className="landing">
      <div className="landing-mat">
        <h1>That page is not here.</h1>
        <p>The deal may belong to another copy of the demo, or was removed by a reset.</p>
        <Link className="button primary" href="/today">
          Go to today
        </Link>
      </div>
    </main>
  );
}

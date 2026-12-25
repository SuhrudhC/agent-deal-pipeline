"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="landing">
      <div className="landing-mat">
        <h1>This page did not load.</h1>
        <p>Your deals are saved. The database may be waking up, which takes a few seconds.</p>
        <button className="button primary" onClick={reset}>
          Try again
        </button>
      </div>
    </main>
  );
}

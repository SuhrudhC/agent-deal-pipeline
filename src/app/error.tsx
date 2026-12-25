"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="lost">
      <div className="scene-photo" />
      <div>
        <h1>This page did not load.</h1>
        <p>Your deals are saved. The database may be waking up, which takes a few seconds.</p>
        <button className="button primary" onClick={reset}>
          Try again
        </button>
      </div>
    </main>
  );
}

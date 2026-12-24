"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div>
        <h1 className="text-xl font-semibold text-navy">This page didn&apos;t load</h1>
        <p className="mt-2 mb-5 text-sm text-muted">
          The CRM couldn&apos;t reach its database. Check your connection and try again.
        </p>
        <button className="btn btn-primary" onClick={reset}>
          Try again
        </button>
      </div>
    </main>
  );
}

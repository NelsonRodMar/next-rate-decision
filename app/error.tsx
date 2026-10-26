"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-start justify-center gap-4 px-4 font-sans sm:px-6">
      <h1 className="text-2xl font-semibold">Couldn&apos;t load Polymarket data</h1>
      <p className="text-zinc-500">
        The Polymarket API may be temporarily unavailable.
      </p>
      <button
        onClick={reset}
        className="rounded-full bg-foreground px-5 py-2 text-sm font-medium text-background"
      >
        Try again
      </button>
    </main>
  );
}

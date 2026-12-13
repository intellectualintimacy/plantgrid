"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function Error({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest = error instanceof Error && "digest" in error ? String(error.digest ?? "") : "";

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#09090b] px-6 text-zinc-100">
      <div className="w-full max-w-lg rounded-xl border border-white/10 bg-zinc-900/60 p-8 text-center">
        <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-amber-400">
          PlantGrid
        </p>
        <h1 className="mt-4 font-mono text-2xl font-bold uppercase text-white">
          Dispatch interrupted
        </h1>
        <p className="mt-3 text-sm text-zinc-400">
          This screen hit an unexpected fault. Your fleet data is unchanged. Try again, or call direct dispatch on +27 69 834 3972.
        </p>
        {digest ? (
          <p className="mt-4 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
            Reference {digest}
          </p>
        ) : null}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={() => retry()}
            className="h-11 bg-amber-400 px-6 font-mono text-xs font-bold uppercase tracking-wider text-zinc-950 hover:bg-amber-300"
          >
            Try again
          </button>
          <Link
            href="/"
            className="inline-flex h-11 items-center justify-center border border-white/10 px-6 font-mono text-xs uppercase tracking-wider text-zinc-300 hover:border-white/30"
          >
            Back to marketplace
          </Link>
        </div>
      </div>
    </div>
  );
}

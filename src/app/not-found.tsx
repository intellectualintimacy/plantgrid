import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#09090b] px-6 text-zinc-100">
      <div className="w-full max-w-lg rounded-xl border border-white/10 bg-zinc-900/60 p-8 text-center">
        <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-amber-400">
          PlantGrid
        </p>
        <h1 className="mt-4 font-mono text-2xl font-bold uppercase text-white">
          Page not on the grid
        </h1>
        <p className="mt-3 text-sm text-zinc-400">
          That address doesn&apos;t match a marketplace, fleet, or dispatch route.
        </p>
        <Link
          href="/"
          className="mt-8 inline-flex h-11 items-center justify-center bg-amber-400 px-6 font-mono text-xs font-bold uppercase tracking-wider text-zinc-950 hover:bg-amber-300"
        >
          Enter the marketplace
        </Link>
      </div>
    </div>
  );
}

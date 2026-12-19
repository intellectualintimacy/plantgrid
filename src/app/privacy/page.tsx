// src/app/privacy/page.tsx
import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { ArrowLeft, ShieldCheck, Lock } from "lucide-react";

export const metadata: Metadata = {
  title: "Platform Privacy Policy | PlantGrid South Africa",
  description: "POPIA-compliant platform privacy policy for PlantGrid South Africa.",
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-300 font-sans antialiased selection:bg-amber-400 selection:text-black">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-white/[0.08] bg-zinc-950/80 backdrop-blur-xl">
        <div className="mx-auto flex h-20 max-w-5xl items-center justify-between px-6">
          <Link href="/" className="inline-flex items-center gap-3 group">
            <div className="relative flex items-center rounded-lg bg-white/95 px-3 py-1.5 shadow-md border border-white/20 transition-all duration-300 group-hover:bg-white">
              <Image
                src="/PlantGrid_Logo.png"
                alt="PlantGrid South Africa"
                width={140}
                height={35}
                className="h-7 w-auto object-contain"
              />
            </div>
          </Link>
          <Link
            href="/"
            className="flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-zinc-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Return to Site</span>
          </Link>
        </div>
      </header>

      {/* Main Document Body */}
      <main className="mx-auto max-w-4xl px-6 py-16 space-y-12">
        {/* Document Header */}
        <div className="border-b border-white/10 pb-8 space-y-3 font-mono">
          <h1 className="text-3xl sm:text-4xl font-bold uppercase tracking-tight text-white font-sans">
            Platform Privacy Policy
          </h1>
          <p className="text-xs text-zinc-400">
            Governing the collection, processing, and protection of personal information under the Protection of Personal Information Act 4 of 2013 (POPIA).
          </p>
        </div>

        <article className="space-y-10 text-sm leading-relaxed font-sans text-zinc-300">
          <section className="space-y-3">
            <h2 className="text-lg font-bold font-mono uppercase text-white tracking-wide text-amber-400/90">
              3.1 Introduction &amp; 3.2 Responsible Party
            </h2>
            <p>
              PlantGrid South Africa ("PlantGrid", "we", "us" or "our") respects the privacy of individuals and is committed to protecting personal information processed through its website, platform, supplier portal, contractor dashboard and associated operations.
            </p>
            <p>
              For purposes of POPIA, the responsible party is PlantGrid South Africa. Direct privacy queries and Information Officer requests can be submitted to: <strong className="text-white font-mono">info@plantgrid.co.za</strong> or via our direct desk at <strong className="text-white font-mono">+27 69 834 3972</strong>.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold font-mono uppercase text-white tracking-wide text-amber-400/90">
              3.3 Personal Information We Collect
            </h2>
            <p>The information we collect depends on how you interact with PlantGrid:</p>
            <ul className="list-disc pl-6 space-y-2 text-zinc-400">
              <li><strong className="text-white">Identity &amp; Contact:</strong> Full names, contact telephone numbers, business email addresses, company registration numbers.</li>
              <li><strong className="text-white">Contractor &amp; Site Data:</strong> Project names, physical site delivery addresses, site manager telephone numbers, site access instructions, equipment specifications.</li>
              <li><strong className="text-white">Supplier &amp; Fleet Information:</strong> Plant yard depot addresses, fleet numbers, ownership declarations, wholesale rate structures, driver/operator licenses.</li>
              <li><strong className="text-white">Operational &amp; Off-Hire Records:</strong> Digital off-hire timestamps, proof-of-delivery notes, breakdown incident reports, and machine meter readings.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold font-mono uppercase text-white tracking-wide text-amber-400/90">
              3.7 Sharing &amp; 3.8 Commercial Confidentiality
            </h2>
            <p>
              PlantGrid enforces strict commercial disintermediation defenses that protect both sides:
            </p>
            <ol className="list-decimal pl-6 space-y-2">
              <li>Contractor contact details are never disclosed to plant yards prior to an active, confirmed dispatch order.</li>
              <li>Supplier internal wholesale pricing and supplier company names are never disclosed to contractors on public marketplace queries.</li>
              <li>Information is shared on a strict need-to-know basis solely to mobilize equipment to site safely.</li>
              <li>PlantGrid never sells personal data to third parties.</li>
            </ol>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold font-mono uppercase text-white tracking-wide text-amber-400/90">
              3.11 Security Safeguards &amp; 3.15 Data-Subject Rights
            </h2>
            <p>
              PlantGrid maintains role-based access control, encrypted database storage, and SSL-secured data transmission to protect all customer and fleet records.
            </p>
            <p>
              Under POPIA, you have the right to request access to your personal information, request correction of inaccurate data, object to processing, or lodge a complaint with the South African Information Regulator (inforegulator.org.za).
            </p>
          </section>

          <section className="border-t border-white/10 pt-6 font-mono text-xs text-zinc-500">
            <p>© 2026 PlantGrid Logistics (Pty) Ltd. Republic of South Africa.</p>
          </section>
        </article>
      </main>
    </div>
  );
}
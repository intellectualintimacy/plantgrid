// src/app/login/page.tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { login, registerContractor, registerPartner } from "./actions";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Loader2, HardHat, Truck } from "lucide-react";

type AuthTab = "login" | "contractor" | "partner";

export default function LoginPage() {
  const [tab, setTab] = useState<AuthTab>("contractor");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    try {
      const formData = new FormData(e.currentTarget);
      const result = await login(formData);
      if (result?.error) {
        setErrorMsg(result.error);
        setLoading(false);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.includes("NEXT_REDIRECT")) {
        setErrorMsg(msg);
        setLoading(false);
      }
    }
  }

  async function handleContractorRegister(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    try {
      const formData = new FormData(e.currentTarget);
      const result = await registerContractor(formData);
      if (result?.error) {
        setErrorMsg(result.error);
        setLoading(false);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.includes("NEXT_REDIRECT")) {
        setErrorMsg(msg);
        setLoading(false);
      }
    }
  }

  async function handlePartnerRegister(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    try {
      const formData = new FormData(e.currentTarget);
      const result = await registerPartner(formData);
      if (result?.error) {
        setErrorMsg(result.error);
        setLoading(false);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.includes("NEXT_REDIRECT")) {
        setErrorMsg(msg);
        setLoading(false);
      }
    }
  }

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 flex flex-col justify-center items-center px-4 sm:px-6 py-12 antialiased">
      {/* Brand */}
      <Link href="/" className="flex items-center gap-2 mb-8 group">
        <div className="flex h-8 w-8 items-center justify-center border border-amber-400 bg-amber-400 font-mono text-xs font-bold text-zinc-950">
          PG
        </div>
        <span className="font-mono text-base font-bold tracking-widest text-white uppercase">
          PLANT<span className="text-amber-400">GRID</span> AUTH
        </span>
      </Link>

      {/* Auth Card */}
      <div className="w-full max-w-lg rounded-xl border border-white/10 bg-zinc-900/60 p-6 sm:p-8 backdrop-blur-md shadow-2xl">
        {/* 3-Tab Selector */}
        <div className="grid grid-cols-3 gap-1.5 border-b border-white/10 pb-5 mb-6 text-center">
          <button
            type="button"
            onClick={() => {
              setTab("login");
              setErrorMsg(null);
            }}
            className={`font-mono text-[11px] font-bold uppercase tracking-wider py-2.5 rounded transition-all ${
              tab === "login"
                ? "bg-amber-400 text-zinc-950 shadow-md"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            Sign In
          </button>

          <button
            type="button"
            onClick={() => {
              setTab("contractor");
              setErrorMsg(null);
            }}
            className={`font-mono text-[11px] font-bold uppercase tracking-wider py-2.5 rounded transition-all flex items-center justify-center gap-1.5 ${
              tab === "contractor"
                ? "bg-amber-400 text-zinc-950 shadow-md"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            <HardHat className="h-3.5 w-3.5 hidden sm:inline-block" />
            <span>Hire Plant</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab("partner");
              setErrorMsg(null);
            }}
            className={`font-mono text-[11px] font-bold uppercase tracking-wider py-2.5 rounded transition-all flex items-center justify-center gap-1.5 ${
              tab === "partner"
                ? "bg-amber-400 text-zinc-950 shadow-md"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            <Truck className="h-3.5 w-3.5 hidden sm:inline-block" />
            <span>List Fleet</span>
          </button>
        </div>

        {errorMsg && (
          <div className="mb-6 rounded border border-red-500/20 bg-red-500/10 p-3 text-xs font-mono text-red-400">
            {errorMsg}
          </div>
        )}

        {/* TAB 1: Sign In */}
        {tab === "login" && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <Label className="text-xs font-mono uppercase text-zinc-400">
                Email Address
              </Label>
              <Input
                name="email"
                type="email"
                required
                placeholder="contractor@site.co.za or partner@yard.com"
                className="mt-1.5 h-11 bg-zinc-950 border-zinc-700 text-zinc-100 font-mono text-sm"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <Label className="text-xs font-mono uppercase text-zinc-400">
                  Password
                </Label>
                <Link
                  href="/forgot-password"
                  className="text-[11px] font-mono text-amber-400 hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <Input
                name="password"
                type="password"
                required
                placeholder="••••••••"
                className="mt-1.5 h-11 bg-zinc-950 border-zinc-700 text-zinc-100 font-mono text-sm"
              />
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full h-11 bg-amber-400 hover:bg-amber-300 text-zinc-950 font-mono text-xs font-bold uppercase tracking-wider mt-2"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Authenticate & Open Portal"}
            </Button>
          </form>
        )}

        {/* TAB 2: Contractor / Buyer Registration */}
        {tab === "contractor" && (
          <form onSubmit={handleContractorRegister} className="space-y-4">
            <div className="bg-amber-400/10 border border-amber-400/20 rounded p-2.5 font-mono text-[11px] text-amber-300">
              For construction firms, civil contractors, and site project managers hiring equipment.
            </div>

            <div>
              <Label className="text-xs font-mono uppercase text-zinc-400">
                Company / Trading Name
              </Label>
              <Input
                name="companyName"
                required
                placeholder="e.g. WBHO Civils, Enkululekweni"
                className="mt-1.5 h-11 bg-zinc-950 border-zinc-700 text-zinc-100 font-mono text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-mono uppercase text-zinc-400">
                  Site Contact Name
                </Label>
                <Input
                  name="contactName"
                  required
                  placeholder="Mr Nqoko"
                  className="mt-1.5 h-11 bg-zinc-950 border-zinc-700 text-zinc-100 font-mono text-sm"
                />
              </div>

              <div>
                <Label className="text-xs font-mono uppercase text-zinc-400">
                  Phone (Mobile)
                </Label>
                <Input
                  name="phone"
                  required
                  placeholder="+27 69 834 3543"
                  className="mt-1.5 h-11 bg-zinc-950 border-zinc-700 text-zinc-100 font-mono text-sm"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-mono uppercase text-zinc-400">
                Account Email
              </Label>
              <Input
                name="email"
                type="email"
                required
                placeholder="sibalukhulu.collabs@gmail.com"
                className="mt-1.5 h-11 bg-zinc-950 border-zinc-700 text-zinc-100 font-mono text-sm"
              />
            </div>

            <div>
              <Label className="text-xs font-mono uppercase text-zinc-400">
                Set Password (Min 6 chars)
              </Label>
              <Input
                name="password"
                type="password"
                required
                minLength={6}
                placeholder="••••••••"
                className="mt-1.5 h-11 bg-zinc-950 border-zinc-700 text-zinc-100 font-mono text-sm"
              />
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full h-11 bg-amber-400 hover:bg-amber-300 text-zinc-950 font-mono text-xs font-bold uppercase tracking-wider mt-2"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create Contractor Account"}
            </Button>
          </form>
        )}

        {/* TAB 3: Plant Yard / Supplier Registration */}
        {tab === "partner" && (
          <form onSubmit={handlePartnerRegister} className="space-y-4">
            <div className="bg-amber-400/10 border border-amber-400/20 rounded p-2.5 font-mono text-[11px] text-amber-300">
              For plant hire yards and equipment owners looking to deploy machines through PlantGrid.
            </div>

            <div>
              <Label className="text-xs font-mono uppercase text-zinc-400">
                Plant Yard / Company Name
              </Label>
              <Input
                name="companyName"
                required
                placeholder="e.g. Boland Earthmoving Plant Hire"
                className="mt-1.5 h-11 bg-zinc-950 border-zinc-700 text-zinc-100 font-mono text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-mono uppercase text-zinc-400">
                  Yard Manager Name
                </Label>
                <Input
                  name="contactName"
                  required
                  placeholder="Pieter Joubert"
                  className="mt-1.5 h-11 bg-zinc-950 border-zinc-700 text-zinc-100 font-mono text-sm"
                />
              </div>

              <div>
                <Label className="text-xs font-mono uppercase text-zinc-400">
                  Yard Mobile #
                </Label>
                <Input
                  name="phone"
                  required
                  placeholder="+27 83 555 1234"
                  className="mt-1.5 h-11 bg-zinc-950 border-zinc-700 text-zinc-100 font-mono text-sm"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-mono uppercase text-zinc-400">
                Primary Depot City / Yard
              </Label>
              <Input
                name="depotCity"
                required
                placeholder="e.g. Paarden Eiland, Cape Town"
                className="mt-1.5 h-11 bg-zinc-950 border-zinc-700 text-zinc-100 font-mono text-sm"
              />
            </div>

            <div>
              <Label className="text-xs font-mono uppercase text-zinc-400">
                Account Email
              </Label>
              <Input
                name="email"
                type="email"
                required
                placeholder="dispatch@bolandplant.co.za"
                className="mt-1.5 h-11 bg-zinc-950 border-zinc-700 text-zinc-100 font-mono text-sm"
              />
            </div>

            <div>
              <Label className="text-xs font-mono uppercase text-zinc-400">
                Set Password (Min 6 chars)
              </Label>
              <Input
                name="password"
                type="password"
                required
                minLength={6}
                placeholder="••••••••"
                className="mt-1.5 h-11 bg-zinc-950 border-zinc-700 text-zinc-100 font-mono text-sm"
              />
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full h-11 bg-amber-400 hover:bg-amber-300 text-zinc-950 font-mono text-xs font-bold uppercase tracking-wider mt-2"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create Fleet Account"}
            </Button>
          </form>
        )}
      </div>

      <p className="mt-6 text-zinc-500 font-mono text-[11px]">
        Protected by PlantGrid Non-Circumvention Protocols
      </p>
    </div>
  );
}
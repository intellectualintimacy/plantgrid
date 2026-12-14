// src/app/forgot-password/page.tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Loader2, Mail, CheckCircle2, ArrowLeft } from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    const supabase = createClient();
    const siteUrl = window.location.origin;

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${siteUrl}/reset-password`,
    });

    setLoading(false);

    if (error) {
      setErrorMsg(error.message);
    } else {
      setSuccess(true);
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

      <div className="w-full max-w-md rounded-xl border border-white/10 bg-zinc-900/60 p-6 sm:p-8 backdrop-blur-md shadow-2xl">
        {success ? (
          <div className="text-center py-4 space-y-4 font-mono">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 mx-auto">
              <CheckCircle2 className="h-8 w-8" />
            </div>

            <h2 className="text-lg font-bold text-white uppercase">
              Reset Link Dispatched
            </h2>

            <p className="text-xs text-zinc-400 leading-relaxed">
              We sent password reset instructions to: <br />
              <strong className="text-amber-300">{email}</strong>
            </p>

            <p className="text-[11px] text-zinc-500 pt-2">
              Please check your inbox and spam folder. Click the link in the email to set a new password.
            </p>

            <Link
              href="/login"
              className="inline-flex items-center gap-2 text-xs text-amber-400 hover:underline pt-4"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
            </Link>
          </div>
        ) : (
          <div>
            <div className="mb-6 space-y-1">
              <h1 className="font-mono text-xl font-bold uppercase text-white">
                Reset Your Password
              </h1>
              <p className="font-mono text-xs text-zinc-400">
                Enter your account email to receive reset instructions.
              </p>
            </div>

            {errorMsg && (
              <div className="mb-4 rounded border border-red-500/20 bg-red-500/10 p-3 text-xs font-mono text-red-400">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label className="text-xs font-mono uppercase text-zinc-400">
                  Account Email
                </Label>
                <Input
                  type="email"
                  required
                  placeholder="contractor@site.co.za"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 h-11 bg-zinc-950 border-zinc-700 text-zinc-100 font-mono text-sm"
                />
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full h-11 bg-amber-400 hover:bg-amber-300 text-zinc-950 font-mono text-xs font-bold uppercase tracking-wider mt-2"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Send Reset Instructions"}
              </Button>

              <div className="pt-4 text-center">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 font-mono text-xs text-zinc-400 hover:text-white transition-colors"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
                </Link>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
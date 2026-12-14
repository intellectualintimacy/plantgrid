// src/app/reset-password/page.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Loader2, Lock, CheckCircle2 } from "lucide-react";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (password.length < 6) {
      setErrorMsg("Password must be at least 6 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    setLoading(true);

    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({
      password: password,
    });

    setLoading(false);

    if (error) {
      setErrorMsg(error.message);
    } else {
      setSuccess(true);
      setTimeout(() => {
        router.push("/login");
      }, 2500);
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
          <div className="text-center py-4 space-y-3 font-mono">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 mx-auto">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h2 className="text-lg font-bold text-white uppercase">
              Password Updated Successfully
            </h2>
            <p className="text-xs text-zinc-400">
              Your new password is saved. Redirecting you to sign in...
            </p>
          </div>
        ) : (
          <div>
            <div className="mb-6 space-y-1">
              <h1 className="font-mono text-xl font-bold uppercase text-white">
                Set New Password
              </h1>
              <p className="font-mono text-xs text-zinc-400">
                Choose a secure password for your PlantGrid account.
              </p>
            </div>

            {errorMsg && (
              <div className="mb-4 rounded border border-red-500/20 bg-red-500/10 p-3 text-xs font-mono text-red-400">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleReset} className="space-y-4 font-mono text-xs">
              <div>
                <Label className="uppercase text-zinc-400">New Password</Label>
                <Input
                  type="password"
                  required
                  minLength={6}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1.5 h-11 bg-zinc-950 border-zinc-700 text-zinc-100 text-sm"
                />
              </div>

              <div>
                <Label className="uppercase text-zinc-400">Confirm Password</Label>
                <Input
                  type="password"
                  required
                  minLength={6}
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="mt-1.5 h-11 bg-zinc-950 border-zinc-700 text-zinc-100 text-sm"
                />
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full h-11 bg-amber-400 hover:bg-amber-300 text-zinc-950 font-bold uppercase tracking-wider text-xs mt-2"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Update Password & Sign In"}
              </Button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
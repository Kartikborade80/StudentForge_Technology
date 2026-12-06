"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { BrandMark } from "@/components/Navbar";
import { apiFetch, setStoredToken } from "@/lib/api";
import {
  CheckCircle2,
  KeyRound,
  Loader2,
  ShieldAlert,
  ArrowRight,
} from "lucide-react";

function SetupPasswordInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token") || "";

  const [checking, setChecking] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);
  const [accountInfo, setAccountInfo] = useState<{
    user_code: string;
    full_name: string;
    email: string;
    role: string;
    college: string | null;
  } | null>(null);
  const [error, setError] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!token) {
      setChecking(false);
      setTokenValid(false);
      setError("Password setup token is missing from the URL.");
      return;
    }

    apiFetch(`/auth/setup-password?token=${encodeURIComponent(token)}`)
      .then(async (res) => {
        const data = await res.json();
        if (res.ok && data.valid) {
          setTokenValid(true);
          setAccountInfo(data.user);
        } else {
          setTokenValid(false);
          setError(data.error || data.detail || "Invalid or expired password setup link.");
        }
      })
      .catch(() => {
        setError("Unable to verify setup link.");
      })
      .finally(() => setChecking(false));
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch("/auth/setup-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || data.detail || "Could not complete password setup.");
      } else {
        if (data.access_token) setStoredToken(data.access_token);
        router.push(data.role === "ADMIN" ? "/admin" : "/dashboard");
        router.refresh();
      }
    } catch {
      setError("Network error occurred.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-md rounded-2xl bg-white p-7 sm:p-8 text-slate-900 card-elevated">
      {checking ? (
        <div className="py-10 text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#5E24E4]" />
          <p className="mt-3 text-sm font-medium text-slate-600">
            Verifying your password setup token...
          </p>
        </div>
      ) : !tokenValid ? (
        <div className="py-4 text-center">
          <ShieldAlert className="mx-auto h-11 w-11 text-rose-500" />
          <h2 className="mt-4 font-display text-xl font-bold text-slate-900">
            Invalid or Expired Setup Link
          </h2>
          <p className="mt-2 text-sm text-slate-600">{error}</p>
          <Link
            href="/login"
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#5E24E4] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#6E35F3]"
          >
            Request New Link on Login Page
          </Link>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-[#5E24E4]">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-slate-900">
                Set Up Your Password
              </h1>
              <p className="text-xs text-slate-500">
                Activate your StudentForge Dashboard access
              </p>
            </div>
          </div>

          {accountInfo && (
            <div className="mt-5 rounded-xl border border-violet-200/70 bg-violet-50/60 p-4 text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Unique User ID:</span>
                <span className="font-mono font-bold text-[#5E24E4]">
                  {accountInfo.user_code}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Account Name:</span>
                <span className="font-semibold text-slate-800">
                  {accountInfo.full_name}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Email:</span>
                <span className="text-slate-700">{accountInfo.email}</span>
              </div>
            </div>
          )}

          {error && (
            <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Create Password (min. 8 characters)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter strong password"
                className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-[#5E24E4] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Confirm Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-[#5E24E4] focus:bg-white focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#5E24E4] px-5 py-3 text-sm font-semibold text-white hover:bg-[#6E35F3] disabled:opacity-60 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Activating Account...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  Save Password &amp; Open Dashboard
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        </>
      )}
    </div>
  );
}

export default function SetupPasswordPage() {
  return (
    <div className="min-h-screen hero-gradient flex flex-col justify-between p-4 sm:p-8 text-white">
      <div className="mx-auto w-full max-w-5xl flex items-center justify-between">
        <Link href="/" className="inline-flex items-center gap-2.5 text-white">
          <BrandMark />
          <span className="font-display text-lg font-bold">
            StudentForge Technology
          </span>
        </Link>
        <Link href="/login" className="text-xs font-medium text-violet-200 hover:text-white">
          Sign In Instead
        </Link>
      </div>

      <div className="my-8">
        <Suspense
          fallback={
            <div className="mx-auto w-full max-w-md rounded-2xl bg-white p-8 text-center text-slate-700">
              Loading setup link...
            </div>
          }
        >
          <SetupPasswordInner />
        </Suspense>
      </div>

      <div className="text-center text-xs text-slate-400">
        StudentForge Technology • Encrypted Account Activation
      </div>
    </div>
  );
}

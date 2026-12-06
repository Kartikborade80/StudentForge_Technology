"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BrandMark } from "@/components/Navbar";
import { apiFetch, setStoredToken } from "@/lib/api";
import {
  ArrowLeft,
  ArrowRight,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  UserCheck,
  ExternalLink,
} from "lucide-react";

export default function StudentLoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "reset">("login");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [resetResult, setResetResult] = useState<{
    message: string;
    setupLink?: string;
    userCode?: string;
  } | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await apiFetch("/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || data.detail || "Sign in failed.");
      } else {
        if (data.access_token) setStoredToken(data.access_token);
        router.push("/dashboard");
        router.refresh();
      }
    } catch {
      setError("Network error contacting FastAPI backend.");
    } finally {
      setLoading(false);
    }
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setResetResult(null);
    setLoading(true);
    try {
      const res = await apiFetch("/auth/request-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || data.detail || "Unable to send setup link.");
      } else {
        setResetResult({
          message: data.message,
          setupLink: data.email_preview?.setup_link,
          userCode: data.email_preview?.user_code,
        });
      }
    } catch {
      setError("Network error while requesting setup link.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen hero-gradient flex flex-col justify-between p-4 sm:p-8 text-white">
      <div className="mx-auto w-full max-w-6xl flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 text-white hover:opacity-90"
        >
          <BrandMark />
          <span className="font-display text-lg font-bold tracking-tight">
            StudentForge Technology
          </span>
        </Link>
        <div className="flex items-center gap-4 text-xs sm:text-sm">
          <Link
            href="/admin/login"
            className="text-slate-300 hover:text-white transition-colors"
          >
            Admin Portal
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-violet-200 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Website
          </Link>
        </div>
      </div>

      <div className="mx-auto my-8 grid w-full max-w-5xl grid-cols-1 items-center gap-10 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-violet-200">
            <UserCheck className="h-3.5 w-3.5" />
            Student &amp; Team Member Portal
          </span>
          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Track Your Project Build, Repos, Domain &amp; Team Updates
          </h1>
          <p className="text-sm sm:text-base leading-relaxed text-slate-200/85">
            Sign in using the Unique Student User ID (e.g.{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-xs text-violet-200">
              SFT-2026-1001
            </code>
            ) or your registered email address.
          </p>

          <div className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-md space-y-2 text-xs text-slate-200">
            <div className="font-semibold text-white uppercase tracking-wider text-[11px]">
              First-Time Student Onboarding
            </div>
            <p className="leading-relaxed text-slate-200/90">
              After purchasing a package and submitting your project request, check your registered email for your Unique User ID and one-click password setup link.
            </p>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="rounded-2xl bg-white p-7 sm:p-8 text-slate-900 card-elevated">
            <div className="mb-6 flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-slate-900">
                  {mode === "login"
                    ? "Student Sign In"
                    : "Request Password Setup Link"}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {mode === "login"
                    ? "Enter your Unique User ID or registered email"
                    : "We will send a fresh setup link to your registered email"}
                </p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-[#5E24E4]">
                {mode === "login" ? (
                  <Lock className="h-5 w-5" />
                ) : (
                  <KeyRound className="h-5 w-5" />
                )}
              </div>
            </div>

            {error && (
              <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            {resetResult && (
              <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900 space-y-2">
                <p className="font-medium">{resetResult.message}</p>
                {resetResult.setupLink && (
                  <Link
                    href={resetResult.setupLink.replace(/^https?:\/\/[^/]+/, "")}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#5E24E4] px-3 py-1.5 font-semibold text-white hover:bg-[#6E35F3]"
                  >
                    Open Setup Link
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
            )}

            {mode === "login" ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                    Unique User ID or Email
                  </label>
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="SFT-2026-1001 or student@college.edu"
                    className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-[#5E24E4] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-[#5E24E4] focus:bg-white focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#5E24E4] px-5 py-3 text-sm font-semibold text-white hover:bg-[#6E35F3] disabled:opacity-60 cursor-pointer"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Signing In...
                    </>
                  ) : (
                    <>
                      Access Student Dashboard
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setMode("reset");
                      setError("");
                    }}
                    className="font-semibold text-[#5E24E4] hover:underline cursor-pointer"
                  >
                    Need a password setup or reset link?
                  </button>
                  <Link
                    href="/submit-project"
                    className="font-medium text-slate-600 hover:text-slate-900"
                  >
                    New student? Start Project →
                  </Link>
                </div>
              </form>
            ) : (
              <form onSubmit={handleRequestReset} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                    Unique User ID or Registered Email
                  </label>
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="e.g. SFT-2026-1001 or yourname@college.edu"
                    className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-[#5E24E4] focus:bg-white focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#5E24E4] px-5 py-3 text-sm font-semibold text-white hover:bg-[#6E35F3] disabled:opacity-60 cursor-pointer"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Sending Link...
                    </>
                  ) : (
                    <>
                      <Mail className="h-4 w-4" />
                      Email Setup Link
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setError("");
                    setResetResult(null);
                  }}
                  className="w-full text-center text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  ← Back to Password Sign In
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-6xl text-center text-xs text-slate-400">
        StudentForge Technology • JWT-Protected Student &amp; Team Portal
      </div>
    </div>
  );
}

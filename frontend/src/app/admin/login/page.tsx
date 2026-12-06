"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BrandMark } from "@/components/Navbar";
import { apiFetch, setStoredToken } from "@/lib/api";
import {
  ArrowLeft,
  ArrowRight,
  Loader2,
  ShieldCheck,
  Lock,
} from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await apiFetch("/auth/admin-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || data.detail || "Invalid administrator credentials.");
      } else {
        if (data.access_token) setStoredToken(data.access_token);
        router.push("/admin");
        router.refresh();
      }
    } catch {
      setError("Network error contacting FastAPI backend.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen admin-gradient flex flex-col justify-between p-4 sm:p-8 text-white">
      <div className="mx-auto w-full max-w-6xl flex items-center justify-between">
        <Link href="/" className="inline-flex items-center gap-2.5 text-white">
          <BrandMark />
          <span className="font-display text-lg font-bold tracking-tight">
            StudentForge Technology
          </span>
        </Link>
        <div className="flex items-center gap-4 text-xs sm:text-sm">
          <Link href="/login" className="text-slate-300 hover:text-white">
            Student Login
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-violet-200 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Public Website
          </Link>
        </div>
      </div>

      <div className="mx-auto my-8 w-full max-w-md">
        <div className="rounded-2xl bg-white p-7 sm:p-8 text-slate-900 card-elevated">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#150E3A] text-violet-300">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#5E24E4]">
                Corporate Control Center
              </span>
              <h1 className="font-display text-2xl font-bold text-slate-900">
                Administrator Login
              </h1>
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
            Authorized company administrators only. Sign in with your administrator email or Admin ID (<code className="font-mono text-[#5E24E4]">ADM-...</code>).
          </div>

          {error && (
            <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Admin ID or Email
              </label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="admin@studentforgetech.com"
                className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-[#5E24E4] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Administrator Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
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
                  Authenticating...
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4" />
                  Sign In to Admin Dashboard
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      <div className="text-center text-xs text-slate-400">
        Restricted to Authorized StudentForge Technology Administrators
      </div>
    </div>
  );
}

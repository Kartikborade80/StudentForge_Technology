"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Loader2, ShieldCheck } from "lucide-react";

export function NavigationProgressBar() {
  const pathname = usePathname();
  const [navigating, setNavigating] = useState(false);

  useEffect(() => {
    setNavigating(false);
  }, [pathname]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement | null)?.closest("a");
      if (!target) return;
      const href = target.getAttribute("href");
      if (
        !href ||
        href.startsWith("#") ||
        href.startsWith("http") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:") ||
        target.target === "_blank"
      ) {
        return;
      }
      if (href !== pathname) {
        setNavigating(true);
      }
    };
    document.addEventListener("click", onDocClick);
    return () => document.removeEventListener("click", onDocClick);
  }, [pathname]);

  if (!navigating) return null;

  return (
    <div
      role="progressbar"
      aria-label="Loading page"
      className="fixed inset-x-0 top-0 z-[90] h-1 bg-violet-950/20 overflow-hidden"
    >
      <div className="h-full w-2/3 animate-pulse bg-gradient-to-r from-[#5E24E4] via-violet-400 to-[#5E24E4]" />
    </div>
  );
}

export function ProcessingModal({
  open,
  title,
  message = "Please wait while we process your request...",
}: {
  open: boolean;
  title: string;
  message?: string;
}) {
  if (!open) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0C0824]/75 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#140D37] p-6 text-center text-white shadow-2xl">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#5E24E4]/25 border border-violet-400/30">
          <Loader2 className="h-6 w-6 animate-spin text-violet-300" />
        </div>
        <h3 className="mt-4 font-display text-lg font-bold text-white">
          {title}
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
          {message}
        </p>
        <div className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-medium text-violet-200/80">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
          Encrypted FastAPI &amp; Supabase Processing
        </div>
      </div>
    </div>
  );
}

export function DashboardSkeleton({ title = "Loading Workspace..." }: { title?: string }) {
  return (
    <div className="min-h-screen bg-[#F8F9FC]">
      <div className="admin-gradient h-40 px-4 py-8 text-white">
        <div className="mx-auto max-w-7xl space-y-3">
          <div className="h-4 w-40 rounded bg-white/15 animate-pulse" />
          <div className="h-8 w-72 rounded bg-white/20 animate-pulse" />
          <div className="flex items-center gap-2 text-xs text-violet-200 pt-1">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>{title}</span>
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-28 rounded-2xl border border-slate-200 bg-white p-5 animate-pulse space-y-3"
            >
              <div className="h-3 w-24 rounded bg-slate-200" />
              <div className="h-7 w-20 rounded bg-slate-200" />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 h-80 rounded-2xl border border-slate-200 bg-white p-6 animate-pulse" />
          <div className="lg:col-span-5 h-80 rounded-2xl border border-slate-200 bg-white p-6 animate-pulse" />
        </div>
      </div>
    </div>
  );
}

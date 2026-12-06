import { Loader2 } from "lucide-react";

export default function GlobalLoading() {
  return (
    <div className="min-h-screen bg-[#F8F9FC]">
      <div className="hero-gradient h-28 flex items-center px-6">
        <div className="mx-auto w-full max-w-7xl flex items-center gap-3 text-white">
          <Loader2 className="h-5 w-5 animate-spin text-violet-300" />
          <span className="text-sm font-medium text-violet-100">
            Loading StudentForge Technology...
          </span>
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
        <div className="h-10 w-64 rounded-xl bg-slate-200 animate-pulse" />
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="h-52 rounded-2xl border border-slate-200 bg-white animate-pulse"
            />
          ))}
        </div>
      </div>
    </div>
  );
}

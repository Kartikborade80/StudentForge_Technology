import Link from "next/link";
import { Check, Clock, Users, ArrowRight, Sparkles } from "lucide-react";
import { formatInr } from "@/lib/utils";
import { PackageDTO } from "@/lib/api";

export function PackageCards({ packages }: { packages: PackageDTO[] }) {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
      {packages.map((pkg) => {
        const features = pkg.features || [];
        const deliverables = pkg.deliverables || [];

        return (
          <div
            key={pkg.id}
            className={`relative flex flex-col rounded-2xl border bg-white p-6 transition-all duration-200 hover:-translate-y-1 ${
              pkg.is_popular
                ? "border-[#5E24E4] ring-2 ring-[#5E24E4]/15 shadow-xl shadow-violet-950/10"
                : "border-slate-200 card-surface hover:border-violet-300"
            }`}
          >
            {pkg.badge && (
              <div className="mb-4 flex items-center justify-between">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wide ${
                    pkg.is_popular
                      ? "bg-[#5E24E4] text-white"
                      : "bg-violet-50 text-violet-700 border border-violet-200"
                  }`}
                >
                  {pkg.is_popular && <Sparkles className="h-3 w-3" />}
                  {pkg.badge}
                </span>
              </div>
            )}

            <h3 className="font-display text-xl font-bold text-slate-900">
              {pkg.name}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500 min-h-[36px]">
              {pkg.tagline}
            </p>

            <div className="mt-5 flex items-baseline gap-1.5 border-b border-slate-100 pb-5">
              <span className="font-display text-3xl font-extrabold tracking-tight text-slate-900">
                {formatInr(pkg.price_inr)}
              </span>
              <span className="text-xs font-medium text-slate-500">
                / complete project
              </span>
            </div>

            <div className="mt-4 flex items-center gap-4 text-xs font-medium text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-violet-600" />
                ~{pkg.duration_days} days
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-violet-600" />
                Up to {pkg.max_team_size} members
              </span>
            </div>

            <ul className="mt-5 flex-1 space-y-2.5">
              {features.map((feat, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700"
                >
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>

            {deliverables.length > 0 && (
              <div className="mt-5 border-t border-slate-100 pt-4">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Deliverables
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {deliverables.map((del, idx) => (
                    <span
                      key={idx}
                      className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                    >
                      {del}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <Link
              href={`/submit-project?package=${pkg.id}`}
              className={`mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-all ${
                pkg.is_popular
                  ? "bg-[#5E24E4] text-white shadow-md shadow-violet-900/20 hover:bg-[#6E35F3]"
                  : "bg-slate-900 text-white hover:bg-[#5E24E4]"
              }`}
            >
              Select Package
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        );
      })}
    </div>
  );
}

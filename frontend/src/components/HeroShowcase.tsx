"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  GitBranch,
  Globe,
  Cpu,
  Shield,
  CheckCircle2,
} from "lucide-react";

interface HeroShowcaseProps {
  heroTitle: string;
  heroSubtitle: string;
  heroCtaLabel: string;
  statsProjectsDelivered: string;
  statsOnTimeRate: string;
}

export function HeroShowcase({
  heroTitle,
  heroSubtitle,
  heroCtaLabel,
  statsProjectsDelivered,
  statsOnTimeRate,
}: HeroShowcaseProps) {
  const [idea, setIdea] = useState("");
  const router = useRouter();

  const handleQuickStart = (e: React.FormEvent) => {
    e.preventDefault();
    const q = idea.trim();
    router.push(q ? `/submit-project?idea=${encodeURIComponent(q)}` : "/submit-project");
  };

  // Segmented semicircular gauge ticks matching the reference card aesthetic
  const totalTicks = 36;
  const activeTicks = 27; // ~75% arc fill representing 98.4% velocity/readiness

  return (
    <section className="hero-gradient relative overflow-hidden pt-12 pb-20 sm:pt-16 sm:pb-24 lg:pt-20 lg:pb-28">
      {/* Subtle luminous background glow accents */}
      <div
        className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-violet-500/20 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute right-0 bottom-0 h-80 w-80 rounded-full bg-indigo-500/15 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Left Hero Copy + Input Bar (Reference Inspired) */}
          <div className="lg:col-span-6 animate-fade-up">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-medium text-violet-200 backdrop-blur-sm">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Diploma &amp; Degree Academic Engineering Studio
            </div>

            <h1 className="font-display text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-[54px] lg:leading-[1.1]">
              {heroTitle}
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-200/85 sm:text-lg">
              {heroSubtitle}
            </p>

            {/* Reference-inspired crisp white input + royal purple button */}
            <form
              onSubmit={handleQuickStart}
              className="mt-8 flex max-w-xl flex-col gap-3 sm:flex-row sm:items-center"
            >
              <input
                type="text"
                value={idea}
                onChange={(e) => setIdea(e.target.value)}
                placeholder="Enter your project idea or tech stack..."
                className="h-12 flex-1 rounded-md border border-white/20 bg-white px-4 text-sm text-slate-900 placeholder:text-slate-400 shadow-lg focus:outline-none focus:ring-2 focus:ring-violet-400"
              />
              <button
                type="submit"
                className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-md bg-[#5E24E4] px-6 text-sm font-semibold text-white shadow-lg shadow-violet-950/50 transition-all hover:bg-[#6E35F3] cursor-pointer"
              >
                {heroCtaLabel}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-300/90">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Instant Unique Student ID &amp; Login Setup
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                GitHub Repo &amp; Live Domain Included
              </span>
            </div>
          </div>

          {/* Right Column: Reference-Inspired Two Stacked White Elevated Dashboard Cards */}
          <div className="lg:col-span-6 lg:pl-4">
            <div className="mx-auto max-w-lg space-y-4">
              {/* Top Floating White Metric & Gauge Card */}
              <div className="card-elevated animate-float-slow rounded-xl bg-white p-5 sm:p-6 text-slate-900">
                <div className="grid grid-cols-1 items-center gap-6 sm:grid-cols-12">
                  {/* Semicircular Segmented Gauge */}
                  <div className="flex flex-col items-center justify-center sm:col-span-5">
                    <div className="relative h-32 w-44">
                      <svg
                        viewBox="0 0 200 125"
                        className="h-full w-full overflow-visible"
                        aria-label="Delivery Velocity Gauge"
                      >
                        {Array.from({ length: totalTicks }).map((_, idx) => {
                          const angleDeg = -195 + (idx / (totalTicks - 1)) * 210;
                          const rad = (angleDeg * Math.PI) / 180;
                          const cx = 100;
                          const cy = 96;
                          const rInner = 64;
                          const rOuter = 78;
                          const x1 = cx + rInner * Math.cos(rad);
                          const y1 = cy + rInner * Math.sin(rad);
                          const x2 = cx + rOuter * Math.cos(rad);
                          const y2 = cy + rOuter * Math.sin(rad);

                          let stroke = "#E2E8F0";
                          if (idx < activeTicks) {
                            if (idx < 10) stroke = "#22C55E";
                            else if (idx < 20) stroke = "#EAB308";
                            else stroke = "#6366F1";
                          }
                          return (
                            <line
                              key={idx}
                              x1={x1}
                              y1={y1}
                              x2={x2}
                              y2={y2}
                              stroke={stroke}
                              strokeWidth="3.2"
                              strokeLinecap="round"
                            />
                          );
                        })}
                        <text
                          x="100"
                          y="84"
                          textAnchor="middle"
                          className="fill-slate-900 font-display text-[28px] font-bold"
                        >
                          {statsOnTimeRate}
                        </text>
                        <text
                          x="100"
                          y="104"
                          textAnchor="middle"
                          className="fill-emerald-600 text-[11px] font-semibold"
                        >
                          On-Time Delivery
                        </text>
                      </svg>
                    </div>
                  </div>

                  {/* 4 Key Metrics with Circular Pastel Number Badges */}
                  <div className="space-y-3 sm:col-span-7">
                    <div className="flex items-center gap-3 text-sm">
                      <span className="inline-flex h-6 w-11 items-center justify-center rounded-full bg-violet-100 text-xs font-bold text-violet-700">
                        {statsProjectsDelivered}
                      </span>
                      <span className="font-medium text-slate-700">
                        Projects Delivered
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      <span className="inline-flex h-6 w-11 items-center justify-center rounded-full bg-amber-100 text-xs font-bold text-amber-700">
                        5
                      </span>
                      <span className="font-medium text-slate-700">
                        Live Milestone Stages
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      <span className="inline-flex h-6 w-11 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700">
                        100%
                      </span>
                      <span className="font-medium text-slate-700">
                        GitHub Repo Ownership
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      <span className="inline-flex h-6 w-11 items-center justify-center rounded-full bg-sky-100 text-xs font-bold text-sky-700">
                        24/7
                      </span>
                      <span className="font-medium text-slate-700">
                        Team &amp; Mentor Portal
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Floating White Build Pipeline Table Card */}
              <div className="card-elevated rounded-xl bg-white p-5 text-slate-900">
                <div className="grid grid-cols-12 border-b border-slate-100 pb-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <div className="col-span-5">Active Student Build</div>
                  <div className="col-span-4">Engineering Stack</div>
                  <div className="col-span-3 text-right">Stage</div>
                </div>

                <div className="divide-y divide-slate-100">
                  <div className="grid grid-cols-12 items-center py-3 text-xs sm:text-sm">
                    <div className="col-span-5 flex items-center gap-2.5 font-semibold text-slate-800">
                      <span className="flex h-7 w-7 items-center justify-center rounded-md bg-violet-100 text-violet-600">
                        <Cpu className="h-4 w-4" />
                      </span>
                      <span className="truncate">AI / ML Track</span>
                    </div>
                    <div className="col-span-4 truncate text-xs text-slate-500">
                      Next.js + FastAPI
                    </div>
                    <div className="col-span-3 text-right font-semibold text-emerald-600 text-xs">
                      Deployed
                    </div>
                  </div>

                  <div className="grid grid-cols-12 items-center py-3 text-xs sm:text-sm">
                    <div className="col-span-5 flex items-center gap-2.5 font-semibold text-slate-800">
                      <span className="flex h-7 w-7 items-center justify-center rounded-md bg-sky-100 text-sky-600">
                        <Globe className="h-4 w-4" />
                      </span>
                      <span className="truncate">Web Capstone</span>
                    </div>
                    <div className="col-span-4 truncate text-xs text-slate-500">
                      Diploma Full-Stack
                    </div>
                    <div className="col-span-3 text-right font-semibold text-amber-600 text-xs">
                      Viva Prep
                    </div>
                  </div>

                  <div className="grid grid-cols-12 items-center py-3 text-xs sm:text-sm">
                    <div className="col-span-5 flex items-center gap-2.5 font-semibold text-slate-800">
                      <span className="flex h-7 w-7 items-center justify-center rounded-md bg-indigo-100 text-indigo-600">
                        <GitBranch className="h-4 w-4" />
                      </span>
                      <span className="truncate">Cloud SaaS</span>
                    </div>
                    <div className="col-span-4 truncate text-xs text-slate-500">
                      FastAPI + PostgreSQL
                    </div>
                    <div className="col-span-3 text-right font-semibold text-violet-600 text-xs">
                      Sprint 3
                    </div>
                  </div>

                  <div className="grid grid-cols-12 items-center pt-3 text-xs sm:text-sm">
                    <div className="col-span-5 flex items-center gap-2.5 font-semibold text-slate-800">
                      <span className="flex h-7 w-7 items-center justify-center rounded-md bg-rose-100 text-rose-600">
                        <Shield className="h-4 w-4" />
                      </span>
                      <span className="truncate">IoT &amp; Cyber</span>
                    </div>
                    <div className="col-span-4 truncate text-xs text-slate-500">
                      Python + Embedded
                    </div>
                    <div className="col-span-3 text-right font-semibold text-rose-600 text-xs">
                      QA Audit
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

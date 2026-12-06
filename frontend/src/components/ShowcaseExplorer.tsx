"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { ShowcaseCard } from "./ShowcaseCard";
import { ShowcaseProjectDTO } from "@/lib/api";

export function ShowcaseExplorer({
  projects,
}: {
  projects: ShowcaseProjectDTO[];
}) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [level, setLevel] = useState("ALL");

  const categories = useMemo(() => {
    const set = new Set(projects.map((p) => p.category));
    return ["ALL", ...Array.from(set)];
  }, [projects]);

  const levels = useMemo(() => {
    const set = new Set(projects.map((p) => p.academic_level));
    return ["ALL", ...Array.from(set)];
  }, [projects]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (category !== "ALL" && p.category !== category) return false;
      if (level !== "ALL" && p.academic_level !== level) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.short_summary.toLowerCase().includes(q) ||
        p.client_college.toLowerCase().includes(q) ||
        (p.tech_stack || []).join(" ").toLowerCase().includes(q)
      );
    });
  }, [projects, search, category, level]);

  return (
    <div>
      <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 card-surface">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by project name, college, or tech stack..."
              className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#5E24E4] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="md:col-span-4">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-800 focus:border-[#5E24E4] focus:bg-white focus:outline-none"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === "ALL" ? "All Technology Domains" : cat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-800 focus:border-[#5E24E4] focus:bg-white focus:outline-none"
            >
              {levels.map((lv) => (
                <option key={lv} value={lv}>
                  {lv === "ALL" ? "All Degree / Diploma Levels" : lv}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-semibold text-slate-800">
            No matching completed projects found
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Try clearing your filters or submit a custom project request for your exact requirement.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((project) => (
            <ShowcaseCard key={project.id} project={project} />
          ))}
        </div>
      )}
    </div>
  );
}

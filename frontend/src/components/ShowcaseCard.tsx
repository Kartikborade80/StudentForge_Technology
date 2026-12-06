import Link from "next/link";
import { ArrowUpRight, CheckCircle2, GraduationCap, Calendar } from "lucide-react";
import { ShowcaseProjectDTO } from "@/lib/api";

const themeGradients: Record<string, string> = {
  violet: "from-[#211157] via-[#3A1E8C] to-[#5E24E4]",
  indigo: "from-[#0F172A] via-[#1E293B] to-[#3B3098]",
  emerald: "from-[#0C1D24] via-[#113A3A] to-[#0E7490]",
  sky: "from-[#12163A] via-[#1E3A8A] to-[#4338CA]",
};

export function ShowcaseCard({ project }: { project: ShowcaseProjectDTO }) {
  const stack = project.tech_stack || [];
  const features = project.features || [];
  const grad = themeGradients[project.cover_theme] || themeGradients.violet;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white card-surface transition-all duration-200 hover:-translate-y-1 hover:border-violet-300">
      <div className={`relative bg-gradient-to-br ${grad} p-5 text-white`}>
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm">
            {project.category}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-black/25 px-2.5 py-0.5 text-[11px] font-medium text-violet-100">
            <GraduationCap className="h-3 w-3" />
            {project.academic_level}
          </span>
        </div>

        <h3 className="mt-4 font-display text-lg font-bold leading-snug text-white group-hover:text-violet-100 transition-colors">
          {project.title}
        </h3>

        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-200/80">
          <span>{project.client_college}</span>
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3 w-3" />
            Batch {project.batch_year}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-3 inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 border border-emerald-200/70 w-fit">
          <CheckCircle2 className="h-3.5 w-3.5" />
          {project.metrics_highlight}
        </div>

        <p className="text-sm leading-relaxed text-slate-600 line-clamp-3">
          {project.short_summary}
        </p>

        {features.length > 0 && (
          <ul className="mt-4 space-y-1.5 border-t border-slate-100 pt-3">
            {features.slice(0, 2).map((feat, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2 text-xs text-slate-600"
              >
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-500" />
                <span className="line-clamp-1">{feat}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-4 flex flex-wrap gap-1.5 pt-1">
          {stack.slice(0, 4).map((tech, idx) => (
            <span
              key={idx}
              className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
            >
              {tech}
            </span>
          ))}
          {stack.length > 4 && (
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
              +{stack.length - 4}
            </span>
          )}
        </div>

        <div className="mt-auto pt-5">
          <Link
            href={`/projects/${project.slug}`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5E24E4] transition-colors hover:text-[#4215B5]"
          >
            View Project Details
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}

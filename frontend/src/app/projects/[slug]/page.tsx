import Link from "next/link";
import { notFound } from "next/navigation";
import { fetchPublicSite, fetchShowcaseProject } from "@/lib/api";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  GitBranch,
  GraduationCap,
  Layers,
  Building2,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const [{ settings }, project] = await Promise.all([
    fetchPublicSite(),
    fetchShowcaseProject(slug),
  ]);

  if (!project || !project.is_published) {
    notFound();
  }

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar companyName={settings?.company_name} />

      <section className="hero-gradient py-16 text-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <Link
            href="/projects"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-violet-200 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Completed Projects
          </Link>

          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <span className="rounded-full bg-[#5E24E4] px-3 py-1 text-xs font-semibold text-white">
              {project.category}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-slate-100">
              <GraduationCap className="h-3.5 w-3.5" />
              {project.academic_level}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-200">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {project.metrics_highlight}
            </span>
          </div>

          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-5xl">
            {project.title}
          </h1>

          <p className="mt-4 max-w-3xl text-base leading-relaxed text-slate-200/85 sm:text-lg">
            {project.short_summary}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-6 text-xs sm:text-sm text-slate-300">
            <span className="inline-flex items-center gap-2">
              <Building2 className="h-4 w-4 text-violet-300" />
              {project.client_college}
            </span>
            <span className="inline-flex items-center gap-2">
              <Calendar className="h-4 w-4 text-violet-300" />
              Batch {project.batch_year}
            </span>
            <span className="inline-flex items-center gap-2">
              <Clock className="h-4 w-4 text-violet-300" />
              Delivered in {project.completion_days} days
            </span>
          </div>
        </div>
      </section>

      <section className="flex-1 bg-[#F8F9FC] py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-8 lg:col-span-8">
              <div className="rounded-2xl border border-slate-200 bg-white p-7 card-surface">
                <h2 className="font-display text-xl font-bold text-slate-900">
                  Architecture &amp; Project Overview
                </h2>
                <p className="mt-3 whitespace-pre-line text-sm sm:text-base leading-relaxed text-slate-600">
                  {project.full_description}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-7 card-surface">
                <h2 className="font-display text-xl font-bold text-slate-900">
                  Engineered Features &amp; Capabilities
                </h2>
                <ul className="mt-4 space-y-3">
                  {project.features.map((feat, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-3 rounded-xl bg-slate-50 p-3.5 text-sm text-slate-700"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="space-y-6 lg:col-span-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 card-surface">
                <h3 className="font-display text-sm font-bold uppercase tracking-wider text-slate-900">
                  Technology Stack
                </h3>
                <div className="mt-4 flex flex-wrap gap-2">
                  {project.tech_stack.map((tech, idx) => (
                    <span
                      key={idx}
                      className="rounded-lg bg-violet-50 border border-violet-200/80 px-3 py-1 text-xs font-semibold text-violet-800"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 card-surface">
                <h3 className="font-display text-sm font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
                  <Layers className="h-4 w-4 text-[#5E24E4]" />
                  Deliverables Included
                </h3>
                <ul className="mt-4 space-y-2.5 text-sm text-slate-700">
                  {project.deliverables.map((del, idx) => (
                    <li key={idx} className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#5E24E4]" />
                      {del}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 card-surface space-y-3">
                <h3 className="font-display text-sm font-bold uppercase tracking-wider text-slate-900">
                  Deployment &amp; Repo Reference
                </h3>
                {project.repo_preview_note && (
                  <div className="flex items-center gap-2 rounded-lg bg-slate-50 p-3 font-mono text-xs text-slate-700 border border-slate-200">
                    <GitBranch className="h-4 w-4 text-violet-600 shrink-0" />
                    <span className="truncate">{project.repo_preview_note}</span>
                  </div>
                )}
                {project.live_preview_url && (
                  <div className="flex items-center justify-between rounded-lg bg-slate-50 p-3 text-xs text-slate-700 border border-slate-200">
                    <span className="truncate font-mono">
                      {project.live_preview_url}
                    </span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  </div>
                )}

                <Link
                  href={`/submit-project?idea=${encodeURIComponent(project.title)}`}
                  className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#5E24E4] px-4 py-3 text-sm font-semibold text-white hover:bg-[#6E35F3]"
                >
                  Build a Similar Project
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer settings={settings} />
    </div>
  );
}

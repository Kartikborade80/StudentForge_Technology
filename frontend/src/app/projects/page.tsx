import Link from "next/link";
import { fetchPublicSite } from "@/lib/api";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ShowcaseExplorer } from "@/components/ShowcaseExplorer";
import { ArrowRight } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ProjectsPortfolioPage() {
  const { settings, showcase_projects } = await fetchPublicSite();

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar companyName={settings?.company_name} />

      <section className="hero-gradient py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-3xl">
            <span className="inline-flex items-center rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-violet-200">
              Completed Academic Portfolio
            </span>
            <h1 className="mt-4 font-display text-4xl font-bold tracking-tight sm:text-5xl">
              Previously Completed Projects
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-200/85 sm:text-lg">
              Browse verified diploma and degree capstones built by StudentForge Technology—complete with architectures, deliverables, and live deployment metrics.
            </p>
          </div>
          <Link
            href="/submit-project"
            className="inline-flex shrink-0 items-center gap-2 rounded-md bg-[#5E24E4] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-950/40 hover:bg-[#6E35F3]"
          >
            Build Your Custom Project
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <section className="flex-1 bg-[#F8F9FC] py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <ShowcaseExplorer projects={showcase_projects} />
        </div>
      </section>

      <Footer settings={settings} />
    </div>
  );
}

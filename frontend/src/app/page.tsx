import Image from "next/image";
import Link from "next/link";
import { fetchPublicSite } from "@/lib/api";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { HeroShowcase } from "@/components/HeroShowcase";
import { PackageCards } from "@/components/PackageCards";
import { ShowcaseCard } from "@/components/ShowcaseCard";
import {
  ArrowRight,
  GitBranch,
  KeyRound,
  Layers,
  Users,
  ShieldCheck,
  Code2,
  Cpu,
  GraduationCap,
  Award,
  Linkedin,
  Github,
  Globe,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { settings, packages, showcase_projects } = await fetchPublicSite();
  const companyName = settings?.company_name || "StudentForge Technology";
  const featuredProjects = showcase_projects.slice(0, 6);

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar companyName={companyName} />

      <main className="flex-1">
        <HeroShowcase
          heroTitle={
            settings?.hero_title ||
            "Full-stack engineering for academic projects"
          }
          heroSubtitle={
            settings?.hero_subtitle ||
            "StudentForge Technology partners with diploma and degree students across technology fields to deliver real software, AI, and IoT projects."
          }
          heroCtaLabel={settings?.hero_cta_label || "Start Your Project"}
          statsProjectsDelivered={settings?.stats_projects_delivered || "480+"}
          statsOnTimeRate={settings?.stats_on_time_rate || "98.4%"}
        />

        <section className="border-b border-slate-100 bg-white py-7">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-4 text-slate-400">
              {[
                "Diploma & Polytechnic",
                "B.E. / B.Tech Engineering",
                "BCA & MCA Capstones",
                "IEEE-Aligned Docs",
                "Python FastAPI & Next.js",
                "Supabase PostgreSQL",
                "AI/ML & IoT Telemetry",
              ].map((label) => (
                <span
                  key={label}
                  className="font-display text-sm font-semibold tracking-tight text-slate-400/90 transition-colors hover:text-slate-600"
                >
                  {label}
                </span>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-[#F8F9FC] py-14 border-b border-slate-100">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-200/80 bg-white p-6 card-surface">
                <div className="text-xs font-semibold uppercase tracking-wider text-violet-600">
                  Delivered Systems
                </div>
                <div className="mt-2 font-display text-3xl font-extrabold text-slate-900">
                  {settings?.stats_projects_delivered || "480+"}
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Custom web, AI, mobile &amp; IoT student builds
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-white p-6 card-surface">
                <div className="text-xs font-semibold uppercase tracking-wider text-violet-600">
                  Academic Reach
                </div>
                <div className="mt-2 font-display text-3xl font-extrabold text-slate-900">
                  {settings?.stats_institutions_served || "65+"}
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Polytechnic &amp; degree institutions served
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-white p-6 card-surface">
                <div className="text-xs font-semibold uppercase tracking-wider text-violet-600">
                  On-Time Delivery
                </div>
                <div className="mt-2 font-display text-3xl font-extrabold text-slate-900">
                  {settings?.stats_on_time_rate || "98.4%"}
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Delivered ahead of internal &amp; university vivas
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-white p-6 card-surface">
                <div className="text-xs font-semibold uppercase tracking-wider text-violet-600">
                  Senior Mentors
                </div>
                <div className="mt-2 font-display text-3xl font-extrabold text-slate-900">
                  {settings?.stats_mentor_count || "18+"}
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Dedicated full-stack, AI &amp; embedded engineers
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-white py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <span className="text-xs font-bold uppercase tracking-widest text-[#5E24E4]">
                Transparent Engineering Process
              </span>
              <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                From Package Selection to Live Viva Handover
              </h2>
              <p className="mt-4 text-base text-slate-600">
                Every student team receives automated Gmail credential delivery, PDF invoicing, document vaulting, and a live milestone tracking dashboard.
              </p>
            </div>

            <div className="mt-14 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  step: "01",
                  icon: Layers,
                  title: "Select Package & Submit Scope",
                  desc: "Choose a tier aligned with your diploma or degree requirements, enter project details, and add your team members.",
                },
                {
                  step: "02",
                  icon: KeyRound,
                  title: "Receive Unique ID & Setup Email",
                  desc: "Get your Unique Student ID (e.g. SFT-2026-XXXX), invoice reference, and password setup link via Gmail.",
                },
                {
                  step: "03",
                  icon: GitBranch,
                  title: "Track Milestones & Resources",
                  desc: "Access GitHub repo links, live staging domains, uploaded documentation, and assigned developer contacts.",
                },
                {
                  step: "04",
                  icon: Users,
                  title: "Team Sync & Viva Readiness",
                  desc: "All team members see shared updates and announcements in their login dashboards alongside code walkthroughs.",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="relative rounded-2xl border border-slate-200 bg-white p-6 card-surface transition-all hover:border-violet-300"
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-[#5E24E4]">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="font-mono text-xs font-bold text-slate-300">
                        STEP {item.step}
                      </span>
                    </div>
                    <h3 className="mt-5 font-display text-lg font-bold text-slate-900">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {item.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section id="packages" className="bg-[#F8F9FC] py-20 border-y border-slate-100">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end mb-12">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-[#5E24E4]">
                  Transparent Academic Packages
                </span>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                  Built for Every Diploma &amp; Degree Milestone
                </h2>
                <p className="mt-3 max-w-2xl text-base text-slate-600">
                  Select the package tailored to your semester timeline, team size, and technical stack—with 100% source code ownership.
                </p>
              </div>
              <Link
                href="/packages"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5E24E4] hover:text-[#4215B5]"
              >
                Compare All Specifications
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <PackageCards packages={packages} />
          </div>
        </section>

        <section id="projects" className="bg-white py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end mb-12">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-[#5E24E4]">
                  Verified Engineering Portfolio
                </span>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                  Previously Completed Student Projects
                </h2>
                <p className="mt-3 max-w-2xl text-base text-slate-600">
                  Explore real academic software, AI pipelines, cloud SaaS, and IoT systems delivered by our engineers for student teams.
                </p>
              </div>
              <Link
                href="/projects"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:border-violet-300 hover:text-[#5E24E4]"
              >
                Browse Full Portfolio
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {featuredProjects.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center">
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Featured Portfolio Case Studies Coming Soon
                </h3>
                <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600">
                  Verified diploma and degree builds published via the StudentForge Admin CMS will appear here with full architecture breakdowns.
                </p>
                <Link
                  href="/submit-project"
                  className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#5E24E4] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#6E35F3]"
                >
                  Start Your Academic Project
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
                {featuredProjects.map((proj) => (
                  <ShowcaseCard key={proj.id} project={proj} />
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="bg-[#F8F9FC] py-20 border-t border-slate-100">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-7 space-y-5">
                <span className="text-xs font-bold uppercase tracking-widest text-[#5E24E4]">
                  Leadership &amp; Engineering Standards
                </span>
                <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                  {settings?.about_headline ||
                    "Bridging Academic Foundations with Real-World Software Engineering"}
                </h2>
                <p className="text-base leading-relaxed text-slate-600">
                  {settings?.about_story}
                </p>
                <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-3">
                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <Code2 className="h-5 w-5 text-[#5E24E4]" />
                    <div className="mt-2 font-display text-sm font-bold text-slate-900">
                      Clean Architecture
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Modular TypeScript &amp; Python codebases.
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <Cpu className="h-5 w-5 text-[#5E24E4]" />
                    <div className="mt-2 font-display text-sm font-bold text-slate-900">
                      Multi-Domain Labs
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Web, AI/ML, IoT, Mobile, Cloud &amp; Security.
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <GraduationCap className="h-5 w-5 text-[#5E24E4]" />
                    <div className="mt-2 font-display text-sm font-bold text-slate-900">
                      Viva Mentorship
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      1-on-1 code walkthroughs &amp; IEEE blackbook prep.
                    </p>
                  </div>
                </div>
                <div className="pt-2">
                  <Link
                    href="/about"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#5E24E4] hover:text-[#4215B5]"
                  >
                    Meet Our Founder &amp; Engineering Team
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="rounded-2xl border border-slate-200 bg-white p-7 card-surface">
                  <div className="flex items-center gap-4">
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-violet-200 shadow-lg shadow-violet-900/20">
                      <Image
                        src="/images/founder-kartik-borade.jpg"
                        alt="Kartik Borade — Founder, StudentForge Technology"
                        width={128}
                        height={128}
                        className="h-full w-full object-cover object-top"
                      />
                    </div>
                    <div>
                      <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#5E24E4]">
                        <Award className="h-3.5 w-3.5" />
                        Founder Spotlight
                      </div>
                      <h3 className="font-display text-xl font-bold text-slate-900">
                        {settings?.founder_name || "Kartik Borade"}
                      </h3>
                      <p className="text-xs font-medium text-slate-500">
                        {settings?.founder_title ||
                          "Founder, StudentForge Technology"}
                      </p>
                    </div>
                  </div>
                  <blockquote className="mt-5 rounded-xl bg-slate-50 p-4 text-sm italic leading-relaxed text-slate-700 border-l-4 border-[#5E24E4]">
                    &ldquo;
                    {settings?.founder_quote ||
                      "Your academic project should not end at the viva table—it should be the strongest engineering system on your resume."}
                    &rdquo;
                  </blockquote>
                  <p className="mt-4 text-xs leading-relaxed text-slate-600 line-clamp-3">
                    {settings?.founder_bio}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-2 pt-2">
                    <a
                      href={settings?.founder_linkedin || "https://www.linkedin.com/in/kartikborade/"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-violet-300 hover:text-[#5E24E4]"
                    >
                      <Linkedin className="h-3.5 w-3.5" />
                      LinkedIn
                    </a>
                    <a
                      href={settings?.founder_github || "https://github.com/Kartikborade80"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-violet-300 hover:text-[#5E24E4]"
                    >
                      <Github className="h-3.5 w-3.5" />
                      GitHub
                    </a>
                    <a
                      href={settings?.founder_portfolio || "https://kartik-borade-portfolio.vercel.app/"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-violet-200 bg-violet-50 px-2.5 py-1 text-[11px] font-semibold text-[#5E24E4] hover:bg-violet-100"
                    >
                      <Globe className="h-3.5 w-3.5" />
                      Portfolio
                    </a>
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-xs">
                    <span className="font-medium text-slate-500">
                      {settings?.founder_education}
                    </span>
                    <Link
                      href="/about"
                      className="font-semibold text-[#5E24E4] hover:underline shrink-0 ml-2"
                    >
                      Full Profile →
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="hero-gradient py-16 text-white">
          <div className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
            <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Ready to launch your academic or technical project?
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-base text-slate-200/85">
              Select a package, submit your project vision, and receive your unique StudentForge ID and live tracking dashboard immediately.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <Link
                href="/submit-project"
                className="inline-flex items-center gap-2 rounded-md bg-[#5E24E4] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-950/50 transition-all hover:bg-[#6E35F3]"
              >
                Select Package &amp; Start
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-md border border-white/25 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm transition-all hover:bg-white/20"
              >
                <ShieldCheck className="h-4 w-4 text-violet-300" />
                Access Student Dashboard
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer settings={settings} />
    </div>
  );
}

import Image from "next/image";
import Link from "next/link";
import { fetchPublicSite } from "@/lib/api";
import { DEFAULT_SUPPORT_PHONE, toTelHref, toWhatsAppHref } from "@/lib/utils";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import {
  Award,
  Briefcase,
  Code2,
  Compass,
  ExternalLink,
  Github,
  Globe,
  GraduationCap,
  Linkedin,
  Mail,
  MessageCircle,
  Phone,
  Target,
  ArrowRight,
  Users,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AboutPage() {
  const { settings, developers } = await fetchPublicSite();
  const founderPhone = settings?.founder_phone || DEFAULT_SUPPORT_PHONE;
  const linkedinUrl =
    settings?.founder_linkedin || "https://www.linkedin.com/in/kartikborade/";
  const githubUrl = settings?.founder_github || "https://github.com/Kartikborade80";
  const portfolioUrl =
    settings?.founder_portfolio || "https://kartik-borade-portfolio.vercel.app/";

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar companyName={settings?.company_name} />

      <section className="hero-gradient py-16 text-white sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <span className="inline-flex items-center rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-violet-200">
              About {settings?.company_name || "StudentForge Technology"}
            </span>
            <h1 className="mt-4 font-display text-4xl font-bold tracking-tight sm:text-5xl">
              {settings?.about_headline ||
                "Bridging Academic Foundations with Real-World Software Engineering"}
            </h1>
            <p className="mt-5 text-base leading-relaxed text-slate-200/85 sm:text-lg">
              {settings?.about_story}
            </p>
          </div>
        </div>
      </section>

      <section className="border-b border-slate-100 bg-white py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-6 lg:grid-cols-4 text-center">
            <div>
              <div className="font-display text-3xl font-extrabold text-[#5E24E4]">
                {settings?.stats_projects_delivered || "480+"}
              </div>
              <div className="mt-1 text-xs font-medium uppercase tracking-wider text-slate-500">
                Projects Delivered
              </div>
            </div>
            <div>
              <div className="font-display text-3xl font-extrabold text-slate-900">
                {settings?.stats_institutions_served || "65+"}
              </div>
              <div className="mt-1 text-xs font-medium uppercase tracking-wider text-slate-500">
                Institutions Served
              </div>
            </div>
            <div>
              <div className="font-display text-3xl font-extrabold text-emerald-600">
                {settings?.stats_on_time_rate || "98.4%"}
              </div>
              <div className="mt-1 text-xs font-medium uppercase tracking-wider text-slate-500">
                On-Time Completion
              </div>
            </div>
            <div>
              <div className="font-display text-3xl font-extrabold text-slate-900">
                {settings?.stats_mentor_count || "18+"}
              </div>
              <div className="mt-1 text-xs font-medium uppercase tracking-wider text-slate-500">
                Engineering Mentors
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#F8F9FC] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-8 card-surface">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-50 text-[#5E24E4]">
                <Target className="h-6 w-6" />
              </div>
              <h2 className="mt-5 font-display text-2xl font-bold text-slate-900">
                Our Mission
              </h2>
              <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-600">
                {settings?.about_mission}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-8 card-surface">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
                <Compass className="h-6 w-6" />
              </div>
              <h2 className="mt-5 font-display text-2xl font-bold text-slate-900">
                Our Vision
              </h2>
              <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-600">
                {settings?.about_vision}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="founder" className="bg-white py-20 border-t border-slate-100">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10">
            <span className="text-xs font-bold uppercase tracking-widest text-[#5E24E4]">
              Company Leadership
            </span>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Meet Our Founder
            </h2>
          </div>

          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white card-elevated">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="hero-gradient flex flex-col justify-between p-8 text-white lg:col-span-5 sm:p-10">
                <div>
                  <div className="relative h-32 w-32 overflow-hidden rounded-2xl border-2 border-violet-300/40 bg-white/10 shadow-xl shadow-violet-950/50">
                    <Image
                      src="/images/founder-kartik-borade.jpg"
                      alt="Kartik Borade — Founder, StudentForge Technology"
                      width={256}
                      height={256}
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <div className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-violet-200">
                    <Award className="h-3.5 w-3.5" />
                    Founder &amp; Leadership
                  </div>
                  <h3 className="mt-3 font-display text-3xl font-bold text-white">
                    {settings?.founder_name || "Kartik Borade"}
                  </h3>
                  <p className="mt-1 text-sm font-medium text-violet-200">
                    {settings?.founder_title || "Founder, StudentForge Technology"}
                  </p>
                </div>

                <div className="mt-8 space-y-3 border-t border-white/15 pt-6 text-sm text-slate-200">
                  <div className="flex items-center gap-2.5">
                    <Mail className="h-4 w-4 text-violet-300 shrink-0" />
                    <a
                      href={`mailto:${settings?.founder_email || "kartikborade2006@gmail.com"}`}
                      className="truncate hover:text-white"
                    >
                      {settings?.founder_email || "kartikborade2006@gmail.com"}
                    </a>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <a
                      href={toTelHref(founderPhone)}
                      className="inline-flex items-center gap-2 hover:text-white"
                    >
                      <Phone className="h-4 w-4 text-violet-300 shrink-0" />
                      <span>{founderPhone}</span>
                    </a>
                    <a
                      href={toWhatsAppHref(founderPhone)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md bg-emerald-500/20 border border-emerald-400/30 px-2 py-0.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/30"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp
                    </a>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 pt-2">
                    <a
                      href={linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/20"
                    >
                      <Linkedin className="h-3.5 w-3.5" />
                      LinkedIn
                      <ExternalLink className="h-3 w-3 opacity-75" />
                    </a>
                    <a
                      href={githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/20"
                    >
                      <Github className="h-3.5 w-3.5" />
                      GitHub
                      <ExternalLink className="h-3 w-3 opacity-75" />
                    </a>
                    <a
                      href={portfolioUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-violet-300/35 bg-[#5E24E4]/60 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#5E24E4]"
                    >
                      <Globe className="h-3.5 w-3.5" />
                      Portfolio
                      <ExternalLink className="h-3 w-3 opacity-75" />
                    </a>
                  </div>
                </div>
              </div>

              <div className="p-8 lg:col-span-7 sm:p-10 flex flex-col justify-between">
                <div className="space-y-6">
                  <blockquote className="rounded-2xl bg-[#F8F9FC] p-5 text-base font-medium italic leading-relaxed text-slate-800 border-l-4 border-[#5E24E4]">
                    &ldquo;
                    {settings?.founder_quote ||
                      "Your academic project should be the strongest engineering system on your resume."}
                    &rdquo;
                  </blockquote>

                  <div>
                    <h4 className="font-display text-sm font-bold uppercase tracking-wider text-slate-400">
                      Background &amp; Engineering Philosophy
                    </h4>
                    <p className="mt-2.5 text-sm sm:text-base leading-relaxed text-slate-600 whitespace-pre-line">
                      {settings?.founder_bio}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-2">
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#5E24E4]">
                        <GraduationCap className="h-4 w-4" />
                        Education &amp; Credentials
                      </div>
                      <p className="mt-2 text-sm font-medium text-slate-800">
                        {settings?.founder_education}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#5E24E4]">
                        <Briefcase className="h-4 w-4" />
                        Experience &amp; Mentorship
                      </div>
                      <p className="mt-2 text-sm font-medium text-slate-800">
                        {settings?.founder_experience}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-6">
                  <span className="text-xs text-slate-500">
                    Want direct guidance on selecting your academic topic?
                  </span>
                  <Link
                    href="/contact"
                    className="inline-flex items-center gap-2 rounded-md bg-[#5E24E4] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#6E35F3]"
                  >
                    Connect With Us
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {developers.length > 0 && (
        <section className="bg-[#F8F9FC] py-16 border-t border-slate-100">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#5E24E4]">
                  <Users className="h-3.5 w-3.5" />
                  Core Engineering Mentors
                </span>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900">
                  Developers Assigned to Your Build
                </h2>
              </div>
              <Link
                href="/submit-project"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5E24E4] hover:underline"
              >
                Start a Project With Our Team →
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {developers.map((dev) => (
                <div
                  key={dev.id}
                  className="rounded-2xl border border-slate-200 bg-white p-6 card-surface"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-100 font-display text-base font-bold text-[#5E24E4]">
                      {dev.name
                        .split(" ")
                        .map((n) => n[0])
                        .slice(0, 2)
                        .join("")}
                    </div>
                    <div>
                      <h3 className="font-display text-lg font-bold text-slate-900">
                        {dev.name}
                      </h3>
                      <p className="text-xs font-medium text-[#5E24E4]">
                        {dev.role}
                      </p>
                    </div>
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-slate-600">
                    {dev.bio}
                  </p>
                  <div className="mt-4 rounded-lg bg-slate-50 p-3 text-xs text-slate-700 border border-slate-100">
                    <div className="flex items-center gap-1.5 font-semibold text-slate-800 mb-1">
                      <Code2 className="h-3.5 w-3.5 text-[#5E24E4]" />
                      Core Stack ({dev.experience_years}+ yrs exp)
                    </div>
                    {dev.specialization}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <Footer settings={settings} />
    </div>
  );
}

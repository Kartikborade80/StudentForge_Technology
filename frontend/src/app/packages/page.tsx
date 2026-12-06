import Link from "next/link";
import { fetchPublicSite } from "@/lib/api";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { PackageCards } from "@/components/PackageCards";
import { CheckCircle2, ShieldCheck, ArrowRight, HelpCircle } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function PackagesPage() {
  const { settings, packages, faqs } = await fetchPublicSite();

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar companyName={settings?.company_name} />

      <section className="hero-gradient py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-violet-200">
              Engineering Tiers &amp; Pricing
            </span>
            <h1 className="mt-4 font-display text-4xl font-bold tracking-tight sm:text-5xl">
              Academic Project Packages Built for Real Evaluations
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-200/85 sm:text-lg">
              Every package includes a private student dashboard, unique team login IDs, GitHub source code ownership, PDF invoice, and milestone tracking.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-[#F8F9FC] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <PackageCards packages={packages} />
        </div>
      </section>

      <section className="bg-white py-16 border-t border-slate-100">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-7 card-surface">
              <div className="flex items-center gap-2.5 text-[#5E24E4] font-display text-lg font-bold">
                <ShieldCheck className="h-5 w-5" />
                Included Across Every Package
              </div>
              <ul className="mt-5 space-y-3 text-sm text-slate-700">
                {[
                  "Unique Student ID (SFT-2026-XXXX) & instant Gmail password setup link",
                  "Dedicated student dashboard tracking real-time milestone progress",
                  "Direct access to assigned developer email & contact phone",
                  "Team member dashboard invites for shared updates & announcements",
                  "Downloadable PDF invoice & secure document vault inside your dashboard",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-[#F8F9FC] p-7">
              <div className="flex items-center gap-2.5 text-slate-900 font-display text-lg font-bold">
                <HelpCircle className="h-5 w-5 text-[#5E24E4]" />
                Frequently Asked Questions
              </div>
              <div className="mt-5 space-y-4 text-sm">
                {(faqs.length > 0
                  ? faqs
                  : [
                      {
                        id: "1",
                        question: "Can I add college team members after submitting?",
                        answer:
                          "Yes! Add teammates during submission or anytime from your Student Dashboard. Each teammate receives their own Unique User ID and setup link.",
                      },
                    ]
                ).map((faq) => (
                  <div key={faq.id}>
                    <h4 className="font-semibold text-slate-900">
                      {faq.question}
                    </h4>
                    <p className="mt-1 text-slate-600">{faq.answer}</p>
                  </div>
                ))}
                <div className="pt-2">
                  <Link
                    href="/submit-project"
                    className="inline-flex items-center gap-2 rounded-md bg-[#5E24E4] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#6E35F3]"
                  >
                    Configure &amp; Submit Your Project
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer settings={settings} />
    </div>
  );
}

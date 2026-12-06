import Link from "next/link";
import { fetchPublicSite } from "@/lib/api";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ContactForm } from "@/components/ContactForm";
import { Mail, Phone, MapPin, Clock, ArrowRight, MessageCircle } from "lucide-react";
import { DEFAULT_SUPPORT_PHONE, toTelHref, toWhatsAppHref } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ContactPage() {
  const { settings } = await fetchPublicSite();

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar companyName={settings?.company_name} />

      <section className="hero-gradient py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="inline-flex items-center rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-violet-200">
              Corporate &amp; Academic Desk
            </span>
            <h1 className="mt-4 font-display text-4xl font-bold tracking-tight sm:text-5xl">
              Contact StudentForge Technology
            </h1>
            <p className="mt-4 text-base text-slate-200/85 sm:text-lg">
              Have questions about selecting a package, custom IEEE requirements, or team onboarding? Message our engineering desk directly.
            </p>
          </div>
        </div>
      </section>

      <section className="flex-1 bg-[#F8F9FC] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-7 card-surface space-y-5">
                <h2 className="font-display text-xl font-bold text-slate-900">
                  Direct Office &amp; Support Channels
                </h2>

                <div className="flex items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-[#5E24E4]">
                    <Mail className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Official Email
                    </div>
                    <a
                      href={`mailto:${settings?.company_email || "kartikborade2006@gmail.com"}`}
                      className="mt-0.5 inline-block text-sm font-semibold text-slate-900 hover:text-[#5E24E4]"
                    >
                      {settings?.company_email || "kartikborade2006@gmail.com"}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-[#5E24E4]">
                    <Phone className="h-5 w-5" />
                  </div>
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Phone / WhatsApp Mentorship
                    </div>
                    <div>
                      <a
                        href={toTelHref(settings?.company_phone)}
                        className="text-sm font-semibold text-slate-900 hover:text-[#5E24E4]"
                      >
                        {settings?.company_phone || DEFAULT_SUPPORT_PHONE}
                      </a>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-0.5">
                      <a
                        href={toTelHref(settings?.company_phone)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-violet-300 hover:text-[#5E24E4]"
                      >
                        <Phone className="h-3 w-3" />
                        Call Now
                      </a>
                      <a
                        href={toWhatsAppHref(settings?.company_phone)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <MessageCircle className="h-3 w-3" />
                        WhatsApp Chat
                      </a>
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-[#5E24E4]">
                    <MapPin className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Studio Location
                    </div>
                    <div className="mt-0.5 text-sm text-slate-700">
                      {settings?.company_address ||
                        "Innovation Hub, Tech Park Road, Pune"}
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-[#5E24E4]">
                    <Clock className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Consultation Hours
                    </div>
                    <div className="mt-0.5 text-sm text-slate-700">
                      Monday – Saturday • 10:00 AM to 8:00 PM IST
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-[#150E3A] p-7 text-white">
                <h3 className="font-display text-lg font-bold">
                  Ready to Purchase &amp; Submit Now?
                </h3>
                <p className="mt-2 text-sm text-slate-300">
                  Skip the wait—choose your package, submit project specifications, and receive your Unique Student ID immediately.
                </p>
                <Link
                  href="/submit-project"
                  className="mt-5 inline-flex items-center gap-2 rounded-md bg-[#5E24E4] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#6E35F3]"
                >
                  Open Project Submission Form
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-2xl border border-slate-200 bg-white p-7 sm:p-9 card-surface">
                <h2 className="font-display text-2xl font-bold text-slate-900 mb-1">
                  Send Us a Message
                </h2>
                <p className="text-sm text-slate-500 mb-6">
                  All inquiries are logged securely and dispatched via email to our engineering desk.
                </p>
                <ContactForm />
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer settings={settings} />
    </div>
  );
}

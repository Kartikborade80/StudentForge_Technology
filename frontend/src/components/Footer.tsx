import Link from "next/link";
import { BrandMark } from "./Navbar";
import { Mail, Phone, MapPin, ShieldCheck, ArrowUpRight } from "lucide-react";
import { SiteSettingDTO } from "@/lib/api";

interface FooterProps {
  settings?: SiteSettingDTO | null;
}

export function Footer({ settings }: FooterProps) {
  const companyName = settings?.company_name || "StudentForge Technology";
  const tagline =
    settings?.tagline ||
    "Precision Engineering for Academic & Technical Innovation";
  const email = settings?.company_email || "kartikborade2006@gmail.com";
  const phone = settings?.company_phone || "+91 98230 45120";
  const address =
    settings?.company_address ||
    "Innovation Hub, Tech Park Road, Pune, Maharashtra 411045";

  return (
    <footer className="bg-[#0C0922] text-slate-300 border-t border-white/10">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5 text-white">
              <BrandMark />
              <span className="font-display text-lg font-bold tracking-tight">
                {companyName}
              </span>
            </div>
            <p className="text-sm leading-relaxed text-slate-400">{tagline}</p>
            <div className="space-y-2 text-xs text-slate-400 pt-1">
              <div className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-violet-400 shrink-0" />
                <span>{email}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-violet-400 shrink-0" />
                <span>{phone}</span>
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="h-3.5 w-3.5 text-violet-400 shrink-0 mt-0.5" />
                <span>{address}</span>
              </div>
            </div>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold uppercase tracking-wider text-white mb-4">
              Company &amp; Portfolio
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/packages" className="hover:text-white transition-colors">
                  Project Packages
                </Link>
              </li>
              <li>
                <Link href="/projects" className="hover:text-white transition-colors">
                  Completed Projects
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-white transition-colors">
                  About Us &amp; Founder
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-white transition-colors">
                  Contact &amp; Consultation
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold uppercase tracking-wider text-white mb-4">
              Student &amp; Admin Portals
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link
                  href="/submit-project"
                  className="inline-flex items-center gap-1 text-violet-300 hover:text-white transition-colors"
                >
                  Submit Project Request
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-white transition-colors">
                  Student &amp; Team Login
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-white transition-colors">
                  Student Progress Dashboard
                </Link>
              </li>
              <li>
                <Link
                  href="/admin/login"
                  className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-violet-400" />
                  Company Admin Login
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold uppercase tracking-wider text-white mb-4">
              Supported Academic Tracks
            </h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li>• Diploma in Computer, IT &amp; E&amp;TC</li>
              <li>• B.E. / B.Tech CSE, IT, AI &amp; Data Science</li>
              <li>• BCA, MCA &amp; B.Sc./M.Sc. IT Capstones</li>
              <li>• IEEE Base-Paper &amp; Research Implementations</li>
              <li>• Python FastAPI, Next.js, AI/ML &amp; IoT</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-slate-500 sm:flex-row">
          <p>
            © {new Date().getFullYear()} {companyName}. All rights reserved.
          </p>
          <p>
            Powered by Python FastAPI &amp; Supabase PostgreSQL • Full GitHub Ownership
          </p>
        </div>
      </div>
    </footer>
  );
}

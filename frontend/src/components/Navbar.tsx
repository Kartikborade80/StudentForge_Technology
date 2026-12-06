"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X, ShieldCheck, ArrowRight, UserCheck } from "lucide-react";

interface NavbarProps {
  companyName?: string;
}

export function BrandMark() {
  return (
    <svg
      width="30"
      height="30"
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="9" fill="url(#sf_grad)" />
      <path
        d="M11 13.5L18 9.5L25 13.5V22.5L18 26.5L11 22.5V13.5Z"
        stroke="white"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M18 9.5V18M18 18L25 13.5M18 18L11 13.5"
        stroke="white"
        strokeOpacity="0.7"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="18" cy="18" r="2.2" fill="#FFFFFF" />
      <defs>
        <linearGradient
          id="sf_grad"
          x1="0"
          y1="0"
          x2="36"
          y2="36"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#7C3AED" />
          <stop offset="1" stopColor="#4318D1" />
        </linearGradient>
      </defs>
    </svg>
  );
}

const navLinks = [
  { href: "/packages", label: "Packages" },
  { href: "/projects", label: "Completed Projects" },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact" },
];

export function Navbar({ companyName = "StudentForge" }: NavbarProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const shortBrand = companyName.replace(/\s*Technology$/i, "") || "StudentForge";

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#110C2E]/90 backdrop-blur-md">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-10">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-white transition-opacity hover:opacity-90"
          >
            <BrandMark />
            <div className="flex items-baseline gap-1.5">
              <span className="font-display text-xl font-bold tracking-tight text-white">
                {shortBrand}
              </span>
              <span className="hidden rounded bg-violet-500/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-violet-200 sm:inline-block">
                Tech
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-7 md:flex">
            {navLinks.map((link) => {
              const active =
                pathname === link.href ||
                (link.href !== "/" && pathname.startsWith(link.href));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`text-sm font-medium transition-colors ${
                    active
                      ? "text-violet-300"
                      : "text-white/85 hover:text-white"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden items-center gap-5 md:flex">
          <Link
            href="/admin/login"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 transition-colors hover:text-white"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-violet-300" />
            Admin Portal
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-white/90 transition-colors hover:text-white"
          >
            <UserCheck className="h-4 w-4 text-violet-300" />
            Log In
          </Link>
          <Link
            href="/submit-project"
            className="inline-flex items-center gap-2 rounded-md bg-[#5E24E4] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-950/40 transition-all hover:bg-[#6E35F3]"
          >
            Start Project
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center justify-center rounded-md p-2 text-white/85 hover:bg-white/10 hover:text-white md:hidden"
          aria-label="Toggle Menu"
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-white/10 bg-[#120D33] px-4 py-5 md:hidden">
          <div className="flex flex-col space-y-3">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-md px-3 py-2 text-sm font-medium text-white/90 hover:bg-white/10"
              >
                {link.label}
              </Link>
            ))}
            <div className="my-2 border-t border-white/10 pt-3 flex flex-col gap-2.5">
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="rounded-md border border-white/15 px-3 py-2 text-center text-sm font-medium text-white"
              >
                Student Log In
              </Link>
              <Link
                href="/admin/login"
                onClick={() => setOpen(false)}
                className="rounded-md border border-white/10 px-3 py-2 text-center text-xs font-medium text-slate-300"
              >
                Administrator Portal
              </Link>
              <Link
                href="/submit-project"
                onClick={() => setOpen(false)}
                className="rounded-md bg-[#5E24E4] px-4 py-2.5 text-center text-sm font-semibold text-white"
              >
                Select Package &amp; Submit Project
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

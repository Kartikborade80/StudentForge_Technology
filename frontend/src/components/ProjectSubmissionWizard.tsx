"use client";

import { useState } from "react";
import Link from "next/link";
import { apiFetch, PackageDTO } from "@/lib/api";
import { formatInr } from "@/lib/utils";
import { ProcessingModal } from "@/components/ui/LoadingStates";
import {
  CheckCircle2,
  Clock,
  CreditCard,
  Loader2,
  Mail,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
  ArrowRight,
  KeyRound,
  ExternalLink,
  Receipt,
  Tag,
  Sparkles,
  X,
} from "lucide-react";

interface TeamMemberDraft {
  full_name: string;
  email: string;
  phone: string;
  role_in_team: string;
  roll_number: string;
}

interface SubmissionSuccess {
  order_code: string;
  invoice_id: string;
  invoice_number: string;
  payment_ref: string;
  amount_paid: number;
  user_code: string;
  project_title: string;
  package_name: string;
  email_delivery: {
    to_email: string;
    status: string;
    setup_link: string | null;
  };
  team_emails: Array<{
    full_name: string;
    email: string;
    user_code: string;
    setup_link: string | null;
    status: string;
  }>;
}

export function ProjectSubmissionWizard({
  packages,
  initialPackageId,
  initialIdea,
}: {
  packages: PackageDTO[];
  initialPackageId?: string;
  initialIdea?: string;
}) {
  const defaultPkg =
    packages.find((p) => p.id === initialPackageId) ||
    packages.find((p) => p.is_popular) ||
    packages[0];

  const [selectedPkgId, setSelectedPkgId] = useState(defaultPkg?.id || "");
  const [paymentPlan, setPaymentPlan] = useState<"FULL" | "DEPOSIT_50">("FULL");
  const [paymentMethod, setPaymentMethod] = useState("UPI / Instant Academic Pay");
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState("");
  const [couponError, setCouponError] = useState("");
  const [skipPackageSelection, setSkipPackageSelection] = useState(false);

  const [studentForm, setStudentForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    college: "",
    degree_program: "B.E. / B.Tech Computer Engineering",
    semester: "Final Year (Sem 7/8)",
  });

  const [projectForm, setProjectForm] = useState({
    title: initialIdea || "",
    category: "Web Application",
    academic_level: "B.E. / B.Tech",
    tech_stack: "Next.js, TypeScript, Python FastAPI, PostgreSQL",
    target_deadline: "",
    preferred_domain: "",
    description: "",
    features_requested: "",
  });

  const [teamMembers, setTeamMembers] = useState<TeamMemberDraft[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState<SubmissionSuccess | null>(
    null
  );

  const isCouponBypass = appliedCoupon === "FREE100%";
  const selectedPkg =
    packages.find((p) => p.id === selectedPkgId) || packages[0];

  const applyCouponCode = (raw?: string) => {
    const code = (raw ?? couponInput).trim().toUpperCase();
    if (!code) {
      setCouponError("Enter a coupon code (e.g. FREE100%).");
      return;
    }
    if (code !== "FREE100%") {
      setCouponError("Invalid coupon code. Enter FREE100% to bypass payment.");
      return;
    }
    setCouponInput("FREE100%");
    setAppliedCoupon("FREE100%");
    setSkipPackageSelection(true);
    setPaymentMethod("Coupon Code (Direct Bypass)");
    setCouponError("");
  };

  const removeCouponCode = () => {
    setAppliedCoupon("");
    setCouponInput("");
    setSkipPackageSelection(false);
    setCouponError("");
    setPaymentMethod("UPI / Instant Academic Pay");
  };

  if (!selectedPkg && !isCouponBypass) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-10 text-center card-surface">
        <h2 className="font-display text-xl font-bold text-slate-900">
          Packages Currently Unavailable
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Could not load packages from the Python FastAPI backend. Ensure the FastAPI server and PostgreSQL database are connected, or contact support.
        </p>
        <Link
          href="/contact"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#5E24E4] px-5 py-2.5 text-sm font-semibold text-white"
        >
          Contact Support
        </Link>
      </div>
    );
  }

  const payableAmount = isCouponBypass
    ? 0
    : selectedPkg
      ? paymentPlan === "DEPOSIT_50"
        ? Math.round(selectedPkg.price_inr * 0.5)
        : selectedPkg.price_inr
      : 0;

  const maxExtraMembers = isCouponBypass
    ? Math.max(3, (selectedPkg?.max_team_size || 4) - 1)
    : Math.max(0, (selectedPkg?.max_team_size || 4) - 1);

  const addTeamMemberRow = () => {
    if (teamMembers.length >= maxExtraMembers) return;
    setTeamMembers((prev) => [
      ...prev,
      {
        full_name: "",
        email: "",
        phone: "",
        role_in_team: "Co-Developer",
        roll_number: "",
      },
    ]);
  };

  const updateMember = (
    idx: number,
    key: keyof TeamMemberDraft,
    value: string
  ) => {
    setTeamMembers((prev) =>
      prev.map((m, i) => (i === idx ? { ...m, [key]: value } : m))
    );
  };

  const removeMember = (idx: number) => {
    setTeamMembers((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isCouponBypass && !selectedPkg) return;
    setError("");
    setSubmitting(true);

    try {
      const res = await apiFetch("/projects/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          package_id: isCouponBypass && skipPackageSelection ? null : selectedPkg?.id,
          coupon_code: isCouponBypass ? appliedCoupon : null,
          payment_plan: isCouponBypass ? "COUPON_FREE" : paymentPlan,
          payment_method: isCouponBypass
            ? "COUPON_BYPASS (FREE100%)"
            : paymentMethod,
          ...studentForm,
          ...projectForm,
          team_members: teamMembers,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || data.detail || "Unable to complete submission.");
      } else {
        setConfirmation(data);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch {
      setError("Network error contacting Python FastAPI backend.");
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmation) {
    return (
      <div className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-8 sm:p-10 card-elevated animate-fade-up">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-600">
              Package Purchased &amp; Request Confirmed
            </span>
            <h2 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
              {confirmation.project_title}
            </h2>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 rounded-2xl bg-[#F8F9FC] p-5 border border-slate-200 sm:grid-cols-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Unique Student User ID
            </div>
            <div className="mt-1 font-mono text-lg font-bold text-[#5E24E4]">
              {confirmation.user_code}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Order &amp; Invoice Ref
            </div>
            <div className="mt-1 font-mono text-xs font-semibold text-slate-800">
              {confirmation.order_code} • {confirmation.invoice_number}
            </div>
            <div className="font-mono text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
              <Receipt className="h-3 w-3" /> {confirmation.payment_ref}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Package &amp; Paid Amount
            </div>
            <div className="mt-1 text-sm font-semibold text-slate-900">
              {confirmation.package_name} ({formatInr(confirmation.amount_paid)})
            </div>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-violet-200 bg-violet-50/70 p-6">
          <div className="flex items-start gap-3">
            <Mail className="mt-0.5 h-5 w-5 text-[#5E24E4] shrink-0" />
            <div className="flex-1">
              <h3 className="font-display text-base font-bold text-slate-900">
                Credentials &amp; Password Setup Email ({confirmation.email_delivery.status})
              </h3>
              <p className="mt-1 text-sm text-slate-700">
                We dispatched your Unique User ID (
                <code className="font-mono font-bold text-[#5E24E4]">
                  {confirmation.user_code}
                </code>
                ) and password setup link to{" "}
                <strong>{confirmation.email_delivery.to_email}</strong>.
              </p>

              {confirmation.email_delivery.setup_link && (
                <div className="mt-4 rounded-xl border border-violet-200 bg-white p-4">
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-500">
                    <span className="inline-flex items-center gap-1.5 text-[#5E24E4]">
                      <KeyRound className="h-3.5 w-3.5" />
                      Setup Link Preview
                    </span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] text-slate-600">
                      {confirmation.email_delivery.status}
                    </span>
                  </div>
                  <div className="mt-3">
                    <Link
                      href={confirmation.email_delivery.setup_link.replace(
                        /^https?:\/\/[^/]+/,
                        ""
                      )}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#5E24E4] px-4 py-2 text-sm font-semibold text-white hover:bg-[#6E35F3]"
                    >
                      Set Up Password &amp; Open Dashboard
                      <ExternalLink className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {confirmation.team_emails.length > 0 && (
          <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-5">
            <h4 className="font-display text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
              <Users className="h-4 w-4 text-[#5E24E4]" />
              Team Member Invitations Dispatched
            </h4>
            <div className="space-y-2.5">
              {confirmation.team_emails.map((tm) => (
                <div
                  key={tm.user_code}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-3 text-xs border border-slate-200/70"
                >
                  <div>
                    <span className="font-semibold text-slate-900">
                      {tm.full_name}
                    </span>{" "}
                    <span className="text-slate-500">({tm.email})</span>
                    <div className="font-mono text-[11px] text-[#5E24E4] mt-0.5">
                      Team User ID: {tm.user_code} • {tm.status}
                    </div>
                  </div>
                  {tm.setup_link && (
                    <Link
                      href={tm.setup_link.replace(/^https?:\/\/[^/]+/, "")}
                      className="inline-flex items-center gap-1 rounded-md border border-violet-300 bg-white px-3 py-1.5 font-semibold text-[#5E24E4] hover:bg-violet-50"
                    >
                      Open Setup Link
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-6">
          <Link
            href="/"
            className="text-sm font-semibold text-slate-600 hover:text-slate-900"
          >
            ← Back to Website
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#5E24E4]"
          >
            Go to Student Login
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start"
    >
      <div className="space-y-8 lg:col-span-8">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700">
            {error}
          </div>
        )}

        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 card-surface">
          <span className="text-xs font-bold uppercase tracking-wider text-[#5E24E4]">
            Step 1
          </span>
          <h2 className="font-display text-xl font-bold text-slate-900 mb-4">
            Choose Your Engineering Package
          </h2>

          {/* Direct Coupon Bypass (Skip Package Selection & Payment) */}
          <div className="mb-5 rounded-xl border border-violet-200 bg-violet-50/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <Tag className="h-4 w-4 text-[#5E24E4]" />
                Have a Direct Bypass Coupon Code?
              </div>
              {isCouponBypass && (
                <button
                  type="button"
                  onClick={removeCouponCode}
                  className="inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-600 border border-rose-200 hover:bg-rose-50 cursor-pointer"
                >
                  <X className="h-3 w-3" />
                  Remove Coupon
                </button>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Apply a valid bypass coupon code to skip package selection and bypass all further payment options.
            </p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => {
                  setCouponInput(e.target.value);
                  if (couponError) setCouponError("");
                }}
                placeholder="Enter coupon code (e.g. FREE100%)"
                disabled={isCouponBypass}
                className="h-10 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm font-mono uppercase text-slate-900 focus:border-[#5E24E4] focus:outline-none disabled:bg-slate-100"
              />
              {!isCouponBypass && (
                <button
                  type="button"
                  onClick={() => applyCouponCode()}
                  className="h-10 rounded-lg bg-[#5E24E4] px-4 text-xs font-semibold text-white hover:bg-[#6E35F3] cursor-pointer"
                >
                  Apply Coupon
                </button>
              )}
            </div>
            {couponError && (
              <p className="mt-2 text-xs font-medium text-rose-600">
                {couponError}
              </p>
            )}
            {isCouponBypass && (
              <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-emerald-600 shrink-0" />
                  Coupon FREE100% applied — Package selection skipped &amp; payment bypassed (₹0 due).
                </span>
                <button
                  type="button"
                  onClick={() => setSkipPackageSelection((v) => !v)}
                  className="shrink-0 underline text-emerald-700 hover:text-emerald-900 cursor-pointer"
                >
                  {skipPackageSelection ? "Select package anyway" : "Skip package"}
                </button>
              </div>
            )}
          </div>

          {!(isCouponBypass && skipPackageSelection) && (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {packages.map((pkg) => {
              const selected = pkg.id === selectedPkg?.id;
              return (
                <button
                  type="button"
                  key={pkg.id}
                  onClick={() => setSelectedPkgId(pkg.id)}
                  className={`text-left rounded-xl border p-4 transition-all cursor-pointer ${
                    selected
                      ? "border-[#5E24E4] bg-violet-50/50 ring-2 ring-[#5E24E4]/20"
                      : "border-slate-200 bg-white hover:border-violet-300"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-base font-bold text-slate-900">
                      {pkg.name}
                    </span>
                    <span className="font-display text-base font-extrabold text-[#5E24E4]">
                      {formatInr(pkg.price_inr)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500 line-clamp-2">
                    {pkg.tagline}
                  </p>
                  <div className="mt-3 flex items-center gap-3 text-[11px] font-medium text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3 text-violet-600" />
                      {pkg.duration_days} days
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3 w-3 text-violet-600" />
                      Max {pkg.max_team_size} members
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 card-surface">
          <span className="text-xs font-bold uppercase tracking-wider text-[#5E24E4]">
            Step 2
          </span>
          <h2 className="font-display text-xl font-bold text-slate-900 mb-5">
            Lead Student &amp; Academic Details
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={studentForm.full_name}
                onChange={(e) =>
                  setStudentForm({ ...studentForm, full_name: e.target.value })
                }
                placeholder="e.g. Aditya Kulkarni"
                className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-[#5E24E4] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Registered Email Address *
              </label>
              <input
                type="email"
                required
                value={studentForm.email}
                onChange={(e) =>
                  setStudentForm({ ...studentForm, email: e.target.value })
                }
                placeholder="Used for Unique User ID & Password Setup"
                className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-[#5E24E4] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Phone / WhatsApp Number *
              </label>
              <input
                type="text"
                required
                value={studentForm.phone}
                onChange={(e) =>
                  setStudentForm({ ...studentForm, phone: e.target.value })
                }
                placeholder="+91 98XXXXXXXX"
                className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-[#5E24E4] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                College / Polytechnic Name *
              </label>
              <input
                type="text"
                required
                value={studentForm.college}
                onChange={(e) =>
                  setStudentForm({ ...studentForm, college: e.target.value })
                }
                placeholder="e.g. Government Polytechnic / COEP"
                className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-[#5E24E4] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Degree / Diploma Branch *
              </label>
              <input
                type="text"
                required
                value={studentForm.degree_program}
                onChange={(e) =>
                  setStudentForm({
                    ...studentForm,
                    degree_program: e.target.value,
                  })
                }
                placeholder="e.g. Diploma in Computer Engineering"
                className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-[#5E24E4] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Semester / Academic Year
              </label>
              <input
                type="text"
                value={studentForm.semester}
                onChange={(e) =>
                  setStudentForm({ ...studentForm, semester: e.target.value })
                }
                placeholder="e.g. Semester 6 / Final Year"
                className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-[#5E24E4] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 card-surface">
          <span className="text-xs font-bold uppercase tracking-wider text-[#5E24E4]">
            Step 3
          </span>
          <h2 className="font-display text-xl font-bold text-slate-900 mb-5">
            Project Technical Requirements
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Project Title / Website Name *
              </label>
              <input
                type="text"
                required
                value={projectForm.title}
                onChange={(e) =>
                  setProjectForm({ ...projectForm, title: e.target.value })
                }
                placeholder="e.g. AI-Powered Campus Placement & Skill Tracker"
                className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-[#5E24E4] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Project Category *
              </label>
              <select
                value={projectForm.category}
                onChange={(e) =>
                  setProjectForm({ ...projectForm, category: e.target.value })
                }
                className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-[#5E24E4] focus:bg-white focus:outline-none"
              >
                <option value="Web Application">Full-Stack Web Application</option>
                <option value="AI / ML">AI / Machine Learning / LLM</option>
                <option value="Mobile App">Mobile App (React Native / Flutter)</option>
                <option value="IoT / Embedded">IoT / Embedded + Cloud Dashboard</option>
                <option value="Cloud / SaaS">Cloud / DevOps / SaaS Platform</option>
                <option value="Security / Blockchain">Cybersecurity / Blockchain</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Academic Level *
              </label>
              <select
                value={projectForm.academic_level}
                onChange={(e) =>
                  setProjectForm({
                    ...projectForm,
                    academic_level: e.target.value,
                  })
                }
                className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-[#5E24E4] focus:bg-white focus:outline-none"
              >
                <option value="Diploma">Diploma / Polytechnic</option>
                <option value="B.E. / B.Tech">B.E. / B.Tech</option>
                <option value="BCA / B.Sc IT">BCA / B.Sc IT</option>
                <option value="MCA / M.Tech">MCA / M.Tech</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Preferred Tech Stack *
              </label>
              <input
                type="text"
                required
                value={projectForm.tech_stack}
                onChange={(e) =>
                  setProjectForm({ ...projectForm, tech_stack: e.target.value })
                }
                placeholder="e.g. Next.js, Python FastAPI, PostgreSQL"
                className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-[#5E24E4] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Target Submission Date
              </label>
              <input
                type="date"
                value={projectForm.target_deadline}
                onChange={(e) =>
                  setProjectForm({
                    ...projectForm,
                    target_deadline: e.target.value,
                  })
                }
                className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-[#5E24E4] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Preferred Domain Name (Optional)
              </label>
              <input
                type="text"
                value={projectForm.preferred_domain}
                onChange={(e) =>
                  setProjectForm({
                    ...projectForm,
                    preferred_domain: e.target.value,
                  })
                }
                placeholder="e.g. myproject-demo.in or subdomain preference"
                className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-[#5E24E4] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Detailed Project Description &amp; Problem Statement *
              </label>
              <textarea
                required
                rows={4}
                value={projectForm.description}
                onChange={(e) =>
                  setProjectForm({ ...projectForm, description: e.target.value })
                }
                placeholder="Describe the website or technical project you want developed, user roles, workflows, and college/IEEE guidelines..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-900 focus:border-[#5E24E4] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Key Features &amp; Modules Required
              </label>
              <textarea
                rows={3}
                value={projectForm.features_requested}
                onChange={(e) =>
                  setProjectForm({
                    ...projectForm,
                    features_requested: e.target.value,
                  })
                }
                placeholder="List specific dashboards, APIs, ML models, reports, or integrations needed..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-900 focus:border-[#5E24E4] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 card-surface">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#5E24E4]">
                Step 4 (Optional)
              </span>
              <h2 className="font-display text-xl font-bold text-slate-900">
                Project Team Members
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Each teammate receives their own Unique User ID &amp; password setup email so project updates appear in their dashboard too.
              </p>
            </div>

            <button
              type="button"
              onClick={addTeamMemberRow}
              disabled={teamMembers.length >= maxExtraMembers}
              className="inline-flex items-center gap-1.5 rounded-lg border border-violet-300 bg-violet-50 px-3.5 py-2 text-xs font-semibold text-[#5E24E4] hover:bg-violet-100 disabled:opacity-50 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Add Member ({teamMembers.length}/{maxExtraMembers})
            </button>
          </div>

          {teamMembers.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
              Working solo or want to add teammates later? You can also add or manage team members anytime from your Student Dashboard.
            </div>
          ) : (
            <div className="space-y-4">
              {teamMembers.map((member, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold text-slate-700">
                      Team Member #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeMember(idx)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:text-rose-800 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <input
                      type="text"
                      required
                      value={member.full_name}
                      onChange={(e) =>
                        updateMember(idx, "full_name", e.target.value)
                      }
                      placeholder="Full Name *"
                      className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#5E24E4] focus:outline-none"
                    />
                    <input
                      type="email"
                      required
                      value={member.email}
                      onChange={(e) =>
                        updateMember(idx, "email", e.target.value)
                      }
                      placeholder="Email Address *"
                      className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#5E24E4] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={member.role_in_team}
                      onChange={(e) =>
                        updateMember(idx, "role_in_team", e.target.value)
                      }
                      placeholder="Role (e.g. Frontend Lead)"
                      className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#5E24E4] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={member.phone}
                      onChange={(e) =>
                        updateMember(idx, "phone", e.target.value)
                      }
                      placeholder="Phone (Optional)"
                      className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#5E24E4] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={member.roll_number}
                      onChange={(e) =>
                        updateMember(idx, "roll_number", e.target.value)
                      }
                      placeholder="College Roll No (Optional)"
                      className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#5E24E4] focus:outline-none sm:col-span-2"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <aside className="lg:col-span-4 lg:sticky lg:top-24">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 card-elevated">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#5E24E4]">
                {isCouponBypass && skipPackageSelection ? "Direct Coupon Submission" : "Package Summary"}
              </div>
              <h3 className="font-display text-lg font-bold text-slate-900">
                {isCouponBypass && skipPackageSelection
                  ? "Package Selection Skipped"
                  : selectedPkg?.name}
              </h3>
            </div>
            <span className="font-display text-xl font-extrabold text-slate-900">
              {isCouponBypass ? "₹0" : selectedPkg ? formatInr(selectedPkg.price_inr) : "—"}
            </span>
          </div>

          {selectedPkg && !(isCouponBypass && skipPackageSelection) && (
            <div className="mt-4 space-y-2 border-b border-slate-100 pb-4">
              <div className="text-xs font-semibold text-slate-700">
                Included Deliverables:
              </div>
              <ul className="space-y-1.5">
                {(selectedPkg.deliverables || []).map((d, i) => (
                  <li
                    key={i}
                    className="flex items-center gap-2 text-xs text-slate-600"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    {d}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {isCouponBypass ? (
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-800 space-y-1.5">
              <div className="font-bold flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Payment Bypassed (FREE100%)
              </div>
              <p className="text-emerald-700">
                Further payment options (UPI, Card, NetBanking, Deposit) are bypassed. Your project will be submitted directly at ₹0.
              </p>
            </div>
          ) : (
            <>
              <div className="mt-4 space-y-2.5 border-b border-slate-100 pb-4">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Payment Option
                </div>
                <label className="flex items-center justify-between rounded-lg border border-slate-200 p-3 text-xs cursor-pointer hover:border-violet-300">
                  <span className="flex items-center gap-2 font-medium text-slate-800">
                    <input
                      type="radio"
                      name="paymentPlan"
                      checked={paymentPlan === "FULL"}
                      onChange={() => setPaymentPlan("FULL")}
                      className="accent-[#5E24E4]"
                    />
                    100% Full Package Payment
                  </span>
                  <span className="font-bold text-slate-900">
                    {selectedPkg ? formatInr(selectedPkg.price_inr) : ""}
                  </span>
                </label>
                <label className="flex items-center justify-between rounded-lg border border-slate-200 p-3 text-xs cursor-pointer hover:border-violet-300">
                  <span className="flex items-center gap-2 font-medium text-slate-800">
                    <input
                      type="radio"
                      name="paymentPlan"
                      checked={paymentPlan === "DEPOSIT_50"}
                      onChange={() => setPaymentPlan("DEPOSIT_50")}
                      className="accent-[#5E24E4]"
                    />
                    50% Kickoff Booking Deposit
                  </span>
                  <span className="font-bold text-slate-900">
                    {selectedPkg
                      ? formatInr(Math.round(selectedPkg.price_inr * 0.5))
                      : ""}
                  </span>
                </label>
              </div>

              <div className="mt-4 space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Payment Channel
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-800 focus:border-[#5E24E4] focus:outline-none"
                >
                  <option>UPI / Instant Academic Pay</option>
                  <option>Debit / Credit Card</option>
                  <option>NetBanking / NEFT</option>
                  <option>Coupon Code (Direct Bypass)</option>
                </select>
                {paymentMethod === "Coupon Code (Direct Bypass)" && (
                  <div className="mt-2 flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Enter FREE100%"
                      className="h-9 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-mono uppercase text-slate-900 focus:border-[#5E24E4] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => applyCouponCode()}
                      className="h-9 rounded-lg bg-[#5E24E4] px-3 text-xs font-semibold text-white hover:bg-[#6E35F3] cursor-pointer"
                    >
                      Apply
                    </button>
                  </div>
                )}
              </div>
            </>
          )}

          <div className="mt-5 flex items-center justify-between rounded-xl bg-slate-50 p-3.5">
            <span className="text-xs font-semibold text-slate-600">
              Payable Now
            </span>
            <span className="font-display text-2xl font-extrabold text-[#5E24E4]">
              {formatInr(payableAmount)}
            </span>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#5E24E4] px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-violet-900/20 hover:bg-[#6E35F3] disabled:opacity-60 cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Provisioning Account &amp; Invoice...
              </>
            ) : isCouponBypass ? (
              <>
                <Sparkles className="h-4 w-4" />
                Submit Project Free (Coupon FREE100%)
              </>
            ) : (
              <>
                <CreditCard className="h-4 w-4" />
                Confirm Purchase &amp; Submit Project
              </>
            )}
          </button>

          <div className="mt-4 flex items-start gap-2 text-[11px] leading-relaxed text-slate-500">
            <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              Instant FastAPI provisioning: generates invoice, Unique User ID &amp; dispatches Gmail setup link immediately.
            </span>
          </div>
        </div>
      </aside>
      <ProcessingModal
        open={submitting}
        title="Submitting your project request..."
        message="Please wait while we generate your Unique User ID, billing invoice, and dispatch your confirmation email."
      />
    </form>
  );
}

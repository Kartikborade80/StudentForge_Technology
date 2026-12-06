"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BrandMark } from "./Navbar";
import {
  apiFetch,
  clearStoredToken,
  downloadAuthedFile,
  FAQDTO,
  SiteSettingDTO,
} from "@/lib/api";
import { formatDateShort, formatInr, PROJECT_STATUS_META } from "@/lib/utils";
import { DashboardSkeleton } from "@/components/ui/LoadingStates";
import { AdminProject, AdminProjectsPanel } from "./admin/AdminProjectsPanel";
import {
  AdminDev,
  AdminDevelopersTab,
  AdminNotification,
  AdminNotificationsTab,
  AdminPackage,
  AdminPackagesTab,
  AdminStudent,
  AdminStudentsTab,
} from "./admin/AdminCatalogPanel";
import { AdminCmsPanel, AdminShowcaseItem } from "./admin/AdminCmsPanel";
import {
  Bell,
  Code2,
  Download,
  ExternalLink,
  FolderKanban,
  Globe,
  Home,
  LayoutDashboard,
  Loader2,
  LogOut,
  Mail,
  MessageSquare,
  Package as PackageIcon,
  ShieldCheck,
  Users,
} from "lucide-react";

type AdminTab =
  | "overview"
  | "projects"
  | "students"
  | "developers"
  | "packages"
  | "notifications"
  | "cms"
  | "inbox";

interface AdminOverviewData {
  admin: { id: string; user_code: string; full_name: string; email: string };
  stats: {
    total_projects: number;
    active_projects: number;
    completed_projects: number;
    total_students: number;
    total_revenue: number;
    new_inquiries: number;
    published_showcase: number;
    by_status: Record<string, number>;
    by_level: Record<string, number>;
  };
  projects: AdminProject[];
  students: AdminStudent[];
  developers: AdminDev[];
  packages: AdminPackage[];
  showcase_projects: AdminShowcaseItem[];
  notifications: AdminNotification[];
  site_settings: SiteSettingDTO;
  faqs: FAQDTO[];
  inquiries: Array<{
    id: string;
    name: string;
    email: string;
    phone: string | null;
    academic_level: string | null;
    subject: string;
    message: string;
    status: string;
    created_at: string;
  }>;
  email_logs: Array<{
    id: string;
    to_email: string;
    to_name: string;
    subject: string;
    setup_link: string | null;
    user_code: string | null;
    status: string;
    error_message: string | null;
    created_at: string;
  }>;
  audit_logs?: Array<{
    id: string;
    actor_email: string | null;
    action: string;
    resource_type: string;
    resource_id: string | null;
    details: Record<string, unknown>;
    created_at: string;
  }>;
}

export function AdminDashboardClient() {
  const router = useRouter();
  const [tab, setTab] = useState<AdminTab>("overview");
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [retryingEmailId, setRetryingEmailId] = useState<string | null>(null);

  const fetchOverview = useCallback(async () => {
    try {
      const res = await apiFetch("/admin/overview");
      if (res.status === 401 || res.status === 403) {
        clearStoredToken();
        router.push("/admin/login");
        return;
      }
      const json = await res.json();
      setData(json);
    } catch {
      router.push("/admin/login");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const handleLogout = async () => {
    await apiFetch("/auth/logout", { method: "POST" }).catch(() => {});
    clearStoredToken();
    router.push("/admin/login");
    router.refresh();
  };

  const updateInquiryStatus = async (id: string, status: string) => {
    await apiFetch(`/admin/inquiries/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await fetchOverview();
  };

  const handleRetryEmail = async (logId: string) => {
    setRetryingEmailId(logId);
    try {
      await apiFetch(`/admin/email-logs/${logId}/retry`, { method: "POST" });
      await fetchOverview();
    } finally {
      setRetryingEmailId(null);
    }
  };

  if (loading || !data) {
    return (
      <DashboardSkeleton title="Loading StudentForge Administrative Control Center..." />
    );
  }

  const tabs: Array<{
    id: AdminTab;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }> = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    {
      id: "projects",
      label: "Project Requests",
      icon: FolderKanban,
      badge: data.stats.total_projects,
    },
    {
      id: "students",
      label: "Students & Access",
      icon: Users,
      badge: data.stats.total_students,
    },
    { id: "developers", label: "Developers", icon: Code2 },
    { id: "packages", label: "Packages", icon: PackageIcon },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "cms", label: "Public Website CMS", icon: Globe },
    {
      id: "inbox",
      label: "Inquiries & Email Outbox",
      icon: Mail,
      badge: data.stats.new_inquiries || undefined,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F8F9FC] flex flex-col">
      <header className="admin-gradient text-white border-b border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Link href="/" className="flex items-center gap-2.5">
                <BrandMark />
                <span className="font-display text-lg font-bold tracking-tight">
                  StudentForge
                </span>
              </Link>
              <span className="inline-flex items-center gap-1 rounded-full bg-violet-500/20 border border-violet-400/30 px-2.5 py-0.5 text-[11px] font-semibold text-violet-200">
                <ShieldCheck className="h-3 w-3" />
                Admin Console
              </span>
            </div>

            <div className="flex items-center gap-4">
              <div className="hidden text-right sm:block">
                <div className="text-xs font-semibold text-white">
                  {data.admin.full_name}
                </div>
                <div className="font-mono text-[10px] text-violet-300">
                  {data.admin.user_code}
                </div>
              </div>
              <a
                href="https://studentforge-technology.vercel.app"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-200 hover:text-white"
              >
                <Home className="h-3.5 w-3.5" />
                View Live Site
              </a>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-3 pt-1">
            {tabs.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? "bg-[#5E24E4] text-white shadow-md"
                      : "text-slate-300 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                  {item.badge !== undefined && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-white/10 text-violet-200"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {tab === "overview" && (
          <div className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="font-display text-2xl font-bold text-slate-900">
                  Executive Analytics &amp; Operations
                </h1>
                <p className="text-xs text-slate-500">
                  Powered by Python FastAPI + PostgreSQL/Supabase
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  downloadAuthedFile(
                    "/admin/reports/projects.csv",
                    "studentforge_projects_report.csv"
                  )
                }
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:border-violet-300 hover:text-[#5E24E4] cursor-pointer"
              >
                <Download className="h-4 w-4" />
                Export Projects CSV Report
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 card-surface">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Total Project Orders
                </div>
                <div className="mt-2 font-display text-3xl font-extrabold text-slate-900">
                  {data.stats.total_projects}
                </div>
                <div className="mt-1 text-xs text-violet-700 font-medium">
                  {data.stats.active_projects} currently active
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 card-surface">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Collected Revenue
                </div>
                <div className="mt-2 font-display text-3xl font-extrabold text-emerald-600">
                  {formatInr(data.stats.total_revenue)}
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  Across {data.packages.length} configured tiers
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 card-surface">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Students &amp; Team Accounts
                </div>
                <div className="mt-2 font-display text-3xl font-extrabold text-slate-900">
                  {data.stats.total_students}
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  Unique User IDs provisioned
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 card-surface">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Showcase &amp; Inquiries
                </div>
                <div className="mt-2 font-display text-3xl font-extrabold text-[#5E24E4]">
                  {data.stats.published_showcase}
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  {data.stats.new_inquiries} unread contact inquiries
                </div>
              </div>
            </div>

            {/* Breakdown Cards */}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 card-surface">
                <h3 className="font-display text-sm font-bold uppercase tracking-wider text-slate-500 mb-3">
                  Projects by Stage
                </h3>
                <div className="space-y-2">
                  {Object.entries(data.stats.by_status || {}).map(([k, count]) => (
                    <div
                      key={k}
                      className="flex items-center justify-between text-xs"
                    >
                      <span className="font-medium text-slate-700">
                        {PROJECT_STATUS_META[k]?.label || k}
                      </span>
                      <span className="font-mono font-bold text-[#5E24E4]">
                        {count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 card-surface">
                <h3 className="font-display text-sm font-bold uppercase tracking-wider text-slate-500 mb-3">
                  Academic Track Distribution
                </h3>
                <div className="space-y-2">
                  {Object.entries(data.stats.by_level || {}).map(([lvl, count]) => (
                    <div
                      key={lvl}
                      className="flex items-center justify-between text-xs"
                    >
                      <span className="font-medium text-slate-700">{lvl}</span>
                      <span className="font-mono font-bold text-slate-900">
                        {count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 card-surface">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Recent Student Project Requests
                </h2>
                <button
                  type="button"
                  onClick={() => setTab("projects")}
                  className="text-xs font-semibold text-[#5E24E4] hover:underline cursor-pointer"
                >
                  Manage All Requests →
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="py-3 pr-4">Order / Student</th>
                      <th className="py-3 pr-4">Project &amp; Package</th>
                      <th className="py-3 pr-4">Developer</th>
                      <th className="py-3 pr-4">Progress</th>
                      <th className="py-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.projects.slice(0, 6).map((p) => {
                      const meta =
                        PROJECT_STATUS_META[p.status] ||
                        PROJECT_STATUS_META.SUBMITTED;
                      return (
                        <tr
                          key={p.id}
                          onClick={() => setTab("projects")}
                          className="hover:bg-slate-50 cursor-pointer"
                        >
                          <td className="py-3.5 pr-4">
                            <div className="font-mono text-xs font-bold text-[#5E24E4]">
                              {p.order_code}
                            </div>
                            <div className="text-xs text-slate-600">
                              {p.student.full_name} ({p.student.user_code})
                            </div>
                          </td>
                          <td className="py-3.5 pr-4">
                            <div className="font-semibold text-slate-900">
                              {p.title}
                            </div>
                            <div className="text-xs text-slate-500">
                              {p.package.name} • {formatInr(p.package.price_inr)}
                            </div>
                          </td>
                          <td className="py-3.5 pr-4 text-xs text-slate-600">
                            {p.developer?.name || "Unassigned"}
                          </td>
                          <td className="py-3.5 pr-4 font-semibold text-slate-800">
                            {p.progress_percent}%
                          </td>
                          <td className="py-3.5 text-right">
                            <span
                              className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.colorClass}`}
                            >
                              {meta.label}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {tab === "projects" && (
          <AdminProjectsPanel
            projects={data.projects}
            developers={data.developers}
            onRefresh={fetchOverview}
          />
        )}

        {tab === "students" && (
          <AdminStudentsTab
            students={data.students}
            onRefresh={fetchOverview}
          />
        )}

        {tab === "developers" && (
          <AdminDevelopersTab
            developers={data.developers}
            onRefresh={fetchOverview}
          />
        )}

        {tab === "packages" && (
          <AdminPackagesTab
            packages={data.packages}
            onRefresh={fetchOverview}
          />
        )}

        {tab === "notifications" && (
          <AdminNotificationsTab
            notifications={data.notifications}
            projects={data.projects}
            students={data.students}
            onRefresh={fetchOverview}
          />
        )}

        {tab === "cms" && (
          <AdminCmsPanel
            showcaseProjects={data.showcase_projects}
            siteSettings={data.site_settings}
            faqs={data.faqs}
            onRefresh={fetchOverview}
          />
        )}

        {tab === "inbox" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
            <div className="lg:col-span-6 space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 card-surface">
                <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2 mb-4">
                  <MessageSquare className="h-5 w-5 text-[#5E24E4]" />
                  Contact Page Inquiries ({data.inquiries.length})
                </h2>

                {data.inquiries.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No contact inquiries submitted yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {data.inquiries.map((inq) => (
                      <div
                        key={inq.id}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-900 text-sm">
                            {inq.subject}
                          </span>
                          <select
                            value={inq.status}
                            onChange={(e) =>
                              updateInquiryStatus(inq.id, e.target.value)
                            }
                            className="h-7 rounded border border-slate-200 bg-white px-2 text-[11px] font-semibold"
                          >
                            <option value="NEW">NEW</option>
                            <option value="REPLIED">REPLIED</option>
                            <option value="ARCHIVED">ARCHIVED</option>
                          </select>
                        </div>
                        <div className="text-slate-600">
                          {inq.name} • {inq.email}{" "}
                          {inq.phone ? `• ${inq.phone}` : ""}
                        </div>
                        <p className="text-slate-700 leading-relaxed">
                          {inq.message}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-6 space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 card-surface">
                <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2 mb-4">
                  <Mail className="h-5 w-5 text-[#5E24E4]" />
                  Gmail SMTP &amp; Email Outbox Logs
                </h2>

                {data.email_logs.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Dispatched onboarding, team invite, and reset emails appear here automatically.
                  </p>
                ) : (
                  <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
                    {data.email_logs.map((log) => (
                      <div
                        key={log.id}
                        className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900 truncate">
                            {log.to_name} ({log.to_email})
                          </span>
                          <span
                            className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                              log.status === "SENT_SMTP"
                                ? "bg-emerald-100 text-emerald-800"
                                : log.status === "FAILED"
                                ? "bg-rose-100 text-rose-700"
                                : "bg-violet-100 text-[#5E24E4]"
                            }`}
                          >
                            {log.status}
                          </span>
                        </div>
                        <div className="text-slate-600">{log.subject}</div>
                        {log.error_message && (
                          <div className="text-rose-600 text-[11px]">
                            Error: {log.error_message}
                          </div>
                        )}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
                          <span className="text-slate-400">
                            {formatDateShort(log.created_at)}
                            {log.user_code ? ` • ID: ${log.user_code}` : ""}
                          </span>
                          <div className="flex items-center gap-3">
                            {log.status !== "SENT_SMTP" && (
                              <button
                                type="button"
                                disabled={retryingEmailId === log.id}
                                onClick={() => handleRetryEmail(log.id)}
                                className="inline-flex items-center gap-1 font-semibold text-amber-700 hover:underline disabled:opacity-60 cursor-pointer"
                              >
                                {retryingEmailId === log.id && (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                )}
                                {retryingEmailId === log.id
                                  ? "Retrying..."
                                  : "Retry SMTP"}
                              </button>
                            )}
                            {log.setup_link && (
                              <a
                                href={log.setup_link}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 font-semibold text-[#5E24E4] hover:underline"
                              >
                                Open Setup Link
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 card-surface">
                <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2 mb-4">
                  <ShieldCheck className="h-5 w-5 text-[#5E24E4]" />
                  Security &amp; Admin Activity Audit Log
                </h2>
                {!data.audit_logs || data.audit_logs.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Admin logins, MFA checks, approvals, and edits appear here.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
                    {data.audit_logs.slice(0, 25).map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-[11px]"
                      >
                        <div>
                          <span className="font-mono font-bold text-[#5E24E4]">
                            {item.action}
                          </span>
                          <span className="text-slate-600 ml-2">
                            {item.actor_email || "system"} • {item.resource_type}
                          </span>
                        </div>
                        <span className="text-slate-400">
                          {formatDateShort(item.created_at)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

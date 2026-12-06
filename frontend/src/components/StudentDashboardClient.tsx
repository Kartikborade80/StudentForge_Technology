"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BrandMark } from "./Navbar";
import {
  apiFetch,
  clearStoredToken,
  downloadAuthedFile,
  setStoredToken,
  uploadAuthedFileWithProgress,
} from "@/lib/api";
import {
  formatDateShort,
  formatInr,
  PROJECT_STATUS_META,
  toTelHref,
} from "@/lib/utils";
import {
  DashboardSkeleton,
  ProcessingModal,
} from "@/components/ui/LoadingStates";
import {
  Bell,
  Check,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileText,
  GitBranch,
  Globe,
  Home,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  Phone,
  Plus,
  Receipt,
  Save,
  Server,
  Sparkles,
  Trash2,
  Upload,
  User,
  Users,
  Video,
} from "lucide-react";

interface DashboardMilestone {
  id: string;
  title: string;
  description: string;
  status: string;
  due_date: string | null;
  completed_at: string | null;
  notes: string | null;
}

interface DashboardTeamMember {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role_in_team: string;
  roll_number: string | null;
  user: {
    id: string;
    user_code: string;
    password_set_at: string | null;
    is_active: boolean;
  } | null;
}

interface DashboardInvoice {
  id: string;
  invoice_number: string;
  total_inr: number;
  amount_paid_inr: number;
  balance_due_inr: number;
  status: string;
  issued_at: string;
}

interface DashboardDocument {
  id: string;
  title: string;
  doc_type: string;
  file_name: string;
  mime_type: string;
  file_size_bytes: number;
  created_at: string;
}

interface DashboardProject {
  id: string;
  order_code: string;
  student_id: string;
  title: string;
  category: string;
  academic_level: string;
  tech_stack: string;
  description: string;
  features_requested: string;
  target_deadline: string | null;
  preferred_domain: string | null;
  payment_status: string;
  status: string;
  progress_percent: number;
  github_repo_url: string | null;
  github_branch: string | null;
  live_domain_url: string | null;
  hosting_provider: string | null;
  domain_expiry_info: string | null;
  docs_url: string | null;
  demo_video_url: string | null;
  resource_notes: string | null;
  created_at: string;
  student: {
    id: string;
    user_code: string;
    full_name: string;
    email: string;
    phone: string | null;
    college: string | null;
    degree_program: string | null;
    semester: string | null;
  };
  package: {
    id: string;
    name: string;
    price_inr: number;
    duration_days: number;
    max_team_size: number;
    deliverables: string[];
  };
  developer: {
    id: string;
    name: string;
    role: string;
    specialization: string;
    email: string;
    phone: string;
    experience_years: number;
    bio: string;
    github_url: string | null;
    linkedin_url: string | null;
  } | null;
  milestones: DashboardMilestone[];
  team_members: DashboardTeamMember[];
  invoices: DashboardInvoice[];
  documents: DashboardDocument[];
}

interface DashboardNotification {
  id: string;
  title: string;
  message: string;
  type: string;
  scope: string;
  project_id: string | null;
  project_title: string | null;
  order_code: string | null;
  created_by_name: string;
  created_at: string;
  is_read: boolean;
}

interface CurrentUserDTO {
  id: string;
  user_code: string;
  email: string;
  role: string;
  full_name: string;
  phone: string | null;
  college: string | null;
  degree_program: string | null;
  semester: string | null;
}

export function StudentDashboardClient() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<CurrentUserDTO | null>(null);
  const [projects, setProjects] = useState<DashboardProject[]>([]);
  const [notifications, setNotifications] = useState<DashboardNotification[]>(
    []
  );
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Team member form
  const [showAddMember, setShowAddMember] = useState(false);
  const [memberForm, setMemberForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    role_in_team: "Co-Developer",
    roll_number: "",
  });
  const [memberSaving, setMemberSaving] = useState(false);
  const [memberMessage, setMemberMessage] = useState<{
    type: "error" | "success";
    text: string;
    setupLink?: string | null;
    userCode?: string;
  } | null>(null);

  // Document upload form
  const [docTitle, setDocTitle] = useState("");
  const [docType, setDocType] = useState("ABSTRACT");
  const [docFile, setDocFile] = useState<File | null>(null);
  const [docUploading, setDocUploading] = useState(false);
  const [docUploadPercent, setDocUploadPercent] = useState<number | null>(null);
  const [docError, setDocError] = useState("");
  const [downloadingInvoiceId, setDownloadingInvoiceId] = useState<string | null>(null);

  // Profile & password management
  const [showProfilePanel, setShowProfilePanel] = useState(false);
  const [profileForm, setProfileForm] = useState({
    full_name: "",
    phone: "",
    college: "",
    degree_program: "",
    semester: "",
  });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState("");
  const [pwForm, setPwForm] = useState({
    current_password: "",
    new_password: "",
  });
  const [pwSaving, setPwSaving] = useState(false);
  const [pwFeedback, setPwFeedback] = useState("");

  const [notifFilter, setNotifFilter] = useState<"ALL" | "UNREAD">("ALL");

  const loadDashboard = useCallback(async () => {
    try {
      const res = await apiFetch("/student/dashboard");
      if (res.status === 401 || res.status === 403) {
        clearStoredToken();
        router.push("/login");
        return;
      }
      const data = await res.json();
      if (data.user?.role === "ADMIN") {
        router.push("/admin");
        return;
      }
      setUser(data.user);
      if (data.user) {
        setProfileForm({
          full_name: data.user.full_name || "",
          phone: data.user.phone || "",
          college: data.user.college || "",
          degree_program: data.user.degree_program || "",
          semester: data.user.semester || "",
        });
      }
      setProjects(data.projects || []);
      setNotifications(data.notifications || []);
      if (data.projects?.length > 0) {
        setSelectedProjectId((prev) =>
          data.projects.some((p: DashboardProject) => p.id === prev)
            ? prev
            : data.projects[0].id
        );
      }
    } catch {
      router.push("/login");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleLogout = async () => {
    await apiFetch("/auth/logout", { method: "POST" }).catch(() => {});
    clearStoredToken();
    router.push("/login");
    router.refresh();
  };

  const copyValue = (key: string, val: string) => {
    navigator.clipboard.writeText(val);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const activeProject =
    projects.find((p) => p.id === selectedProjectId) || projects[0] || null;
  const isProjectLead =
    activeProject && user ? activeProject.student_id === user.id : false;

  const handleAddTeamMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject) return;
    setMemberSaving(true);
    setMemberMessage(null);
    try {
      const res = await apiFetch("/student/team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          project_id: activeProject.id,
          ...memberForm,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMemberMessage({
          type: "error",
          text: data.error || data.detail || "Unable to add team member.",
        });
      } else {
        setMemberMessage({
          type: "success",
          text: `${memberForm.full_name} added to your team and invited via email.`,
          setupLink: data.setup_preview?.setup_link,
          userCode: data.setup_preview?.user_code,
        });
        setMemberForm({
          full_name: "",
          email: "",
          phone: "",
          role_in_team: "Co-Developer",
          roll_number: "",
        });
        setShowAddMember(false);
        loadDashboard();
      }
    } catch {
      setMemberMessage({
        type: "error",
        text: "Network error adding team member.",
      });
    } finally {
      setMemberSaving(false);
    }
  };

  const handleRemoveTeamMember = async (memberId: string) => {
    if (!confirm("Remove this team member from the project?")) return;
    const res = await apiFetch(`/student/team/${memberId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      loadDashboard();
    }
  };

  const handleUploadDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject || !docFile) return;
    setDocUploading(true);
    setDocUploadPercent(0);
    setDocError("");
    try {
      const formData = new FormData();
      formData.append("title", docTitle.trim() || docFile.name);
      formData.append("doc_type", docType);
      formData.append("file", docFile);

      const { status, data } = await uploadAuthedFileWithProgress(
        `/projects/${activeProject.id}/documents`,
        formData,
        (pct) => setDocUploadPercent(pct)
      );
      if (status < 200 || status >= 300) {
        setDocError(
          String(data.error || data.detail || "Upload failed.")
        );
      } else {
        setDocTitle("");
        setDocFile(null);
        await loadDashboard();
      }
    } catch (err) {
      setDocError(
        err instanceof Error ? err.message : "Unable to upload file."
      );
    } finally {
      setDocUploading(false);
      setDocUploadPercent(null);
    }
  };

  const handleDownloadInvoice = async (inv: DashboardInvoice) => {
    setDownloadingInvoiceId(inv.id);
    try {
      await downloadAuthedFile(
        `/projects/invoices/${inv.id}/pdf`,
        `${inv.invoice_number}.pdf`
      );
    } finally {
      setDownloadingInvoiceId(null);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileFeedback("");
    try {
      const res = await apiFetch("/student/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profileForm),
      });
      const data = await res.json();
      if (res.ok) {
        setUser(data.user);
        setProfileFeedback("Profile updated cleanly.");
      } else {
        setProfileFeedback(data.detail || "Unable to update profile.");
      }
    } catch {
      setProfileFeedback("Network error saving profile.");
    } finally {
      setProfileSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwForm.new_password.length < 8) {
      setPwFeedback("New password must be at least 8 characters.");
      return;
    }
    setPwSaving(true);
    setPwFeedback("");
    try {
      const res = await apiFetch("/student/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pwForm),
      });
      const data = await res.json();
      if (res.ok) {
        if (data.access_token) setStoredToken(data.access_token);
        setPwForm({ current_password: "", new_password: "" });
        setPwFeedback("Password updated cleanly.");
      } else {
        setPwFeedback(data.detail || "Failed to update password.");
      }
    } catch {
      setPwFeedback("Network error updating password.");
    } finally {
      setPwSaving(false);
    }
  };

  const handleDeleteDocument = async (docId: string) => {
    if (!confirm("Remove this uploaded document?")) return;
    const res = await apiFetch(`/projects/documents/${docId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      loadDashboard();
    }
  };

  const markNotificationsRead = async (ids: string[]) => {
    if (ids.length === 0) return;
    await apiFetch("/student/notifications/read", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notification_ids: ids }),
    });
    setNotifications((prev) =>
      prev.map((n) => (ids.includes(n.id) ? { ...n, is_read: true } : n))
    );
  };

  if (loading) {
    return <DashboardSkeleton title="Loading your StudentForge Workspace..." />;
  }

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const visibleNotifications =
    notifFilter === "UNREAD"
      ? notifications.filter((n) => !n.is_read)
      : notifications;

  const statusMeta = activeProject
    ? PROJECT_STATUS_META[activeProject.status] || PROJECT_STATUS_META.SUBMITTED
    : null;

  const totalTicks = 32;
  const filledTicks = activeProject
    ? Math.round((activeProject.progress_percent / 100) * totalTicks)
    : 0;

  return (
    <div className="min-h-screen bg-[#F8F9FC] flex flex-col">
      <header className="hero-gradient text-white border-b border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Link href="/" className="flex items-center gap-2.5">
                <BrandMark />
                <span className="font-display text-lg font-bold tracking-tight">
                  StudentForge
                </span>
              </Link>
              <span className="hidden rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-violet-200 sm:inline-block">
                Student Workspace
              </span>
            </div>

            <div className="flex items-center gap-3 sm:gap-5">
              {user && (
                <div className="hidden items-center gap-2 rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-xs sm:flex">
                  <span className="text-slate-300">ID:</span>
                  <span className="font-mono font-bold text-white">
                    {user.user_code}
                  </span>
                </div>
              )}

              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-200 hover:text-white"
              >
                <Home className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Public Site</span>
              </Link>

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

          <div className="py-7 flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-t border-white/10">
            <div>
              <div className="flex flex-wrap items-center gap-2.5 text-xs text-violet-200">
                <span>Welcome back,</span>
                <span className="rounded bg-white/15 px-2 py-0.5 font-mono font-semibold text-white">
                  {user?.user_code}
                </span>
                <span className="rounded bg-emerald-500/20 px-2 py-0.5 font-semibold text-emerald-200">
                  {isProjectLead ? "Project Lead" : "Team Member"}
                </span>
              </div>
              <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight sm:text-3xl">
                {user?.full_name}
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-slate-300">
                {user?.college || "Academic Engineering Track"} •{" "}
                {user?.degree_program || "Technology Student"}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {projects.length > 1 && (
                <select
                  value={activeProject?.id || ""}
                  onChange={(e) => setSelectedProjectId(e.target.value)}
                  className="h-10 rounded-lg border border-white/20 bg-[#1B1248] px-3 text-xs font-semibold text-white focus:outline-none"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.order_code} — {p.title}
                    </option>
                  ))}
                </select>
              )}

              <button
                type="button"
                onClick={() => setShowProfilePanel((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer"
              >
                <User className="h-4 w-4" />
                {showProfilePanel ? "Hide Profile" : "Profile & Password"}
              </button>
              <Link
                href="/submit-project"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#5E24E4] px-4 py-2.5 text-xs font-semibold text-white shadow-md hover:bg-[#6E35F3]"
              >
                <Plus className="h-4 w-4" />
                New Project Request
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8 space-y-8">
        {showProfilePanel && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 card-surface grid grid-cols-1 gap-8 lg:grid-cols-2">
            <form onSubmit={handleSaveProfile} className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Update Student Profile
                </h2>
                {profileFeedback && (
                  <span className="text-xs font-semibold text-emerald-700">
                    {profileFeedback}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  placeholder="Full Name"
                  value={profileForm.full_name}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, full_name: e.target.value })
                  }
                  className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
                />
                <input
                  type="text"
                  placeholder="Phone Number"
                  value={profileForm.phone}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, phone: e.target.value })
                  }
                  className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
                />
                <input
                  type="text"
                  placeholder="College / University"
                  value={profileForm.college}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, college: e.target.value })
                  }
                  className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
                />
                <input
                  type="text"
                  placeholder="Degree / Branch"
                  value={profileForm.degree_program}
                  onChange={(e) =>
                    setProfileForm({
                      ...profileForm,
                      degree_program: e.target.value,
                    })
                  }
                  className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={profileSaving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#5E24E4] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6E35F3] disabled:opacity-60 cursor-pointer"
              >
                {profileSaving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                {profileSaving ? "Saving Profile..." : "Save Profile"}
              </button>
            </form>

            <form onSubmit={handleChangePassword} className="space-y-3 border-t pt-6 lg:border-t-0 lg:border-l lg:pl-8 lg:pt-0 border-slate-100">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Change Account Password
                </h2>
                {pwFeedback && (
                  <span className="text-xs font-semibold text-[#5E24E4]">
                    {pwFeedback}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="password"
                  required
                  placeholder="Current Password"
                  value={pwForm.current_password}
                  onChange={(e) =>
                    setPwForm({ ...pwForm, current_password: e.target.value })
                  }
                  className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  placeholder="New Password (8+ chars)"
                  value={pwForm.new_password}
                  onChange={(e) =>
                    setPwForm({ ...pwForm, new_password: e.target.value })
                  }
                  className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={pwSaving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
              >
                {pwSaving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <KeyRound className="h-3.5 w-3.5" />
                )}
                {pwSaving ? "Updating Password..." : "Update Password"}
              </button>
            </form>
          </section>
        )}
        {!activeProject ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center card-surface">
            <Sparkles className="mx-auto h-10 w-10 text-[#5E24E4]" />
            <h2 className="mt-4 font-display text-xl font-bold text-slate-900">
              No Projects Linked Yet
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Submit a new project request or ask your team lead to add your email to their project team.
            </p>
            <Link
              href="/submit-project"
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#5E24E4] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#6E35F3]"
            >
              Start a Project
            </Link>
          </div>
        ) : (
          <>
            {/* Top Project Progress Hero Card */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 card-surface">
              <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
                <div className="lg:col-span-8 space-y-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-xs font-bold text-[#5E24E4] bg-violet-50 border border-violet-200 rounded-md px-2.5 py-1">
                      {activeProject.order_code}
                    </span>
                    {statusMeta && (
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${statusMeta.colorClass}`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${statusMeta.dotClass}`}
                        />
                        {statusMeta.label}
                      </span>
                    )}
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                      {activeProject.package.name}
                    </span>
                  </div>

                  <h2 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
                    {activeProject.title}
                  </h2>

                  <p className="text-sm text-slate-600 leading-relaxed">
                    {activeProject.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-slate-500">
                    <span>
                      <strong className="text-slate-700">Category:</strong>{" "}
                      {activeProject.category}
                    </span>
                    <span>
                      <strong className="text-slate-700">Stack:</strong>{" "}
                      {activeProject.tech_stack}
                    </span>
                    <span>
                      <strong className="text-slate-700">Deadline:</strong>{" "}
                      {activeProject.target_deadline || "Per package schedule"}
                    </span>
                    <span>
                      <strong className="text-slate-700">Billing:</strong>{" "}
                      {activeProject.payment_status}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col items-center justify-center rounded-2xl bg-[#F8F9FC] p-5 border border-slate-100 lg:col-span-4">
                  <svg
                    viewBox="0 0 200 120"
                    className="h-32 w-48 overflow-visible"
                    aria-label="Project Completion Progress"
                  >
                    {Array.from({ length: totalTicks }).map((_, idx) => {
                      const angleDeg = -195 + (idx / (totalTicks - 1)) * 210;
                      const rad = (angleDeg * Math.PI) / 180;
                      const cx = 100;
                      const cy = 94;
                      const r1 = 62;
                      const r2 = 76;
                      const x1 = cx + r1 * Math.cos(rad);
                      const y1 = cy + r1 * Math.sin(rad);
                      const x2 = cx + r2 * Math.cos(rad);
                      const y2 = cy + r2 * Math.sin(rad);
                      let stroke = "#E2E8F0";
                      if (idx < filledTicks) {
                        stroke =
                          activeProject.progress_percent >= 80
                            ? "#10B981"
                            : "#5E24E4";
                      }
                      return (
                        <line
                          key={idx}
                          x1={x1}
                          y1={y1}
                          x2={x2}
                          y2={y2}
                          stroke={stroke}
                          strokeWidth="3.5"
                          strokeLinecap="round"
                        />
                      );
                    })}
                    <text
                      x="100"
                      y="82"
                      textAnchor="middle"
                      className="fill-slate-900 font-display text-[30px] font-extrabold"
                    >
                      {activeProject.progress_percent}%
                    </text>
                    <text
                      x="100"
                      y="102"
                      textAnchor="middle"
                      className="fill-slate-500 text-[11px] font-semibold"
                    >
                      Build Completion
                    </text>
                  </svg>
                </div>
              </div>
            </section>

            {/* Main 2-Column Workspace Grid */}
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="space-y-8 lg:col-span-7">
                {/* Development Progress Milestones */}
                <section className="rounded-2xl border border-slate-200 bg-white p-6 card-surface">
                  <div className="flex items-center justify-between mb-5">
                    <h3 className="font-display text-lg font-bold text-slate-900">
                      Development Progress &amp; Milestones
                    </h3>
                    <span className="text-xs font-semibold text-slate-500">
                      {
                        activeProject.milestones.filter(
                          (m) => m.status === "COMPLETED"
                        ).length
                      }{" "}
                      / {activeProject.milestones.length} completed
                    </span>
                  </div>

                  <div className="space-y-4">
                    {activeProject.milestones.map((ms, index) => {
                      const done = ms.status === "COMPLETED";
                      const active = ms.status === "IN_PROGRESS";
                      return (
                        <div
                          key={ms.id}
                          className={`rounded-xl border p-4 transition-colors ${
                            done
                              ? "border-emerald-200/80 bg-emerald-50/40"
                              : active
                              ? "border-violet-300 bg-violet-50/40"
                              : "border-slate-200 bg-white"
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="flex items-start gap-3">
                              <div
                                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                                  done
                                    ? "bg-emerald-600 text-white"
                                    : active
                                    ? "bg-[#5E24E4] text-white"
                                    : "bg-slate-200 text-slate-600"
                                }`}
                              >
                                {done ? (
                                  <Check className="h-3.5 w-3.5" />
                                ) : (
                                  index + 1
                                )}
                              </div>
                              <div>
                                <h4 className="font-display text-sm font-bold text-slate-900">
                                  {ms.title}
                                </h4>
                                <p className="mt-0.5 text-xs text-slate-600">
                                  {ms.description}
                                </p>
                                {ms.notes && (
                                  <p className="mt-1.5 rounded bg-white/80 px-2.5 py-1 text-[11px] font-medium text-slate-700 border border-slate-200/60">
                                    Note: {ms.notes}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="text-right">
                              <span
                                className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                                  done
                                    ? "bg-emerald-100 text-emerald-700"
                                    : active
                                    ? "bg-violet-100 text-[#5E24E4]"
                                    : "bg-slate-100 text-slate-600"
                                }`}
                              >
                                {ms.status.replace("_", " ")}
                              </span>
                              {ms.due_date && (
                                <div className="mt-1 flex items-center justify-end gap-1 text-[11px] text-slate-400">
                                  <Clock className="h-3 w-3" />
                                  {ms.due_date}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Project Documents & File Vault */}
                <section className="rounded-2xl border border-slate-200 bg-white p-6 card-surface space-y-4">
                  <div>
                    <h3 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                      <FileText className="h-5 w-5 text-[#5E24E4]" />
                      Project Documents &amp; Deliverables Vault
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Upload abstracts, synopses, or reference files and download reports shared by our engineers.
                    </p>
                  </div>

                  {docError && (
                    <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                      {docError}
                    </div>
                  )}

                  <form
                    onSubmit={handleUploadDocument}
                    className="grid grid-cols-1 gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-12"
                  >
                    <input
                      type="text"
                      placeholder="Document Title (e.g. Final Synopsis)"
                      value={docTitle}
                      onChange={(e) => setDocTitle(e.target.value)}
                      className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs sm:col-span-4"
                    />
                    <select
                      value={docType}
                      onChange={(e) => setDocType(e.target.value)}
                      className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs sm:col-span-3"
                    >
                      <option value="ABSTRACT">Abstract</option>
                      <option value="SYNOPSIS">Synopsis</option>
                      <option value="REPORT">Project Report</option>
                      <option value="PPT">Presentation PPT</option>
                      <option value="DIAGRAM">UML/ER Diagram</option>
                      <option value="OTHER">Other File</option>
                    </select>
                    <input
                      type="file"
                      required
                      onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                      className="text-xs text-slate-600 file:mr-2 file:rounded-md file:border-0 file:bg-violet-100 file:px-2.5 file:py-1.5 file:text-xs file:font-semibold file:text-[#5E24E4] sm:col-span-3"
                    />
                    <button
                      type="submit"
                      disabled={docUploading || !docFile}
                      className="inline-flex h-9 items-center justify-center gap-1 rounded-lg bg-[#5E24E4] px-3 text-xs font-semibold text-white hover:bg-[#6E35F3] disabled:opacity-50 sm:col-span-2 cursor-pointer"
                    >
                      {docUploading ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          {docUploadPercent !== null ? `${docUploadPercent}%` : "Uploading..."}
                        </>
                      ) : (
                        <>
                          <Upload className="h-3.5 w-3.5" />
                          Upload
                        </>
                      )}
                    </button>
                    {docUploading && docUploadPercent !== null && (
                      <div className="sm:col-span-12 space-y-1">
                        <div className="flex justify-between text-[11px] font-medium text-[#5E24E4]">
                          <span>Uploading your documents...</span>
                          <span>{docUploadPercent}%</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                          <div
                            className="h-full bg-[#5E24E4] transition-all duration-150"
                            style={{ width: `${docUploadPercent}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </form>

                  {activeProject.documents.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-5 text-center text-xs text-slate-500">
                      No uploaded documents yet. Upload your abstract or requirements file above.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {activeProject.documents.map((doc) => (
                        <div
                          key={doc.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 text-xs"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="rounded bg-violet-50 px-2 py-0.5 text-[10px] font-bold text-[#5E24E4]">
                                {doc.doc_type}
                              </span>
                              <span className="font-semibold text-slate-900">
                                {doc.title}
                              </span>
                            </div>
                            <div className="mt-1 text-[11px] text-slate-500">
                              {doc.file_name} •{" "}
                              {Math.max(1, Math.round(doc.file_size_bytes / 1024))}{" "}
                              KB • {formatDateShort(doc.created_at)}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                downloadAuthedFile(
                                  `/projects/documents/${doc.id}/download`,
                                  doc.file_name
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:border-violet-300 hover:text-[#5E24E4] cursor-pointer"
                            >
                              <Download className="h-3.5 w-3.5" />
                              Download
                            </button>
                            {isProjectLead && (
                              <button
                                type="button"
                                onClick={() => handleDeleteDocument(doc.id)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                                title="Delete file"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Team Members Management */}
                <section className="rounded-2xl border border-slate-200 bg-white p-6 card-surface">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <div>
                      <h3 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                        <Users className="h-5 w-5 text-[#5E24E4]" />
                        Project Team Members
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Capacity: {activeProject.team_members.length + 1} /{" "}
                        {activeProject.package.max_team_size} members (all teammates share notifications)
                      </p>
                    </div>

                    {isProjectLead &&
                      activeProject.team_members.length + 1 <
                        activeProject.package.max_team_size && (
                        <button
                          type="button"
                          onClick={() => setShowAddMember((v) => !v)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#5E24E4] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#6E35F3] cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add Teammate
                        </button>
                      )}
                  </div>

                  {memberMessage && (
                    <div
                      className={`mb-4 rounded-xl border p-3.5 text-xs ${
                        memberMessage.type === "error"
                          ? "border-rose-200 bg-rose-50 text-rose-700"
                          : "border-emerald-200 bg-emerald-50 text-emerald-800"
                      }`}
                    >
                      <p className="font-medium">{memberMessage.text}</p>
                      {memberMessage.setupLink && (
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <span className="font-mono font-bold">
                            ID: {memberMessage.userCode}
                          </span>
                          <Link
                            href={memberMessage.setupLink.replace(
                              /^https?:\/\/[^/]+/,
                              ""
                            )}
                            className="inline-flex items-center gap-1 rounded bg-[#5E24E4] px-2.5 py-1 text-[11px] font-semibold text-white"
                          >
                            Open Password Setup Link
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        </div>
                      )}
                    </div>
                  )}

                  {showAddMember && isProjectLead && (
                    <form
                      onSubmit={handleAddTeamMember}
                      className="mb-5 rounded-xl border border-violet-200 bg-violet-50/50 p-4 space-y-3"
                    >
                      <div className="text-xs font-bold text-slate-800">
                        Invite New Team Member
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <input
                          type="text"
                          required
                          placeholder="Full Name *"
                          value={memberForm.full_name}
                          onChange={(e) =>
                            setMemberForm({
                              ...memberForm,
                              full_name: e.target.value,
                            })
                          }
                          className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm"
                        />
                        <input
                          type="email"
                          required
                          placeholder="Email Address *"
                          value={memberForm.email}
                          onChange={(e) =>
                            setMemberForm({
                              ...memberForm,
                              email: e.target.value,
                            })
                          }
                          className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm"
                        />
                        <input
                          type="text"
                          placeholder="Role in Team"
                          value={memberForm.role_in_team}
                          onChange={(e) =>
                            setMemberForm({
                              ...memberForm,
                              role_in_team: e.target.value,
                            })
                          }
                          className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm"
                        />
                        <input
                          type="text"
                          placeholder="Phone (Optional)"
                          value={memberForm.phone}
                          onChange={(e) =>
                            setMemberForm({
                              ...memberForm,
                              phone: e.target.value,
                            })
                          }
                          className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm"
                        />
                      </div>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setShowAddMember(false)}
                          className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={memberSaving}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#5E24E4] px-4 py-1.5 text-xs font-semibold text-white cursor-pointer"
                        >
                          {memberSaving && (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          )}
                          Send Team Invite
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-violet-200/80 bg-violet-50/40 p-3.5">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm text-slate-900">
                            {activeProject.student.full_name}
                          </span>
                          <span className="rounded bg-[#5E24E4] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                            Team Lead
                          </span>
                        </div>
                        <div className="mt-1 text-xs text-slate-600">
                          {activeProject.student.email} •{" "}
                          <span className="font-mono text-[#5E24E4]">
                            {activeProject.student.user_code}
                          </span>
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-emerald-700">
                        Account Active
                      </span>
                    </div>

                    {activeProject.team_members.map((tm) => (
                      <div
                        key={tm.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-sm text-slate-900">
                              {tm.full_name}
                            </span>
                            <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                              {tm.role_in_team}
                            </span>
                          </div>
                          <div className="mt-1 text-xs text-slate-500">
                            {tm.email}
                            {tm.phone ? ` • ${tm.phone}` : ""}
                            {tm.user?.user_code && (
                              <>
                                {" "}
                                •{" "}
                                <span className="font-mono font-semibold text-violet-700">
                                  {tm.user.user_code}
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                              tm.user?.password_set_at
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : "bg-amber-50 text-amber-700 border border-amber-200"
                            }`}
                          >
                            {tm.user?.password_set_at
                              ? "Dashboard Active"
                              : "Setup Pending"}
                          </span>
                          {isProjectLead && (
                            <button
                              type="button"
                              onClick={() => handleRemoveTeamMember(tm.id)}
                              className="text-slate-400 hover:text-rose-600 cursor-pointer"
                              title="Remove teammate"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              {/* Right 5 Columns: Technical Resources, Invoices, Developer, Notifications */}
              <div className="space-y-8 lg:col-span-5">
                {/* GitHub, Domain & Resources */}
                <section className="rounded-2xl border border-slate-200 bg-white p-6 card-surface space-y-4">
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    Project Repositories, Domain &amp; Resources
                  </h3>

                  <div className="space-y-3">
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                        <span className="inline-flex items-center gap-1.5 text-slate-800">
                          <GitBranch className="h-4 w-4 text-[#5E24E4]" />
                          GitHub Repository ({activeProject.github_branch || "main"})
                        </span>
                        {activeProject.github_repo_url && (
                          <button
                            type="button"
                            onClick={() =>
                              copyValue("repo", activeProject.github_repo_url!)
                            }
                            className="inline-flex items-center gap-1 text-[#5E24E4] hover:underline cursor-pointer"
                          >
                            {copiedKey === "repo" ? (
                              <>
                                <Check className="h-3 w-3" /> Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" /> Copy
                              </>
                            )}
                          </button>
                        )}
                      </div>
                      {activeProject.github_repo_url ? (
                        <a
                          href={activeProject.github_repo_url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1.5 flex items-center justify-between gap-2 font-mono text-xs text-[#5E24E4] hover:underline break-all"
                        >
                          <span>{activeProject.github_repo_url}</span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                        </a>
                      ) : (
                        <p className="mt-1 text-xs text-slate-500">
                          Repository provisioning pending developer assignment.
                        </p>
                      )}
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                        <Globe className="h-4 w-4 text-[#5E24E4]" />
                        Domain &amp; Live Deployment
                      </div>
                      {activeProject.live_domain_url ? (
                        <a
                          href={activeProject.live_domain_url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1.5 flex items-center justify-between gap-2 font-mono text-xs text-emerald-700 hover:underline break-all"
                        >
                          <span>{activeProject.live_domain_url}</span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                        </a>
                      ) : (
                        <p className="mt-1 text-xs text-slate-500">
                          Requested domain:{" "}
                          {activeProject.preferred_domain || "To be configured"}
                        </p>
                      )}
                      {(activeProject.hosting_provider ||
                        activeProject.domain_expiry_info) && (
                        <div className="mt-2 flex items-start gap-1.5 text-[11px] text-slate-600">
                          <Server className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                          <span>
                            {[
                              activeProject.hosting_provider,
                              activeProject.domain_expiry_info,
                            ]
                              .filter(Boolean)
                              .join(" • ")}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                          <FileText className="h-4 w-4 text-[#5E24E4]" />
                          External Docs Link
                        </div>
                        {activeProject.docs_url ? (
                          <a
                            href={activeProject.docs_url}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#5E24E4] hover:underline"
                          >
                            Open Docs Link
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : (
                          <p className="mt-1 text-[11px] text-slate-500">
                            Will be added in QA stage
                          </p>
                        )}
                      </div>

                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                          <Video className="h-4 w-4 text-[#5E24E4]" />
                          Demo Walkthrough
                        </div>
                        {activeProject.demo_video_url ? (
                          <a
                            href={activeProject.demo_video_url}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#5E24E4] hover:underline"
                          >
                            Watch Recording
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : (
                          <p className="mt-1 text-[11px] text-slate-500">
                            Shared after sprint build
                          </p>
                        )}
                      </div>
                    </div>

                    {activeProject.resource_notes && (
                      <div className="rounded-xl border border-amber-200/70 bg-amber-50/60 p-3.5 text-xs text-slate-700 leading-relaxed">
                        <div className="font-semibold text-amber-900 mb-1">
                          Developer Resource &amp; Setup Notes
                        </div>
                        {activeProject.resource_notes}
                      </div>
                    )}
                  </div>
                </section>

                {/* Invoices & Billing Receipts */}
                {activeProject.invoices.length > 0 && (
                  <section className="rounded-2xl border border-slate-200 bg-white p-6 card-surface space-y-3">
                    <h3 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                      <Receipt className="h-5 w-5 text-[#5E24E4]" />
                      Invoices &amp; Receipts
                    </h3>
                    {activeProject.invoices.map((inv) => (
                      <div
                        key={inv.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs"
                      >
                        <div>
                          <div className="font-mono font-bold text-slate-900">
                            {inv.invoice_number}
                          </div>
                          <div className="text-slate-500 mt-0.5">
                            Paid {formatInr(inv.amount_paid_inr)} /{" "}
                            {formatInr(inv.total_inr)} • {inv.status}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={downloadingInvoiceId === inv.id}
                          onClick={() => handleDownloadInvoice(inv)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#5E24E4] px-3 py-1.5 font-semibold text-white hover:bg-[#6E35F3] disabled:opacity-60 cursor-pointer"
                        >
                          {downloadingInvoiceId === inv.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Download className="h-3.5 w-3.5" />
                          )}
                          {downloadingInvoiceId === inv.id
                            ? "Generating your invoice..."
                            : "Download PDF"}
                        </button>
                      </div>
                    ))}
                  </section>
                )}

                {/* Assigned Developer Card */}
                <section className="rounded-2xl border border-slate-200 bg-white p-6 card-surface">
                  <h3 className="font-display text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                    <User className="h-5 w-5 text-[#5E24E4]" />
                    Assigned Lead Developer
                  </h3>

                  {activeProject.developer ? (
                    <div className="space-y-4">
                      <div className="flex items-center gap-3.5">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#23125E] to-[#5E24E4] font-display text-base font-bold text-white">
                          {activeProject.developer.name
                            .split(" ")
                            .map((w) => w[0])
                            .slice(0, 2)
                            .join("")}
                        </div>
                        <div>
                          <div className="font-display text-base font-bold text-slate-900">
                            {activeProject.developer.name}
                          </div>
                          <div className="text-xs font-medium text-[#5E24E4]">
                            {activeProject.developer.role}
                          </div>
                        </div>
                      </div>

                      <p className="text-xs leading-relaxed text-slate-600">
                        {activeProject.developer.bio}
                      </p>

                      <div className="rounded-xl bg-slate-50 p-3.5 text-xs space-y-2 border border-slate-100">
                        <div className="flex items-center gap-2 text-slate-800">
                          <Mail className="h-3.5 w-3.5 text-[#5E24E4]" />
                          <a
                            href={`mailto:${activeProject.developer.email}`}
                            className="font-medium hover:underline"
                          >
                            {activeProject.developer.email}
                          </a>
                        </div>
                        <div className="flex items-center gap-2 text-slate-800">
                          <Phone className="h-3.5 w-3.5 text-[#5E24E4]" />
                          <a
                            href={toTelHref(activeProject.developer.phone)}
                            className="font-medium hover:underline"
                          >
                            {activeProject.developer.phone}
                          </a>
                        </div>
                        <div className="text-[11px] text-slate-500 pt-1">
                          Stack: {activeProject.developer.specialization}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-5 text-xs text-slate-600">
                      An engineering mentor is currently being matched to your project stack and will appear here with email and phone details.
                    </div>
                  )}
                </section>

                {/* Notifications Feed */}
                <section className="rounded-2xl border border-slate-200 bg-white p-6 card-surface">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <div className="flex items-center gap-2">
                      <Bell className="h-5 w-5 text-[#5E24E4]" />
                      <h3 className="font-display text-lg font-bold text-slate-900">
                        Updates &amp; Announcements
                      </h3>
                      {unreadCount > 0 && (
                        <span className="rounded-full bg-[#5E24E4] px-2 py-0.5 text-[10px] font-bold text-white">
                          {unreadCount} new
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() =>
                          setNotifFilter((f) =>
                            f === "ALL" ? "UNREAD" : "ALL"
                          )
                        }
                        className="rounded-md border border-slate-200 px-2.5 py-1 font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                      >
                        {notifFilter === "ALL" ? "Unread Only" : "Show All"}
                      </button>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            markNotificationsRead(
                              notifications
                                .filter((n) => !n.is_read)
                                .map((n) => n.id)
                            )
                          }
                          className="font-semibold text-[#5E24E4] hover:underline cursor-pointer"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                  </div>

                  {visibleNotifications.length === 0 ? (
                    <div className="rounded-xl bg-slate-50 p-6 text-center text-xs text-slate-500">
                      No {notifFilter === "UNREAD" ? "unread " : ""}notifications yet.
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                      {visibleNotifications.map((notif) => (
                        <div
                          key={notif.id}
                          onClick={() => {
                            if (!notif.is_read) markNotificationsRead([notif.id]);
                          }}
                          className={`rounded-xl border p-3.5 transition-colors cursor-pointer ${
                            notif.is_read
                              ? "border-slate-200 bg-white"
                              : "border-violet-300 bg-violet-50/60"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                                notif.scope === "GLOBAL"
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-violet-100 text-violet-800"
                              }`}
                            >
                              {notif.scope === "GLOBAL"
                                ? "Announcement"
                                : notif.type}
                            </span>
                            <span className="text-[11px] text-slate-400">
                              {formatDateShort(notif.created_at)}
                            </span>
                          </div>

                          <h4 className="mt-2 font-display text-sm font-bold text-slate-900 flex items-center gap-1.5">
                            {!notif.is_read && (
                              <span className="h-2 w-2 rounded-full bg-[#5E24E4] shrink-0" />
                            )}
                            {notif.title}
                          </h4>
                          <p className="mt-1 text-xs leading-relaxed text-slate-600">
                            {notif.message}
                          </p>
                          <div className="mt-2 text-[11px] font-medium text-slate-400">
                            From: {notif.created_by_name}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </div>
          </>
        )}
      </main>
      <ProcessingModal
        open={Boolean(downloadingInvoiceId)}
        title="Generating your invoice..."
        message="Preparing your official StudentForge Technology PDF invoice."
      />
    </div>
  );
}

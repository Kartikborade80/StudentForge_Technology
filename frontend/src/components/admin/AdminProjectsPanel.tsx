"use client";

import { useState } from "react";
import { apiFetch, downloadAuthedFile } from "@/lib/api";
import { formatDateShort, formatInr, PROJECT_STATUS_META } from "@/lib/utils";
import {
  CheckCircle2,
  ChevronRight,
  Download,
  FileText,
  FolderGit2,
  Globe,
  Loader2,
  Plus,
  Receipt,
  Save,
  Search,
  Trash2,
  Upload,
  Users,
} from "lucide-react";

export interface AdminProject {
  id: string;
  order_code: string;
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
  };
  package: {
    id: string;
    name: string;
    price_inr: number;
    max_team_size: number;
  };
  developer: { id: string; name: string; role: string } | null;
  milestones: Array<{
    id: string;
    title: string;
    description: string;
    status: string;
    due_date: string | null;
    notes: string | null;
  }>;
  team_members: Array<{
    id: string;
    full_name: string;
    email: string;
    phone: string | null;
    role_in_team: string;
    roll_number: string | null;
    user: { user_code: string; password_set_at: string | null } | null;
  }>;
  invoices: Array<{
    id: string;
    invoice_number: string;
    total_inr: number;
    amount_paid_inr: number;
    status: string;
  }>;
  documents: Array<{
    id: string;
    title: string;
    doc_type: string;
    file_name: string;
    file_size_bytes: number;
    created_at: string;
  }>;
}

export interface AdminDeveloper {
  id: string;
  name: string;
  role: string;
  specialization: string;
  email: string;
  phone: string;
  experience_years: number;
  bio: string;
  is_active: boolean;
}

export function AdminProjectsPanel({
  projects,
  developers,
  onRefresh,
}: {
  projects: AdminProject[];
  developers: AdminDeveloper[];
  onRefresh: () => Promise<void>;
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedId, setSelectedId] = useState<string>(projects[0]?.id || "");
  const [saving, setSaving] = useState(false);
  const [deciding, setDeciding] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("");

  const activeProject =
    projects.find((p) => p.id === selectedId) || projects[0] || null;

  const [editState, setEditState] = useState<{
    projectId: string;
    status: string;
    progress_percent: number;
    developer_id: string;
    payment_status: string;
    github_repo_url: string;
    github_branch: string;
    live_domain_url: string;
    hosting_provider: string;
    domain_expiry_info: string;
    docs_url: string;
    demo_video_url: string;
    resource_notes: string;
    target_deadline: string;
    notify_team: boolean;
  } | null>(null);

  const [newMilestone, setNewMilestone] = useState({
    title: "",
    description: "",
    due_date: "",
    status: "PENDING",
  });

  const [newTeamMember, setNewTeamMember] = useState({
    full_name: "",
    email: "",
    phone: "",
    role_in_team: "Co-Developer",
  });

  const [docTitle, setDocTitle] = useState("");
  const [docType, setDocType] = useState("REPORT");
  const [docFile, setDocFile] = useState<File | null>(null);

  const selectProject = (p: AdminProject) => {
    setSelectedId(p.id);
    setFeedback("");
    setEditState({
      projectId: p.id,
      status: p.status,
      progress_percent: p.progress_percent,
      developer_id: p.developer?.id || "",
      payment_status: p.payment_status,
      github_repo_url: p.github_repo_url || "",
      github_branch: p.github_branch || "main",
      live_domain_url: p.live_domain_url || "",
      hosting_provider: p.hosting_provider || "",
      domain_expiry_info: p.domain_expiry_info || "",
      docs_url: p.docs_url || "",
      demo_video_url: p.demo_video_url || "",
      resource_notes: p.resource_notes || "",
      target_deadline: p.target_deadline || "",
      notify_team: false,
    });
  };

  const form =
    editState && activeProject && editState.projectId === activeProject.id
      ? editState
      : activeProject
      ? {
          projectId: activeProject.id,
          status: activeProject.status,
          progress_percent: activeProject.progress_percent,
          developer_id: activeProject.developer?.id || "",
          payment_status: activeProject.payment_status,
          github_repo_url: activeProject.github_repo_url || "",
          github_branch: activeProject.github_branch || "main",
          live_domain_url: activeProject.live_domain_url || "",
          hosting_provider: activeProject.hosting_provider || "",
          domain_expiry_info: activeProject.domain_expiry_info || "",
          docs_url: activeProject.docs_url || "",
          demo_video_url: activeProject.demo_video_url || "",
          resource_notes: activeProject.resource_notes || "",
          target_deadline: activeProject.target_deadline || "",
          notify_team: false,
        }
      : null;

  const filtered = projects.filter((p) => {
    if (statusFilter !== "ALL" && p.status !== statusFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.title.toLowerCase().includes(q) ||
      p.order_code.toLowerCase().includes(q) ||
      p.student.full_name.toLowerCase().includes(q) ||
      p.student.user_code.toLowerCase().includes(q)
    );
  });

  const saveProjectChanges = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    setFeedback("");
    try {
      const res = await apiFetch(`/admin/projects/${form.projectId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        setFeedback("Project details, resources & progress saved.");
        await onRefresh();
      } else {
        const d = await res.json();
        setFeedback(d.error || d.detail || "Save failed.");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleProjectDecision = async (decision: "APPROVED" | "REJECTED") => {
    if (!activeProject) return;
    setDeciding(decision);
    setFeedback("");
    try {
      const reason =
        decision === "APPROVED"
          ? "Project request approved and cleared for architecture kickoff."
          : "Project request requires revision or cannot proceed under current criteria.";
      const res = await apiFetch(`/admin/projects/${activeProject.id}/decision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, reason }),
      });
      const data = await res.json();
      if (res.ok) {
        setFeedback(
          `Project marked ${decision} (email: ${data.email_status || "logged"}).`
        );
        await onRefresh();
      } else {
        setFeedback(data.detail || "Decision failed.");
      }
    } finally {
      setDeciding(null);
    }
  };

  const handleMilestoneStatus = async (
    milestoneId: string,
    nextStatus: string
  ) => {
    await apiFetch(`/admin/milestones/${milestoneId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    await onRefresh();
  };

  const handleDeleteMilestone = async (milestoneId: string) => {
    await apiFetch(`/admin/milestones/${milestoneId}`, { method: "DELETE" });
    await onRefresh();
  };

  const handleAddMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject || !newMilestone.title.trim()) return;
    await apiFetch(`/admin/projects/${activeProject.id}/milestones`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newMilestone),
    });
    setNewMilestone({
      title: "",
      description: "",
      due_date: "",
      status: "PENDING",
    });
    await onRefresh();
  };

  const handleAdminAddTeamMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject) return;
    const res = await apiFetch("/student/team", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        project_id: activeProject.id,
        ...newTeamMember,
      }),
    });
    if (res.ok) {
      setNewTeamMember({
        full_name: "",
        email: "",
        phone: "",
        role_in_team: "Co-Developer",
      });
      await onRefresh();
    } else {
      const d = await res.json();
      setFeedback(d.error || d.detail || "Unable to add team member.");
    }
  };

  const handleRemoveTeamMember = async (memberId: string) => {
    await apiFetch(`/student/team/${memberId}`, { method: "DELETE" });
    await onRefresh();
  };

  const handleAdminUploadDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject || !docFile) return;
    const fd = new FormData();
    fd.append("title", docTitle.trim() || docFile.name);
    fd.append("doc_type", docType);
    fd.append("file", docFile);
    const res = await apiFetch(`/projects/${activeProject.id}/documents`, {
      method: "POST",
      body: fd,
    });
    if (res.ok) {
      setDocTitle("");
      setDocFile(null);
      await onRefresh();
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 card-surface lg:col-span-4 space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order, title, student..."
            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs focus:border-[#5E24E4] focus:bg-white focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700"
        >
          <option value="ALL">All Request Statuses ({projects.length})</option>
          {Object.entries(PROJECT_STATUS_META).map(([k, v]) => (
            <option key={k} value={k}>
              {v.label}
            </option>
          ))}
        </select>

        <div className="space-y-2 max-h-[720px] overflow-y-auto pr-1">
          {filtered.map((proj) => {
            const active = activeProject?.id === proj.id;
            const meta =
              PROJECT_STATUS_META[proj.status] || PROJECT_STATUS_META.SUBMITTED;
            return (
              <button
                type="button"
                key={proj.id}
                onClick={() => selectProject(proj)}
                className={`w-full text-left rounded-xl border p-3.5 transition-all cursor-pointer ${
                  active
                    ? "border-[#5E24E4] bg-violet-50/70 ring-1 ring-[#5E24E4]/30"
                    : "border-slate-200 bg-white hover:border-violet-200"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold text-[#5E24E4]">
                    {proj.order_code}
                  </span>
                  <span className="text-[11px] font-bold text-slate-700">
                    {proj.progress_percent}%
                  </span>
                </div>
                <div className="mt-1 font-display text-sm font-bold text-slate-900 line-clamp-1">
                  {proj.title}
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                  <span className="truncate">{proj.student.full_name}</span>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${meta.colorClass}`}
                  >
                    {meta.label}
                  </span>
                  <span className="text-[10px] font-medium text-slate-400">
                    {proj.package.name}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="lg:col-span-8 space-y-6">
        {!activeProject || !form ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
            Select a project request on the left to manage progress, developer assignment, GitHub/domain resources, invoices, documents, milestones, and team members.
          </div>
        ) : (
          <>
            <div className="rounded-2xl border border-slate-200 bg-white p-6 card-surface">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-bold text-[#5E24E4] bg-violet-50 px-2 py-0.5 rounded">
                      {activeProject.order_code}
                    </span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                      {activeProject.package.name} ({formatInr(activeProject.package.price_inr)})
                    </span>
                  </div>
                  <h2 className="mt-2 font-display text-xl font-bold text-slate-900">
                    {activeProject.title}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Lead: <strong>{activeProject.student.full_name}</strong> (
                    {activeProject.student.user_code}) •{" "}
                    {activeProject.student.email} •{" "}
                    {activeProject.student.phone} •{" "}
                    {activeProject.student.college}
                  </p>
                </div>

                {activeProject.invoices.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      downloadAuthedFile(
                        `/projects/invoices/${activeProject.invoices[0].id}/pdf`,
                        `${activeProject.invoices[0].invoice_number}.pdf`
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-violet-200 bg-violet-50 px-3 py-1.5 text-xs font-semibold text-[#5E24E4] hover:bg-violet-100 cursor-pointer"
                  >
                    <Receipt className="h-3.5 w-3.5" />
                    Invoice PDF ({activeProject.invoices[0].invoice_number})
                  </button>
                )}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  disabled={deciding !== null}
                  onClick={() => handleProjectDecision("APPROVED")}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                >
                  {deciding === "APPROVED" && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  {deciding === "APPROVED"
                    ? "Approving & Notifying..."
                    : "Approve Request & Notify"}
                </button>
                <button
                  type="button"
                  disabled={deciding !== null}
                  onClick={() => handleProjectDecision("REJECTED")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60 cursor-pointer"
                >
                  {deciding === "REJECTED" && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  {deciding === "REJECTED"
                    ? "Updating & Notifying..."
                    : "Reject Request & Notify"}
                </button>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 text-xs text-slate-700 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100">
                  <div className="font-bold text-slate-800 mb-1">
                    Description &amp; Requirements
                  </div>
                  <p className="leading-relaxed whitespace-pre-line">
                    {activeProject.description}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100">
                  <div className="font-bold text-slate-800 mb-1">
                    Requested Features &amp; Tech Stack
                  </div>
                  <p className="font-medium text-[#5E24E4] mb-1">
                    {activeProject.tech_stack}
                  </p>
                  <p className="leading-relaxed whitespace-pre-line">
                    {activeProject.features_requested}
                  </p>
                </div>
              </div>
            </div>

            <form
              onSubmit={saveProjectChanges}
              className="rounded-2xl border border-slate-200 bg-white p-6 card-surface space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Progress, Assigned Developer &amp; Live Resources
                </h3>
                {feedback && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {feedback}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Project Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setEditState({ ...form, status: e.target.value })
                    }
                    className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
                  >
                    {Object.entries(PROJECT_STATUS_META).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Progress Percentage ({form.progress_percent}%)
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={form.progress_percent}
                    onChange={(e) =>
                      setEditState({
                        ...form,
                        progress_percent: Number(e.target.value),
                      })
                    }
                    className="w-full accent-[#5E24E4] mt-2"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Assign Developer
                  </label>
                  <select
                    value={form.developer_id}
                    onChange={(e) =>
                      setEditState({ ...form, developer_id: e.target.value })
                    }
                    className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
                  >
                    <option value="">-- Unassigned --</option>
                    {developers.map((dev) => (
                      <option key={dev.id} value={dev.id}>
                        {dev.name} ({dev.role})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Payment Status
                  </label>
                  <select
                    value={form.payment_status}
                    onChange={(e) =>
                      setEditState({ ...form, payment_status: e.target.value })
                    }
                    className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
                  >
                    <option value="PAID">PAID</option>
                    <option value="PARTIAL">PARTIAL (50% Deposit)</option>
                    <option value="PENDING">PENDING</option>
                  </select>
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    <FolderGit2 className="h-3.5 w-3.5 text-[#5E24E4]" />
                    GitHub Repository URL
                  </label>
                  <input
                    type="text"
                    value={form.github_repo_url}
                    onChange={(e) =>
                      setEditState({ ...form, github_repo_url: e.target.value })
                    }
                    placeholder="https://github.com/studentforge-client/..."
                    className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    GitHub Branch &amp; Target Deadline
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={form.github_branch}
                      onChange={(e) =>
                        setEditState({ ...form, github_branch: e.target.value })
                      }
                      placeholder="main"
                      className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-mono"
                    />
                    <input
                      type="date"
                      value={form.target_deadline}
                      onChange={(e) =>
                        setEditState({ ...form, target_deadline: e.target.value })
                      }
                      className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    <Globe className="h-3.5 w-3.5 text-[#5E24E4]" />
                    Live Domain / Preview URL
                  </label>
                  <input
                    type="text"
                    value={form.live_domain_url}
                    onChange={(e) =>
                      setEditState({ ...form, live_domain_url: e.target.value })
                    }
                    placeholder="https://project.studentforgetech.com"
                    className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Hosting &amp; Domain SSL Info
                  </label>
                  <input
                    type="text"
                    value={form.hosting_provider}
                    onChange={(e) =>
                      setEditState({
                        ...form,
                        hosting_provider: e.target.value,
                      })
                    }
                    placeholder="Vercel + Supabase / Render"
                    className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Docs / Blackbook URL
                  </label>
                  <input
                    type="text"
                    value={form.docs_url}
                    onChange={(e) =>
                      setEditState({ ...form, docs_url: e.target.value })
                    }
                    placeholder="https://drive.google.com/..."
                    className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Demo Video URL
                  </label>
                  <input
                    type="text"
                    value={form.demo_video_url}
                    onChange={(e) =>
                      setEditState({ ...form, demo_video_url: e.target.value })
                    }
                    placeholder="https://loom.com/share/..."
                    className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Resource Notes &amp; Setup Notes
                  </label>
                  <textarea
                    rows={2}
                    value={form.resource_notes}
                    onChange={(e) =>
                      setEditState({ ...form, resource_notes: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.notify_team}
                    onChange={(e) =>
                      setEditState({ ...form, notify_team: e.target.checked })
                    }
                    className="accent-[#5E24E4]"
                  />
                  Send automatic dashboard notification to student &amp; team
                </label>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#5E24E4] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#6E35F3] disabled:opacity-60 cursor-pointer"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  Save Project Changes
                </button>
              </div>
            </form>

            {/* Milestones Manager */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 card-surface space-y-4">
              <h3 className="font-display text-lg font-bold text-slate-900">
                Milestones Checklist
              </h3>

              <div className="space-y-2.5">
                {activeProject.milestones.map((ms) => (
                  <div
                    key={ms.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3"
                  >
                    <div className="min-w-[200px] flex-1">
                      <div className="font-semibold text-sm text-slate-900">
                        {ms.title}
                      </div>
                      <div className="text-xs text-slate-500">
                        {ms.description}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={ms.status}
                        onChange={(e) =>
                          handleMilestoneStatus(ms.id, e.target.value)
                        }
                        className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs font-semibold"
                      >
                        <option value="PENDING">PENDING</option>
                        <option value="IN_PROGRESS">IN PROGRESS</option>
                        <option value="COMPLETED">COMPLETED</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => handleDeleteMilestone(ms.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <form
                onSubmit={handleAddMilestone}
                className="grid grid-cols-1 gap-2 border-t border-slate-100 pt-4 sm:grid-cols-12"
              >
                <input
                  type="text"
                  required
                  placeholder="New milestone title"
                  value={newMilestone.title}
                  onChange={(e) =>
                    setNewMilestone({ ...newMilestone, title: e.target.value })
                  }
                  className="h-9 rounded-lg border border-slate-200 px-3 text-xs sm:col-span-4"
                />
                <input
                  type="text"
                  placeholder="Short description"
                  value={newMilestone.description}
                  onChange={(e) =>
                    setNewMilestone({
                      ...newMilestone,
                      description: e.target.value,
                    })
                  }
                  className="h-9 rounded-lg border border-slate-200 px-3 text-xs sm:col-span-4"
                />
                <input
                  type="date"
                  value={newMilestone.due_date}
                  onChange={(e) =>
                    setNewMilestone({
                      ...newMilestone,
                      due_date: e.target.value,
                    })
                  }
                  className="h-9 rounded-lg border border-slate-200 px-2 text-xs sm:col-span-2"
                />
                <button
                  type="submit"
                  className="inline-flex h-9 items-center justify-center gap-1 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-[#5E24E4] sm:col-span-2 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </form>
            </div>

            {/* Documents Upload/Management */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 card-surface space-y-4">
              <h3 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                <FileText className="h-5 w-5 text-[#5E24E4]" />
                Uploaded Project Documents ({activeProject.documents.length})
              </h3>

              <div className="space-y-2">
                {activeProject.documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-xs"
                  >
                    <div>
                      <span className="rounded bg-violet-50 px-2 py-0.5 text-[10px] font-bold text-[#5E24E4] mr-2">
                        {doc.doc_type}
                      </span>
                      <span className="font-semibold text-slate-900">
                        {doc.title}
                      </span>{" "}
                      <span className="text-slate-400">
                        ({doc.file_name} • {formatDateShort(doc.created_at)})
                      </span>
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
                        className="inline-flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1 font-semibold text-slate-700 hover:text-[#5E24E4] cursor-pointer"
                      >
                        <Download className="h-3 w-3" />
                        Download
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/projects/documents/${doc.id}`, {
                            method: "DELETE",
                          });
                          await onRefresh();
                        }}
                        className="text-rose-600 hover:underline cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <form
                onSubmit={handleAdminUploadDoc}
                className="grid grid-cols-1 gap-2 border-t border-slate-100 pt-4 sm:grid-cols-12"
              >
                <input
                  type="text"
                  placeholder="Deliverable Title"
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  className="h-9 rounded-lg border border-slate-200 px-3 text-xs sm:col-span-4"
                />
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                  className="h-9 rounded-lg border border-slate-200 px-2 text-xs sm:col-span-3"
                >
                  <option value="REPORT">Project Report</option>
                  <option value="PPT">Presentation PPT</option>
                  <option value="SOURCE_ARCHIVE">Source ZIP</option>
                  <option value="DIAGRAM">UML/ER Diagram</option>
                  <option value="SYNOPSIS">Synopsis</option>
                </select>
                <input
                  type="file"
                  required
                  onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                  className="text-xs text-slate-600 sm:col-span-3"
                />
                <button
                  type="submit"
                  className="inline-flex h-9 items-center justify-center gap-1 rounded-lg bg-[#5E24E4] px-3 text-xs font-semibold text-white sm:col-span-2 cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Upload
                </button>
              </form>
            </div>

            {/* Admin Team Members Control */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 card-surface space-y-4">
              <h3 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                <Users className="h-5 w-5 text-[#5E24E4]" />
                Team Members ({activeProject.team_members.length})
              </h3>

              <div className="space-y-2">
                {activeProject.team_members.map((tm) => (
                  <div
                    key={tm.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-xs"
                  >
                    <div>
                      <span className="font-bold text-slate-900">
                        {tm.full_name}
                      </span>{" "}
                      <span className="text-slate-500">
                        ({tm.role_in_team}) • {tm.email}
                      </span>
                      {tm.user?.user_code && (
                        <span className="ml-2 font-mono font-semibold text-[#5E24E4]">
                          {tm.user.user_code}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveTeamMember(tm.id)}
                      className="text-rose-600 hover:underline font-medium cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>

              <form
                onSubmit={handleAdminAddTeamMember}
                className="grid grid-cols-1 gap-2 border-t border-slate-100 pt-4 sm:grid-cols-12"
              >
                <input
                  type="text"
                  required
                  placeholder="Member Name"
                  value={newTeamMember.full_name}
                  onChange={(e) =>
                    setNewTeamMember({
                      ...newTeamMember,
                      full_name: e.target.value,
                    })
                  }
                  className="h-9 rounded-lg border border-slate-200 px-3 text-xs sm:col-span-3"
                />
                <input
                  type="email"
                  required
                  placeholder="Member Email"
                  value={newTeamMember.email}
                  onChange={(e) =>
                    setNewTeamMember({
                      ...newTeamMember,
                      email: e.target.value,
                    })
                  }
                  className="h-9 rounded-lg border border-slate-200 px-3 text-xs sm:col-span-4"
                />
                <input
                  type="text"
                  placeholder="Role"
                  value={newTeamMember.role_in_team}
                  onChange={(e) =>
                    setNewTeamMember({
                      ...newTeamMember,
                      role_in_team: e.target.value,
                    })
                  }
                  className="h-9 rounded-lg border border-slate-200 px-3 text-xs sm:col-span-3"
                />
                <button
                  type="submit"
                  className="inline-flex h-9 items-center justify-center gap-1 rounded-lg bg-[#5E24E4] px-3 text-xs font-semibold text-white hover:bg-[#6E35F3] sm:col-span-2 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </form>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

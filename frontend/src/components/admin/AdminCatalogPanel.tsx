"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api";
import { formatDateShort, formatInr } from "@/lib/utils";
import {
  Bell,
  Code2,
  Edit3,
  ExternalLink,
  KeyRound,
  Loader2,
  Package as PackageIcon,
  Plus,
  Send,
  Trash2,
  UserCheck,
} from "lucide-react";

export interface AdminStudent {
  id: string;
  user_code: string;
  email: string;
  role: string;
  full_name: string;
  phone: string | null;
  college: string | null;
  degree_program: string | null;
  semester: string | null;
  is_active: boolean;
  password_set_at: string | null;
  created_at: string;
  projects_owned_count: number;
  team_memberships_count: number;
}

export interface AdminPackage {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  price_inr: number;
  duration_days: number;
  max_team_size: number;
  badge: string | null;
  is_popular: boolean;
  is_active: boolean;
  sort_order: number;
  features: string[];
  deliverables: string[];
  orders_count: number;
}

export interface AdminDev {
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
  is_active: boolean;
  assigned_count: number;
}

export interface AdminNotification {
  id: string;
  title: string;
  message: string;
  type: string;
  scope: string;
  created_by_name: string;
  created_at: string;
  project: { id: string; title: string; order_code: string } | null;
  user: { id: string; full_name: string; user_code: string } | null;
}

export function AdminStudentsTab({
  students,
  onRefresh,
}: {
  students: AdminStudent[];
  onRefresh: () => Promise<void>;
}) {
  const [search, setSearch] = useState("");
  const [setupFeedback, setSetupFeedback] = useState<{
    email: string;
    status: string;
    setupLink: string | null;
  } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = students.filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.full_name.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      s.user_code.toLowerCase().includes(q) ||
      (s.college || "").toLowerCase().includes(q)
    );
  });

  const toggleActive = async (student: AdminStudent) => {
    setBusyId(student.id);
    await apiFetch(`/admin/students/${student.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !student.is_active }),
    });
    await onRefresh();
    setBusyId(null);
  };

  const resendSetup = async (student: AdminStudent) => {
    setBusyId(student.id);
    const res = await apiFetch(`/admin/students/${student.id}/resend-setup`, {
      method: "POST",
    });
    const data = await res.json();
    if (res.ok) {
      setSetupFeedback({
        email: student.email,
        status: data.email_log?.status || "DISPATCHED",
        setupLink: data.email_log?.setup_link || null,
      });
      await onRefresh();
    }
    setBusyId(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 card-surface">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            Registered Students &amp; Team Members ({students.length})
          </h2>
          <p className="text-xs text-slate-500">
            Manage account status, inspect Unique User IDs, or dispatch Gmail password setup links.
          </p>
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by ID, name, email, college..."
          className="h-10 w-full max-w-xs rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm focus:border-[#5E24E4] focus:bg-white focus:outline-none"
        />
      </div>

      {setupFeedback && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900 flex flex-wrap items-center justify-between gap-2">
          <span>
            Password setup email ({setupFeedback.status}) sent to{" "}
            <strong>{setupFeedback.email}</strong>.
          </span>
          {setupFeedback.setupLink && (
            <a
              href={setupFeedback.setupLink}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded bg-[#5E24E4] px-3 py-1 font-semibold text-white"
            >
              Open Setup Link <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white card-surface">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3.5">User ID &amp; Role</th>
                <th className="px-4 py-3.5">Student &amp; College</th>
                <th className="px-4 py-3.5">Projects</th>
                <th className="px-4 py-3.5">Password Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3.5">
                    <div className="font-mono text-xs font-bold text-[#5E24E4]">
                      {s.user_code}
                    </div>
                    <span className="mt-1 inline-block rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                      {s.role}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="font-semibold text-slate-900">
                      {s.full_name}
                    </div>
                    <div className="text-xs text-slate-500">
                      {s.email} {s.phone ? `• ${s.phone}` : ""}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {s.college} ({s.degree_program})
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-600">
                    <div>Owned: {s.projects_owned_count}</div>
                    <div>Team: {s.team_memberships_count}</div>
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        s.password_set_at
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      <UserCheck className="h-3 w-3" />
                      {s.password_set_at ? "Password Set" : "Pending Setup"}
                    </span>
                    <div className="mt-1 text-[10px] text-slate-400">
                      {s.is_active ? "Account Active" : "Suspended"}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      disabled={busyId === s.id}
                      onClick={() => resendSetup(s)}
                      className="inline-flex items-center gap-1 rounded-md border border-violet-200 bg-violet-50 px-2.5 py-1.5 text-xs font-semibold text-[#5E24E4] hover:bg-violet-100 cursor-pointer"
                    >
                      <KeyRound className="h-3 w-3" />
                      Send Setup Link
                    </button>
                    <button
                      type="button"
                      disabled={busyId === s.id}
                      onClick={() => toggleActive(s)}
                      className={`rounded-md border px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                        s.is_active
                          ? "border-rose-200 text-rose-700 hover:bg-rose-50"
                          : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                      }`}
                    >
                      {s.is_active ? "Suspend" : "Activate"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminDevelopersTab({
  developers,
  onRefresh,
}: {
  developers: AdminDev[];
  onRefresh: () => Promise<void>;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    role: "",
    specialization: "",
    email: "",
    phone: "",
    experience_years: 4,
    bio: "",
    github_url: "",
    linkedin_url: "",
  });
  const [saving, setSaving] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setForm({
      name: "",
      role: "",
      specialization: "",
      email: "",
      phone: "",
      experience_years: 4,
      bio: "",
      github_url: "",
      linkedin_url: "",
    });
  };

  const startEdit = (dev: AdminDev) => {
    setEditingId(dev.id);
    setForm({
      name: dev.name,
      role: dev.role,
      specialization: dev.specialization,
      email: dev.email,
      phone: dev.phone,
      experience_years: dev.experience_years,
      bio: dev.bio,
      github_url: dev.github_url || "",
      linkedin_url: dev.linkedin_url || "",
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const path = editingId
      ? `/admin/developers/${editingId}`
      : "/admin/developers";
    const method = editingId ? "PATCH" : "POST";
    const res = await apiFetch(path, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      resetForm();
      await onRefresh();
    }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this developer profile?")) return;
    await apiFetch(`/admin/developers/${id}`, { method: "DELETE" });
    await onRefresh();
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
      <div className="lg:col-span-7 space-y-4">
        {developers.map((dev) => (
          <div
            key={dev.id}
            className="rounded-2xl border border-slate-200 bg-white p-5 card-surface flex flex-wrap items-start justify-between gap-4"
          >
            <div className="space-y-1.5 max-w-lg">
              <div className="flex items-center gap-2">
                <h3 className="font-display text-base font-bold text-slate-900">
                  {dev.name}
                </h3>
                <span className="rounded bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-[#5E24E4]">
                  {dev.assigned_count} assigned
                </span>
              </div>
              <div className="text-xs font-semibold text-slate-600">
                {dev.role} • {dev.experience_years} yrs exp
              </div>
              <div className="text-xs text-slate-500">
                {dev.email} • {dev.phone}
              </div>
              <div className="text-xs text-slate-700 pt-1">
                <Code2 className="inline h-3.5 w-3.5 text-[#5E24E4] mr-1" />
                {dev.specialization}
              </div>
              <p className="text-xs text-slate-500 pt-1">{dev.bio}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => startEdit(dev)}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Edit
              </button>
              <button
                type="button"
                onClick={() => handleDelete(dev.id)}
                className="inline-flex items-center gap-1 rounded-md border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <form
        onSubmit={handleSubmit}
        className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 card-surface space-y-3.5"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-slate-900">
            {editingId ? "Edit Developer" : "Add Company Developer"}
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <input
          type="text"
          required
          placeholder="Full Name *"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
        />
        <input
          type="text"
          required
          placeholder="Role Title *"
          value={form.role}
          onChange={(e) => setForm({ ...form, role: e.target.value })}
          className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
        />
        <input
          type="text"
          required
          placeholder="Tech Specialization (e.g. FastAPI, Next.js, Supabase)"
          value={form.specialization}
          onChange={(e) => setForm({ ...form, specialization: e.target.value })}
          className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
        />
        <div className="grid grid-cols-2 gap-3">
          <input
            type="email"
            required
            placeholder="Email *"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Phone *"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
          />
        </div>
        <input
          type="number"
          min={0}
          placeholder="Years of experience"
          value={form.experience_years}
          onChange={(e) =>
            setForm({ ...form, experience_years: Number(e.target.value) })
          }
          className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
        />
        <textarea
          rows={3}
          placeholder="Short developer bio"
          value={form.bio}
          onChange={(e) => setForm({ ...form, bio: e.target.value })}
          className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm"
        />
        <button
          type="submit"
          disabled={saving}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#5E24E4] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#6E35F3] cursor-pointer"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          {editingId ? "Update Developer" : "Add Developer"}
        </button>
      </form>
    </div>
  );
}

export function AdminPackagesTab({
  packages,
  onRefresh,
}: {
  packages: AdminPackage[];
  onRefresh: () => Promise<void>;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    tagline: "",
    description: "",
    price_inr: 4999,
    duration_days: 14,
    max_team_size: 4,
    badge: "",
    is_popular: false,
    is_active: true,
    featuresText: "",
    deliverablesText: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const resetForm = () => {
    setEditingId(null);
    setError("");
    setForm({
      name: "",
      tagline: "",
      description: "",
      price_inr: 4999,
      duration_days: 14,
      max_team_size: 4,
      badge: "",
      is_popular: false,
      is_active: true,
      featuresText: "",
      deliverablesText: "",
    });
  };

  const startEdit = (pkg: AdminPackage) => {
    setEditingId(pkg.id);
    setError("");
    setForm({
      name: pkg.name,
      tagline: pkg.tagline,
      description: pkg.description,
      price_inr: pkg.price_inr,
      duration_days: pkg.duration_days,
      max_team_size: pkg.max_team_size,
      badge: pkg.badge || "",
      is_popular: pkg.is_popular,
      is_active: pkg.is_active,
      featuresText: (pkg.features || []).join("\n"),
      deliverablesText: (pkg.deliverables || []).join("\n"),
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    const path = editingId ? `/admin/packages/${editingId}` : "/admin/packages";
    const payload = {
      name: form.name,
      tagline: form.tagline,
      description: form.description || form.tagline,
      price_inr: form.price_inr,
      duration_days: form.duration_days,
      max_team_size: form.max_team_size,
      badge: form.badge || null,
      is_popular: form.is_popular,
      is_active: form.is_active,
      features: form.featuresText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      deliverables: form.deliverablesText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
    };
    const res = await apiFetch(path, {
      method: editingId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || data.detail || "Failed to save package.");
    } else {
      resetForm();
      await onRefresh();
    }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    setError("");
    const res = await apiFetch(`/admin/packages/${id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || data.detail || "Cannot delete package.");
    } else {
      await onRefresh();
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
      <div className="lg:col-span-7 space-y-4">
        {packages.map((pkg) => (
          <div
            key={pkg.id}
            className="rounded-2xl border border-slate-200 bg-white p-5 card-surface flex flex-wrap items-start justify-between gap-4"
          >
            <div className="space-y-1 max-w-lg">
              <div className="flex flex-wrap items-center gap-2">
                <PackageIcon className="h-4 w-4 text-[#5E24E4]" />
                <h3 className="font-display text-base font-bold text-slate-900">
                  {pkg.name}
                </h3>
                <span className="font-display text-sm font-extrabold text-[#5E24E4]">
                  {formatInr(pkg.price_inr)}
                </span>
                {pkg.is_popular && (
                  <span className="rounded bg-violet-100 px-2 py-0.5 text-[10px] font-bold text-[#5E24E4]">
                    POPULAR
                  </span>
                )}
                {!pkg.is_active && (
                  <span className="rounded bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                    HIDDEN
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">{pkg.tagline}</p>
              <div className="text-[11px] text-slate-600 pt-1">
                {pkg.duration_days} days • Max {pkg.max_team_size} members •{" "}
                {pkg.orders_count} orders
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => startEdit(pkg)}
                className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => handleDelete(pkg.id)}
                className="rounded-md border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <form
        onSubmit={handleSubmit}
        className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 card-surface space-y-3.5"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-slate-900">
            {editingId ? "Edit Package" : "Create New Package"}
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-semibold text-slate-500"
            >
              Cancel
            </button>
          )}
        </div>

        {error && (
          <div className="rounded-lg bg-rose-50 p-3 text-xs text-rose-700">
            {error}
          </div>
        )}

        <input
          type="text"
          required
          placeholder="Package Name *"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
        />
        <input
          type="text"
          required
          placeholder="Short Tagline *"
          value={form.tagline}
          onChange={(e) => setForm({ ...form, tagline: e.target.value })}
          className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
        />
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="text-[10px] font-bold uppercase text-slate-400">
              Price (INR)
            </label>
            <input
              type="number"
              required
              value={form.price_inr}
              onChange={(e) =>
                setForm({ ...form, price_inr: Number(e.target.value) })
              }
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-sm"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase text-slate-400">
              Days
            </label>
            <input
              type="number"
              required
              value={form.duration_days}
              onChange={(e) =>
                setForm({ ...form, duration_days: Number(e.target.value) })
              }
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-sm"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase text-slate-400">
              Max Team
            </label>
            <input
              type="number"
              required
              value={form.max_team_size}
              onChange={(e) =>
                setForm({ ...form, max_team_size: Number(e.target.value) })
              }
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-sm"
            />
          </div>
        </div>
        <input
          type="text"
          placeholder="Badge (e.g. Most Popular)"
          value={form.badge}
          onChange={(e) => setForm({ ...form, badge: e.target.value })}
          className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
        />
        <textarea
          rows={3}
          placeholder="Features (one per line)"
          value={form.featuresText}
          onChange={(e) => setForm({ ...form, featuresText: e.target.value })}
          className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs"
        />
        <textarea
          rows={2}
          placeholder="Deliverables (one per line)"
          value={form.deliverablesText}
          onChange={(e) =>
            setForm({ ...form, deliverablesText: e.target.value })
          }
          className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs"
        />
        <div className="flex items-center gap-5 text-xs font-medium text-slate-700">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_popular}
              onChange={(e) =>
                setForm({ ...form, is_popular: e.target.checked })
              }
              className="accent-[#5E24E4]"
            />
            Highlight as Popular
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) =>
                setForm({ ...form, is_active: e.target.checked })
              }
              className="accent-[#5E24E4]"
            />
            Published on Public Site
          </label>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#5E24E4] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#6E35F3] cursor-pointer"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          {editingId ? "Update Package" : "Save Package"}
        </button>
      </form>
    </div>
  );
}

export function AdminNotificationsTab({
  notifications,
  projects,
  students,
  onRefresh,
}: {
  notifications: AdminNotification[];
  projects: Array<{ id: string; order_code: string; title: string }>;
  students: AdminStudent[];
  onRefresh: () => Promise<void>;
}) {
  const [form, setForm] = useState({
    scope: "PROJECT",
    type: "UPDATE",
    project_id: projects[0]?.id || "",
    user_id: students[0]?.id || "",
    title: "",
    message: "",
  });
  const [sending, setSending] = useState(false);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    const res = await apiFetch("/admin/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setForm({ ...form, title: "", message: "" });
      await onRefresh();
    }
    setSending(false);
  };

  const handleDelete = async (id: string) => {
    await apiFetch(`/admin/notifications/${id}`, { method: "DELETE" });
    await onRefresh();
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
      <form
        onSubmit={handleSend}
        className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 card-surface space-y-4"
      >
        <h3 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
          <Bell className="h-5 w-5 text-[#5E24E4]" />
          Send Notification or Announcement
        </h3>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
              Target Scope
            </label>
            <select
              value={form.scope}
              onChange={(e) => setForm({ ...form, scope: e.target.value })}
              className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold"
            >
              <option value="PROJECT">Project &amp; All Team Members</option>
              <option value="GLOBAL">Global (All Student Dashboards)</option>
              <option value="USER">Single Student Account</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
              Type
            </label>
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
              className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold"
            >
              <option value="UPDATE">Project Update</option>
              <option value="MILESTONE">Milestone Alert</option>
              <option value="ANNOUNCEMENT">Announcement</option>
              <option value="RESOURCE">Resource Shared</option>
              <option value="ALERT">Important Alert</option>
            </select>
          </div>
        </div>

        {form.scope === "PROJECT" && (
          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
              Select Project Team
            </label>
            <select
              value={form.project_id}
              onChange={(e) => setForm({ ...form, project_id: e.target.value })}
              className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.order_code} — {p.title}
                </option>
              ))}
            </select>
          </div>
        )}

        {form.scope === "USER" && (
          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
              Select Student
            </label>
            <select
              value={form.user_id}
              onChange={(e) => setForm({ ...form, user_id: e.target.value })}
              className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.user_code} — {s.full_name}
                </option>
              ))}
            </select>
          </div>
        )}

        <input
          type="text"
          required
          placeholder="Notification Title *"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
        />

        <textarea
          rows={4}
          required
          placeholder="Write update, announcement, or action items..."
          value={form.message}
          onChange={(e) => setForm({ ...form, message: e.target.value })}
          className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm"
        />

        <button
          type="submit"
          disabled={sending}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#5E24E4] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#6E35F3] cursor-pointer"
        >
          <Send className="h-4 w-4" />
          Dispatch Notification
        </button>
      </form>

      <div className="lg:col-span-7 space-y-3">
        {notifications.map((n) => (
          <div
            key={n.id}
            className="rounded-2xl border border-slate-200 bg-white p-4 card-surface flex items-start justify-between gap-4"
          >
            <div>
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className="rounded bg-violet-100 px-2 py-0.5 font-bold text-[#5E24E4]">
                  {n.scope}
                </span>
                <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                  {n.type}
                </span>
                {n.project && (
                  <span className="font-mono text-slate-500">
                    {n.project.order_code} • {n.project.title}
                  </span>
                )}
                {n.user && (
                  <span className="font-mono text-slate-500">
                    {n.user.user_code} • {n.user.full_name}
                  </span>
                )}
                <span className="text-slate-400">
                  {formatDateShort(n.created_at)}
                </span>
              </div>
              <h4 className="mt-1.5 font-display text-sm font-bold text-slate-900">
                {n.title}
              </h4>
              <p className="mt-1 text-xs text-slate-600">{n.message}</p>
            </div>
            <button
              type="button"
              onClick={() => handleDelete(n.id)}
              className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

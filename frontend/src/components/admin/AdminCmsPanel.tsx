"use client";

import { useState } from "react";
import { apiFetch, FAQDTO, SiteSettingDTO } from "@/lib/api";
import {
  CheckCircle2,
  Edit3,
  Globe,
  HelpCircle,
  Loader2,
  Plus,
  Save,
  Trash2,
} from "lucide-react";

export interface AdminShowcaseItem {
  id: string;
  slug: string;
  title: string;
  short_summary: string;
  full_description: string;
  category: string;
  academic_level: string;
  client_college: string;
  batch_year: string;
  completion_days: number;
  tech_stack: string[];
  features: string[];
  deliverables: string[];
  metrics_highlight: string;
  live_preview_url: string | null;
  repo_preview_note: string | null;
  cover_theme: string;
  is_featured: boolean;
  is_published: boolean;
}

export function AdminCmsPanel({
  showcaseProjects,
  siteSettings,
  faqs,
  onRefresh,
}: {
  showcaseProjects: AdminShowcaseItem[];
  siteSettings: SiteSettingDTO;
  faqs: FAQDTO[];
  onRefresh: () => Promise<void>;
}) {
  const [cmsSubTab, setCmsSubTab] = useState<"showcase" | "site" | "faqs">(
    "showcase"
  );

  // Showcase CRUD state
  const [editingShowcaseId, setEditingShowcaseId] = useState<string | null>(
    null
  );
  const [showcaseForm, setShowcaseForm] = useState({
    title: "",
    short_summary: "",
    full_description: "",
    category: "Web Application",
    academic_level: "B.E. / B.Tech",
    client_college: "",
    batch_year: "2025-26",
    completion_days: 21,
    metrics_highlight: "96/100 Grade • Production Live",
    live_preview_url: "",
    repo_preview_note: "",
    cover_theme: "violet",
    is_featured: true,
    is_published: true,
    techStackText: "Next.js, TypeScript, Python FastAPI, PostgreSQL",
    featuresText: "",
    deliverablesText: "Full Source Code\nProject Blackbook\nLive Deployment",
  });
  const [savingShowcase, setSavingShowcase] = useState(false);

  // Site settings state
  const [settingsForm, setSettingsForm] = useState<SiteSettingDTO>(
    siteSettings || {
      id: "main",
      company_name: "StudentForge Technology",
      tagline: "",
      hero_title: "",
      hero_subtitle: "",
      hero_cta_label: "Start Your Project",
      about_headline: "",
      about_mission: "",
      about_vision: "",
      about_story: "",
      founder_name: "",
      founder_title: "",
      founder_bio: "",
      founder_education: "",
      founder_experience: "",
      founder_quote: "",
      founder_email: "",
      founder_phone: "",
      founder_linkedin: "",
      founder_github: "",
      founder_portfolio: "",
      company_email: "",
      company_phone: "",
      company_address: "",
      stats_projects_delivered: "",
      stats_institutions_served: "",
      stats_on_time_rate: "",
      stats_mentor_count: "",
    }
  );
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMessage, setSettingsMessage] = useState("");

  // FAQ state
  const [faqForm, setFaqForm] = useState({ question: "", answer: "" });

  const resetShowcase = () => {
    setEditingShowcaseId(null);
    setShowcaseForm({
      title: "",
      short_summary: "",
      full_description: "",
      category: "Web Application",
      academic_level: "B.E. / B.Tech",
      client_college: "",
      batch_year: "2025-26",
      completion_days: 21,
      metrics_highlight: "96/100 Grade • Production Live",
      live_preview_url: "",
      repo_preview_note: "",
      cover_theme: "violet",
      is_featured: true,
      is_published: true,
      techStackText: "Next.js, TypeScript, Python FastAPI, PostgreSQL",
      featuresText: "",
      deliverablesText: "Full Source Code\nProject Blackbook\nLive Deployment",
    });
  };

  const editShowcase = (item: AdminShowcaseItem) => {
    setEditingShowcaseId(item.id);
    setShowcaseForm({
      title: item.title,
      short_summary: item.short_summary,
      full_description: item.full_description,
      category: item.category,
      academic_level: item.academic_level,
      client_college: item.client_college,
      batch_year: item.batch_year,
      completion_days: item.completion_days,
      metrics_highlight: item.metrics_highlight,
      live_preview_url: item.live_preview_url || "",
      repo_preview_note: item.repo_preview_note || "",
      cover_theme: item.cover_theme,
      is_featured: item.is_featured,
      is_published: item.is_published,
      techStackText: (item.tech_stack || []).join(", "),
      featuresText: (item.features || []).join("\n"),
      deliverablesText: (item.deliverables || []).join("\n"),
    });
  };

  const saveShowcase = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingShowcase(true);
    const path = editingShowcaseId
      ? `/admin/showcase/${editingShowcaseId}`
      : "/admin/showcase";
    const payload = {
      title: showcaseForm.title,
      short_summary: showcaseForm.short_summary,
      full_description:
        showcaseForm.full_description || showcaseForm.short_summary,
      category: showcaseForm.category,
      academic_level: showcaseForm.academic_level,
      client_college: showcaseForm.client_college,
      batch_year: showcaseForm.batch_year,
      completion_days: showcaseForm.completion_days,
      metrics_highlight: showcaseForm.metrics_highlight,
      live_preview_url: showcaseForm.live_preview_url || null,
      repo_preview_note: showcaseForm.repo_preview_note || null,
      cover_theme: showcaseForm.cover_theme,
      is_featured: showcaseForm.is_featured,
      is_published: showcaseForm.is_published,
      tech_stack: showcaseForm.techStackText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      features: showcaseForm.featuresText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      deliverables: showcaseForm.deliverablesText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
    };
    const res = await apiFetch(path, {
      method: editingShowcaseId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      resetShowcase();
      await onRefresh();
    }
    setSavingShowcase(false);
  };

  const deleteShowcase = async (id: string) => {
    if (!confirm("Delete this showcase project from the public website?")) return;
    await apiFetch(`/admin/showcase/${id}`, { method: "DELETE" });
    await onRefresh();
  };

  const saveSiteSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsMessage("");
    const res = await apiFetch("/admin/site-settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settingsForm),
    });
    if (res.ok) {
      setSettingsMessage(
        "Public website copy, Founder details, and About Us updated live!"
      );
      await onRefresh();
    }
    setSavingSettings(false);
  };

  const handleAddFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!faqForm.question.trim() || !faqForm.answer.trim()) return;
    const res = await apiFetch("/admin/faqs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(faqForm),
    });
    if (res.ok) {
      setFaqForm({ question: "", answer: "" });
      await onRefresh();
    }
  };

  const handleDeleteFaq = async (id: string) => {
    await apiFetch(`/admin/faqs/${id}`, { method: "DELETE" });
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 card-surface w-fit">
        <button
          type="button"
          onClick={() => setCmsSubTab("showcase")}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
            cmsSubTab === "showcase"
              ? "bg-[#5E24E4] text-white"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          Completed Showcase Projects ({showcaseProjects.length})
        </button>
        <button
          type="button"
          onClick={() => setCmsSubTab("site")}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
            cmsSubTab === "site"
              ? "bg-[#5E24E4] text-white"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          Public Website, Founder &amp; About Us Copy
        </button>
        <button
          type="button"
          onClick={() => setCmsSubTab("faqs")}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
            cmsSubTab === "faqs"
              ? "bg-[#5E24E4] text-white"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          FAQs ({faqs.length})
        </button>
      </div>

      {cmsSubTab === "showcase" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          <div className="lg:col-span-7 space-y-4">
            {showcaseProjects.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 card-surface flex flex-wrap items-start justify-between gap-4"
              >
                <div className="space-y-1.5 max-w-lg">
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="rounded bg-violet-100 px-2 py-0.5 font-bold text-[#5E24E4]">
                      {item.category}
                    </span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                      {item.academic_level}
                    </span>
                    {item.is_featured && (
                      <span className="rounded bg-amber-100 px-2 py-0.5 font-bold text-amber-800">
                        FEATURED
                      </span>
                    )}
                    {!item.is_published && (
                      <span className="rounded bg-rose-100 px-2 py-0.5 font-bold text-rose-700">
                        DRAFT
                      </span>
                    )}
                  </div>
                  <h4 className="font-display text-base font-bold text-slate-900">
                    {item.title}
                  </h4>
                  <p className="text-xs text-slate-600 line-clamp-2">
                    {item.short_summary}
                  </p>
                  <div className="text-[11px] text-slate-400">
                    {item.client_college} • Batch {item.batch_year} •{" "}
                    {item.metrics_highlight}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => editShowcase(item)}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteShowcase(item.id)}
                    className="rounded-md border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={saveShowcase}
            className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 card-surface space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900">
                {editingShowcaseId
                  ? "Edit Showcase Project"
                  : "Add Completed Showcase Project"}
              </h3>
              {editingShowcaseId && (
                <button
                  type="button"
                  onClick={resetShowcase}
                  className="text-xs font-semibold text-slate-500"
                >
                  Cancel
                </button>
              )}
            </div>

            <input
              type="text"
              required
              placeholder="Project Title *"
              value={showcaseForm.title}
              onChange={(e) =>
                setShowcaseForm({ ...showcaseForm, title: e.target.value })
              }
              className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
            />
            <textarea
              rows={2}
              required
              placeholder="Short Card Summary *"
              value={showcaseForm.short_summary}
              onChange={(e) =>
                setShowcaseForm({
                  ...showcaseForm,
                  short_summary: e.target.value,
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs"
            />
            <textarea
              rows={3}
              placeholder="Full Case Study Description"
              value={showcaseForm.full_description}
              onChange={(e) =>
                setShowcaseForm({
                  ...showcaseForm,
                  full_description: e.target.value,
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={showcaseForm.category}
                onChange={(e) =>
                  setShowcaseForm({ ...showcaseForm, category: e.target.value })
                }
                className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs"
              >
                <option value="Web Application">Web Application</option>
                <option value="AI / ML">AI / ML</option>
                <option value="IoT / Embedded">IoT / Embedded</option>
                <option value="Cloud / SaaS">Cloud / SaaS</option>
                <option value="Mobile App">Mobile App</option>
                <option value="Security / Blockchain">Security / Blockchain</option>
              </select>
              <select
                value={showcaseForm.academic_level}
                onChange={(e) =>
                  setShowcaseForm({
                    ...showcaseForm,
                    academic_level: e.target.value,
                  })
                }
                className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs"
              >
                <option value="Diploma">Diploma</option>
                <option value="B.E. / B.Tech">B.E. / B.Tech</option>
                <option value="BCA / B.Sc IT">BCA / B.Sc IT</option>
                <option value="MCA / M.Tech">MCA / M.Tech</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                placeholder="Client College *"
                value={showcaseForm.client_college}
                onChange={(e) =>
                  setShowcaseForm({
                    ...showcaseForm,
                    client_college: e.target.value,
                  })
                }
                className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs"
              />
              <input
                type="text"
                placeholder="Batch Year"
                value={showcaseForm.batch_year}
                onChange={(e) =>
                  setShowcaseForm({
                    ...showcaseForm,
                    batch_year: e.target.value,
                  })
                }
                className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs"
              />
            </div>
            <input
              type="text"
              placeholder="Outcome Highlight"
              value={showcaseForm.metrics_highlight}
              onChange={(e) =>
                setShowcaseForm({
                  ...showcaseForm,
                  metrics_highlight: e.target.value,
                })
              }
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs"
            />
            <input
              type="text"
              placeholder="Tech Stack (comma separated)"
              value={showcaseForm.techStackText}
              onChange={(e) =>
                setShowcaseForm({
                  ...showcaseForm,
                  techStackText: e.target.value,
                })
              }
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs"
            />
            <textarea
              rows={3}
              placeholder="Key Features (one per line)"
              value={showcaseForm.featuresText}
              onChange={(e) =>
                setShowcaseForm({
                  ...showcaseForm,
                  featuresText: e.target.value,
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs"
            />
            <textarea
              rows={2}
              placeholder="Deliverables (one per line)"
              value={showcaseForm.deliverablesText}
              onChange={(e) =>
                setShowcaseForm({
                  ...showcaseForm,
                  deliverablesText: e.target.value,
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs"
            />
            <div className="flex items-center gap-5 text-xs font-medium text-slate-700 pt-1">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showcaseForm.is_featured}
                  onChange={(e) =>
                    setShowcaseForm({
                      ...showcaseForm,
                      is_featured: e.target.checked,
                    })
                  }
                  className="accent-[#5E24E4]"
                />
                Feature on Home
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showcaseForm.is_published}
                  onChange={(e) =>
                    setShowcaseForm({
                      ...showcaseForm,
                      is_published: e.target.checked,
                    })
                  }
                  className="accent-[#5E24E4]"
                />
                Published
              </label>
            </div>
            <button
              type="submit"
              disabled={savingShowcase}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#5E24E4] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#6E35F3] cursor-pointer"
            >
              {savingShowcase ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              {editingShowcaseId
                ? "Update Showcase Project"
                : "Publish Showcase Project"}
            </button>
          </form>
        </div>
      )}

      {cmsSubTab === "site" && (
        <form
          onSubmit={saveSiteSettings}
          className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 card-surface space-y-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h3 className="font-display text-xl font-bold text-slate-900 flex items-center gap-2">
                <Globe className="h-5 w-5 text-[#5E24E4]" />
                Public Website, About Us &amp; Founder Content Manager
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Every field saved here immediately updates the live Landing Page, About Us, Founder Profile, and Footer.
              </p>
            </div>
            {settingsMessage && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                {settingsMessage}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                Company Name
              </label>
              <input
                type="text"
                value={settingsForm.company_name}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    company_name: e.target.value,
                  })
                }
                className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                Corporate Tagline
              </label>
              <input
                type="text"
                value={settingsForm.tagline}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, tagline: e.target.value })
                }
                className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                Hero Headline
              </label>
              <input
                type="text"
                value={settingsForm.hero_title}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    hero_title: e.target.value,
                  })
                }
                className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                Hero Subtitle
              </label>
              <textarea
                rows={2}
                value={settingsForm.hero_subtitle}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    hero_subtitle: e.target.value,
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <input
              type="text"
              placeholder="Projects Delivered"
              value={settingsForm.stats_projects_delivered}
              onChange={(e) =>
                setSettingsForm({
                  ...settingsForm,
                  stats_projects_delivered: e.target.value,
                })
              }
              className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
            />
            <input
              type="text"
              placeholder="Institutions"
              value={settingsForm.stats_institutions_served}
              onChange={(e) =>
                setSettingsForm({
                  ...settingsForm,
                  stats_institutions_served: e.target.value,
                })
              }
              className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
            />
            <input
              type="text"
              placeholder="On-Time Rate"
              value={settingsForm.stats_on_time_rate}
              onChange={(e) =>
                setSettingsForm({
                  ...settingsForm,
                  stats_on_time_rate: e.target.value,
                })
              }
              className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
            />
            <input
              type="text"
              placeholder="Mentors Count"
              value={settingsForm.stats_mentor_count}
              onChange={(e) =>
                setSettingsForm({
                  ...settingsForm,
                  stats_mentor_count: e.target.value,
                })
              }
              className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
            />
          </div>

          <div className="border-t border-slate-200 pt-5">
            <h4 className="font-display text-base font-bold text-slate-900 mb-3">
              Founder Profile Details (Displayed on About Us &amp; Home)
            </h4>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <input
                type="text"
                placeholder="Founder Full Name"
                value={settingsForm.founder_name}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    founder_name: e.target.value,
                  })
                }
                className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
              />
              <input
                type="text"
                placeholder="Founder Title / Designation"
                value={settingsForm.founder_title}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    founder_title: e.target.value,
                  })
                }
                className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
              />
              <input
                type="text"
                placeholder="Founder Education"
                value={settingsForm.founder_education}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    founder_education: e.target.value,
                  })
                }
                className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
              />
              <input
                type="text"
                placeholder="Founder Experience"
                value={settingsForm.founder_experience}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    founder_experience: e.target.value,
                  })
                }
                className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
              />
              <input
                type="email"
                placeholder="Founder Email"
                value={settingsForm.founder_email}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    founder_email: e.target.value,
                  })
                }
                className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
              />
              <input
                type="text"
                placeholder="Founder Phone"
                value={settingsForm.founder_phone}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    founder_phone: e.target.value,
                  })
                }
                className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
              />
              <input
                type="text"
                placeholder="Founder LinkedIn URL"
                value={settingsForm.founder_linkedin}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    founder_linkedin: e.target.value,
                  })
                }
                className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
              />
              <input
                type="text"
                placeholder="Founder GitHub URL"
                value={settingsForm.founder_github}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    founder_github: e.target.value,
                  })
                }
                className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
              />
              <input
                type="text"
                placeholder="Founder Portfolio URL"
                value={settingsForm.founder_portfolio || ""}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    founder_portfolio: e.target.value,
                  })
                }
                className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
              />
              <div className="md:col-span-2">
                <input
                  type="text"
                  placeholder="Founder Quote"
                  value={settingsForm.founder_quote}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      founder_quote: e.target.value,
                    })
                  }
                  className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
                />
              </div>
              <div className="md:col-span-2">
                <textarea
                  rows={3}
                  placeholder="Founder Bio"
                  value={settingsForm.founder_bio}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      founder_bio: e.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                About Us Headline
              </label>
              <input
                type="text"
                value={settingsForm.about_headline}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    about_headline: e.target.value,
                  })
                }
                className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                Mission Statement
              </label>
              <textarea
                rows={3}
                value={settingsForm.about_mission}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    about_mission: e.target.value,
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                Vision Statement
              </label>
              <textarea
                rows={3}
                value={settingsForm.about_vision}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    about_vision: e.target.value,
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                Company Story
              </label>
              <textarea
                rows={3}
                value={settingsForm.about_story}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    about_story: e.target.value,
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs"
              />
            </div>
            <input
              type="text"
              placeholder="Company Contact Email"
              value={settingsForm.company_email}
              onChange={(e) =>
                setSettingsForm({
                  ...settingsForm,
                  company_email: e.target.value,
                })
              }
              className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
            />
            <input
              type="text"
              placeholder="Company Phone"
              value={settingsForm.company_phone}
              onChange={(e) =>
                setSettingsForm({
                  ...settingsForm,
                  company_phone: e.target.value,
                })
              }
              className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
            />
            <div className="md:col-span-2">
              <input
                type="text"
                placeholder="Office Address"
                value={settingsForm.company_address}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    company_address: e.target.value,
                  })
                }
                className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex items-center gap-2 rounded-lg bg-[#5E24E4] px-6 py-3 text-sm font-semibold text-white hover:bg-[#6E35F3] cursor-pointer"
            >
              {savingSettings ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Save Website &amp; Founder Content
            </button>
          </div>
        </form>
      )}

      {cmsSubTab === "faqs" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          <div className="lg:col-span-7 space-y-3">
            {faqs.map((faq) => (
              <div
                key={faq.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 card-surface flex items-start justify-between gap-4"
              >
                <div>
                  <h4 className="font-display text-sm font-bold text-slate-900">
                    {faq.question}
                  </h4>
                  <p className="mt-1 text-xs text-slate-600">{faq.answer}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteFaq(faq.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddFaq}
            className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 card-surface space-y-3"
          >
            <h3 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
              <HelpCircle className="h-5 w-5 text-[#5E24E4]" />
              Add Public FAQ
            </h3>
            <input
              type="text"
              required
              placeholder="Question *"
              value={faqForm.question}
              onChange={(e) =>
                setFaqForm({ ...faqForm, question: e.target.value })
              }
              className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
            />
            <textarea
              rows={3}
              required
              placeholder="Answer *"
              value={faqForm.answer}
              onChange={(e) =>
                setFaqForm({ ...faqForm, answer: e.target.value })
              }
              className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs"
            />
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#5E24E4] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#6E35F3] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Publish FAQ
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

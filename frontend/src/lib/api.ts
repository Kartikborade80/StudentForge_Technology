export interface SiteSettingDTO {
  id: string;
  company_name: string;
  tagline: string;
  hero_title: string;
  hero_subtitle: string;
  hero_cta_label: string;
  about_headline: string;
  about_mission: string;
  about_vision: string;
  about_story: string;
  founder_name: string;
  founder_title: string;
  founder_bio: string;
  founder_education: string;
  founder_experience: string;
  founder_quote: string;
  founder_email: string;
  founder_phone: string;
  founder_linkedin: string;
  founder_github: string;
  founder_portfolio?: string;
  company_email: string;
  company_phone: string;
  company_address: string;
  stats_projects_delivered: string;
  stats_institutions_served: string;
  stats_on_time_rate: string;
  stats_mentor_count: string;
}

export interface PackageDTO {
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
}

export interface ShowcaseProjectDTO {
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

export interface PublicDeveloperDTO {
  id: string;
  name: string;
  role: string;
  specialization: string;
  experience_years: number;
  bio: string;
}

export interface FAQDTO {
  id: string;
  question: string;
  answer: string;
}

export interface PublicSiteResponse {
  settings: SiteSettingDTO | null;
  packages: PackageDTO[];
  showcase_projects: ShowcaseProjectDTO[];
  developers: PublicDeveloperDTO[];
  faqs: FAQDTO[];
}

export function getApiBaseUrl(): string {
  if (typeof window === "undefined") {
    return (
      process.env.BACKEND_API_URL ||
      process.env.NEXT_PUBLIC_API_URL ||
      "http://127.0.0.1:8000/api/v1"
    ).replace(/\/+$/, "");
  }
  return (
    process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api/v1"
  ).replace(/\/+$/, "");
}

const JWT_STORAGE_KEY = "sf_jwt_token";

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(JWT_STORAGE_KEY);
}

export function setStoredToken(token: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(JWT_STORAGE_KEY, token);
}

export function clearStoredToken(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(JWT_STORAGE_KEY);
}

function getCookieValue(name: string): string | null {
  if (typeof document === "undefined") return null;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

export async function apiFetch(
  path: string,
  init: RequestInit = {}
): Promise<Response> {
  const base = getApiBaseUrl();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const headers = new Headers(init.headers);

  if (typeof window !== "undefined") {
    const token = getStoredToken();
    if (token && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    const method = (init.method || "GET").toUpperCase();
    if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
      const csrf = getCookieValue("sf_csrf_token");
      if (csrf && !headers.has("X-CSRF-Token")) {
        headers.set("X-CSRF-Token", csrf);
      }
    }
  }

  return fetch(`${base}${normalizedPath}`, {
    ...init,
    headers,
    credentials: "include",
    cache: "no-store",
  });
}

export function uploadAuthedFileWithProgress(
  path: string,
  formData: FormData,
  onProgress?: (percent: number) => void
): Promise<{ status: number; data: Record<string, unknown> }> {
  return new Promise((resolve, reject) => {
    const base = getApiBaseUrl();
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${base}${normalizedPath}`, true);
    xhr.withCredentials = true;
    xhr.timeout = 45000;

    const token = getStoredToken();
    if (token) {
      xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    }
    const csrf = getCookieValue("sf_csrf_token");
    if (csrf) {
      xhr.setRequestHeader("X-CSRF-Token", csrf);
    }

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && onProgress) {
        onProgress(Math.round((evt.loaded / evt.total) * 100));
      }
    };
    xhr.onload = () => {
      try {
        const data = xhr.responseText ? JSON.parse(xhr.responseText) : {};
        resolve({ status: xhr.status, data });
      } catch {
        resolve({ status: xhr.status, data: { detail: "Unexpected server response." } });
      }
    };
    xhr.onerror = () => reject(new Error("Network error while uploading file."));
    xhr.ontimeout = () => reject(new Error("Upload timed out. Please retry."));
    xhr.send(formData);
  });
}

export async function downloadAuthedFile(
  path: string,
  fallbackFilename: string
): Promise<void> {
  const res = await apiFetch(path, { method: "GET" });
  if (!res.ok) {
    throw new Error("Unable to download file.");
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  const disposition = res.headers.get("content-disposition");
  const match = disposition?.match(/filename="?([^"]+)"?/i);
  a.download = match?.[1] || fallbackFilename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function fetchPublicSite(): Promise<PublicSiteResponse> {
  try {
    const res = await apiFetch("/public/site");
    if (!res.ok) {
      throw new Error(`API returned ${res.status}`);
    }
    return await res.json();
  } catch {
    return {
      settings: null,
      packages: [],
      showcase_projects: [],
      developers: [],
      faqs: [],
    };
  }
}

export async function fetchShowcaseProject(
  slug: string
): Promise<ShowcaseProjectDTO | null> {
  try {
    const res = await apiFetch(`/public/showcase/${encodeURIComponent(slug)}`);
    if (!res.ok) return null;
    const data = await res.json();
    return data.project || null;
  } catch {
    return null;
  }
}

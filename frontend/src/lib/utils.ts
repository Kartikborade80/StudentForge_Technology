export const DEFAULT_SUPPORT_PHONE = "+91 8010374800";

export function toTelHref(phone: string | null | undefined): string {
  const digits = (phone || DEFAULT_SUPPORT_PHONE).replace(/[^\d+]/g, "");
  return `tel:${digits.startsWith("+") ? digits : `+${digits}`}`;
}

export function toWhatsAppHref(
  phone: string | null | undefined,
  message = "Hello Kartik, I would like to discuss a project with StudentForge Technology."
): string {
  const digits = (phone || DEFAULT_SUPPORT_PHONE).replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function safeJsonParseArray(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return raw
      .split("\n")
      .map((item) => item.trim())
      .filter(Boolean);
  }
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function formatDateShort(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return String(date);
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export const PROJECT_STATUS_META: Record<
  string,
  { label: string; colorClass: string; dotClass: string }
> = {
  SUBMITTED: {
    label: "Request Submitted",
    colorClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
    dotClass: "bg-indigo-500",
  },
  APPROVED: {
    label: "Approved",
    colorClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dotClass: "bg-emerald-500",
  },
  REJECTED: {
    label: "Rejected",
    colorClass: "bg-rose-50 text-rose-700 border-rose-200",
    dotClass: "bg-rose-600",
  },
  IN_REVIEW: {
    label: "Architecture Review",
    colorClass: "bg-amber-50 text-amber-700 border-amber-200",
    dotClass: "bg-amber-500",
  },
  IN_DEVELOPMENT: {
    label: "Active Development",
    colorClass: "bg-violet-50 text-violet-700 border-violet-200",
    dotClass: "bg-violet-600",
  },
  TESTING: {
    label: "QA & Documentation",
    colorClass: "bg-sky-50 text-sky-700 border-sky-200",
    dotClass: "bg-sky-500",
  },
  COMPLETED: {
    label: "Completed & Delivered",
    colorClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dotClass: "bg-emerald-500",
  },
  ON_HOLD: {
    label: "On Hold",
    colorClass: "bg-rose-50 text-rose-700 border-rose-200",
    dotClass: "bg-rose-500",
  },
};

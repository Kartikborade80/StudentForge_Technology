import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  if ((process.env.PORTAL_MODE || "public").toLowerCase() === "admin") {
    return [];
  }

  const base = (
    process.env.NEXT_PUBLIC_APP_URL || "https://studentforge-technology.vercel.app"
  ).replace(/\/+$/, "");

  const routes = [
    "",
    "/packages",
    "/projects",
    "/about",
    "/contact",
    "/submit-project",
    "/login",
  ];

  return routes.map((route) => ({
    url: `${base}${route}`,
    changeFrequency: "weekly",
    priority: route === "" ? 1.0 : 0.8,
  }));
}

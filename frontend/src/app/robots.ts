import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const portalMode = (process.env.PORTAL_MODE || "public").toLowerCase();
  const appUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "https://studentforge-technology.vercel.app"
  ).replace(/\/+$/, "");

  if (portalMode === "admin") {
    return {
      rules: [{ userAgent: "*", disallow: "/" }],
    };
  }

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/packages", "/projects", "/about", "/contact"],
        disallow: ["/admin", "/dashboard", "/setup-password"],
      },
    ],
    sitemap: `${appUrl}/sitemap.xml`,
  };
}

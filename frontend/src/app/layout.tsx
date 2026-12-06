import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/600.css";
import "./globals.css";
import { NavigationProgressBar } from "@/components/ui/LoadingStates";

export const metadata: Metadata = {
  title: {
    default: "StudentForge Technology | Academic & Technical Project Engineering",
    template: "%s | StudentForge Technology",
  },
  description:
    "Full-stack software, AI/ML, IoT, and capstone engineering studio helping diploma and degree students build production-grade academic projects with real GitHub repos, domains, and mentorship.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white text-slate-900 antialiased selection:bg-violet-600 selection:text-white">
        <NavigationProgressBar />
        {children}
      </body>
    </html>
  );
}

import { fetchPublicSite } from "@/lib/api";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ProjectSubmissionWizard } from "@/components/ProjectSubmissionWizard";

export const dynamic = "force-dynamic";

export default async function SubmitProjectPage({
  searchParams,
}: {
  searchParams: Promise<{ package?: string; idea?: string }>;
}) {
  const { package: initialPackageId, idea: initialIdea } = await searchParams;
  const { settings, packages } = await fetchPublicSite();

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar companyName={settings?.company_name} />

      <section className="hero-gradient py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <span className="inline-flex items-center rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-violet-200">
            Package Purchase &amp; Project Onboarding
          </span>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Submit Your Project Requirements
          </h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base text-slate-200/85">
            Select your package, share project specifications and team members, and receive your Unique User ID, invoice, and password setup link via email.
          </p>
        </div>
      </section>

      <section className="flex-1 bg-[#F8F9FC] py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <ProjectSubmissionWizard
            packages={packages}
            initialPackageId={initialPackageId}
            initialIdea={initialIdea}
          />
        </div>
      </section>

      <Footer settings={settings} />
    </div>
  );
}

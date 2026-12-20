import Link from "next/link";
import { PortalShell } from "@/components/portals/portal-shell";
import { requireCookApplicantSession } from "@/lib/supabase/cook-session";

const statusContent = {
  pending: {
    title: "Your application is being reviewed",
    message:
      "Your profile is not active yet. We’ll show your cook schedule here after the RasoiGo team approves your application.",
  },
  approved: {
    title: "Your cook profile is approved",
    message: "Your schedule and confirmed customer visits are ready to view.",
  },
  rejected: {
    title: "Your application was not approved",
    message:
      "Your profile is not active. Contact RasoiGo if you have questions about the review.",
  },
} as const;

export default async function CookApplicationStatusPage() {
  const { application } = await requireCookApplicantSession();
  const status =
    application.status === "approved"
      ? statusContent.approved
      : application.status === "rejected"
        ? statusContent.rejected
        : statusContent.pending;

  return (
    <PortalShell kind="cook" section="application-status">
      <div className="border-border bg-background mt-8 max-w-2xl rounded-2xl border p-6 sm:p-8">
        <p className="text-accent text-sm font-bold capitalize">
          {application.status}
        </p>
        <h2 className="mt-3 font-serif text-3xl">{status.title}</h2>
        <p className="text-muted-foreground mt-3 leading-relaxed">
          {status.message}
        </p>
        {application.status === "rejected" && application.rejection_reason && (
          <p className="border-border mt-5 border-t pt-4 leading-relaxed">
            <span className="font-semibold">Review note:</span>{" "}
            {application.rejection_reason}
          </p>
        )}
        {application.status === "approved" && (
          <Link
            href="/cook/dashboard"
            className="bg-primary text-on-primary mt-6 inline-flex rounded-full px-5 py-3 font-bold"
          >
            View cook schedule
          </Link>
        )}
      </div>
    </PortalShell>
  );
}

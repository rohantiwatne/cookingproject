import { PortalLoginForm } from "@/components/auth/portal-login-form";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

export default function AdminLoginPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto min-h-[65vh] max-w-7xl px-5 py-12 md:px-8 md:py-20">
        <PortalLoginForm portal="admin" />
      </main>
      <SiteFooter />
    </>
  );
}

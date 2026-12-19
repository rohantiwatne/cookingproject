import { redirect } from "next/navigation";
import { CustomerProfileForm } from "@/components/portals/customer-profile-form";
import { PortalShell } from "@/components/portals/portal-shell";
import { createClient } from "@/lib/supabase/server";

export default async function CustomerProfilePage() {
  const supabase = await createClient();
  const { data: claimsData, error: claimsError } =
    await supabase.auth.getClaims();

  if (
    claimsError instanceof TypeError ||
    claimsError?.name === "AuthRetryableFetchError"
  ) {
    throw new Error(
      "Unable to verify your session with Supabase. Check that the local services are running.",
      { cause: claimsError },
    );
  }

  const userId = claimsData?.claims?.sub;
  if (typeof userId !== "string") {
    redirect("/login");
  }

  const email = claimsData?.claims?.email;
  if (typeof email !== "string") {
    throw new Error("The signed-in customer account does not have an email.");
  }

  const { data: profile, error } = await supabase
    .from("customer_profiles")
    .select("full_name")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw new Error("Unable to load your customer profile.", { cause: error });
  }

  if (!profile) {
    throw new Error("The customer profile for this account was not found.");
  }

  return (
    <PortalShell kind="customer" section="profile">
      <CustomerProfileForm initialFullName={profile.full_name} email={email} />
    </PortalShell>
  );
}

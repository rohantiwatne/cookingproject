import { describe, expect, it } from "vitest";
import { validateEnvironment } from "@/lib/validation/environment";

describe("validateEnvironment", () => {
  it("treats a blank optional service-role key as unset", () => {
    expect(
      validateEnvironment({
        NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "local-key",
        SUPABASE_SERVICE_ROLE_KEY: "",
      }).SUPABASE_SERVICE_ROLE_KEY,
    ).toBeUndefined();
  });
});

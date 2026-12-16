import { describe, expect, it } from "vitest";
import { validateEnvironment } from "@/lib/validation/environment";

describe("validateEnvironment", () => {
  it("accepts local Supabase configuration", () => {
    expect(
      validateEnvironment({
        NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "local-key",
      }).NEXT_PUBLIC_SUPABASE_URL,
    ).toBe("http://127.0.0.1:54321");
  });

  it("rejects malformed Supabase URLs", () => {
    expect(() =>
      validateEnvironment({ NEXT_PUBLIC_SUPABASE_URL: "not-a-url" }),
    ).toThrow();
  });
});

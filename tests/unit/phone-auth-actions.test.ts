import { beforeEach, describe, expect, it, vi } from "vitest";

const { createClientMock, redirectMock } = vi.hoisted(() => ({
  createClientMock: vi.fn(),
  redirectMock: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: createClientMock,
}));

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
}));

import {
  resendPhoneOtp,
  sendPhoneOtp,
  verifyPhoneOtp,
} from "@/app/actions/phone-auth";

function createSupabaseMock({
  requestError = null,
  verificationError = null,
  profile = { user_id: "customer-id" },
}: {
  requestError?: { code: string } | null;
  verificationError?: { code: string } | null;
  profile?: { user_id: string } | null;
} = {}) {
  const query = {
    select: vi.fn(),
    eq: vi.fn(),
    maybeSingle: vi.fn().mockResolvedValue({ data: profile, error: null }),
  };
  query.select.mockReturnValue(query);
  query.eq.mockReturnValue(query);

  return {
    auth: {
      signInWithOtp: vi.fn().mockResolvedValue({ error: requestError }),
      verifyOtp: vi.fn().mockResolvedValue({
        data: {
          session: { access_token: "test-session" },
          user: { id: "customer-id", phone: "+919876543210" },
        },
        error: verificationError,
      }),
      signOut: vi.fn().mockResolvedValue({ error: null }),
    },
    from: vi.fn(() => query),
  };
}

function customerFormData(phone: string, token?: string) {
  const formData = new FormData();
  formData.set("fullName", "Asha Rao");
  formData.set("phone", phone);
  if (token) formData.set("token", token);
  return formData;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("customer phone authentication actions", () => {
  it("requests a Supabase OTP for a valid new customer", async () => {
    const supabase = createSupabaseMock();
    createClientMock.mockResolvedValue(supabase);

    const state = await sendPhoneOtp(
      "customer",
      "register",
      {},
      customerFormData("9876543210"),
    );

    expect(state.status).toBe("sent");
    expect(supabase.auth.signInWithOtp).toHaveBeenCalledWith({
      phone: "+919876543210",
      options: {
        shouldCreateUser: true,
        data: { account_type: "customer", full_name: "Asha Rao" },
      },
    });
  });

  it("rejects an invalid phone before contacting Supabase", async () => {
    const state = await sendPhoneOtp(
      "customer",
      "login",
      {},
      customerFormData("12345"),
    );

    expect(state.status).toBe("error");
    expect(state.fieldErrors?.phone).toBeDefined();
    expect(createClientMock).not.toHaveBeenCalled();
  });

  it.each(["invalid_otp", "otp_expired"])(
    "returns a safe error for %s",
    async (code) => {
      const supabase = createSupabaseMock({
        verificationError: { code },
      });
      createClientMock.mockResolvedValue(supabase);

      const state = await verifyPhoneOtp(
        "customer",
        "login",
        {},
        customerFormData("9876543210", "123456"),
      );

      expect(state.status).toBe("error");
      expect(state.message).toMatch(/invalid or has expired/i);
      expect(supabase.from).not.toHaveBeenCalled();
    },
  );

  it("sends an existing customer to the dashboard after OTP verification", async () => {
    const supabase = createSupabaseMock();
    createClientMock.mockResolvedValue(supabase);

    const state = await verifyPhoneOtp(
      "customer",
      "login",
      {},
      customerFormData("9876543210", "123456"),
    );

    expect(state).toMatchObject({
      status: "success",
      redirectTo: "/customer/dashboard",
    });
  });

  it("ends a session when a verified phone has no customer profile", async () => {
    const supabase = createSupabaseMock({ profile: null });
    createClientMock.mockResolvedValue(supabase);

    const state = await verifyPhoneOtp(
      "customer",
      "login",
      {},
      customerFormData("9876543210", "123456"),
    );

    expect(state.status).toBe("error");
    expect(supabase.auth.signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("reports Supabase's resend rate limit without accepting another code", async () => {
    const supabase = createSupabaseMock({
      requestError: { code: "over_sms_send_rate_limit" },
    });
    createClientMock.mockResolvedValue(supabase);
    const formData = new FormData();
    formData.set("phone", "9876543210");

    const state = await resendPhoneOtp("customer", {}, formData);

    expect(state.status).toBe("error");
    expect(state.message).toMatch(/too many code requests/i);
  });
});

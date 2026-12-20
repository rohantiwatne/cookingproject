import { describe, expect, it, vi } from "vitest";
import {
  sendFast2SmsWhatsAppOtp,
  type Fast2SmsWhatsAppConfig,
} from "../../supabase/functions/send_sms/fast2sms.ts";

const config: Fast2SmsWhatsAppConfig = {
  apiKey: "test-api-key",
  phoneNumberId: "100594425479261",
  templateName: "rasoigo_login_otp",
  templateLanguage: "en_US",
};

describe("sendFast2SmsWhatsAppOtp", () => {
  it("uses the approved WhatsApp authentication template with Supabase's OTP", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          messages: [{ id: "wamid.test-id" }],
          request_id: "test-id",
        }),
      ),
    );

    await sendFast2SmsWhatsAppOtp(
      { phone: "+919876543210", otp: "123456" },
      config,
      fetcher,
    );

    expect(fetcher).toHaveBeenCalledWith(
      "https://www.fast2sms.com/dev/whatsapp/v26.0/100594425479261/messages",
      expect.objectContaining({
        method: "POST",
        headers: {
          Authorization: "test-api-key",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to: "919876543210",
          type: "template",
          template: {
            name: "rasoigo_login_otp",
            language: { code: "en_US" },
            components: [
              {
                type: "body",
                parameters: [{ type: "text", text: "123456" }],
              },
              {
                type: "button",
                sub_type: "url",
                index: "0",
                parameters: [{ type: "text", text: "123456" }],
              },
            ],
          },
        }),
      }),
    );
  });

  it("rejects malformed phone numbers and OTPs before calling the provider", async () => {
    const fetcher = vi.fn<typeof fetch>();

    await expect(
      sendFast2SmsWhatsAppOtp(
        { phone: "+14155552671", otp: "123456" },
        config,
        fetcher,
      ),
    ).rejects.toMatchObject({ code: "invalid_input" });
    await expect(
      sendFast2SmsWhatsAppOtp(
        { phone: "+919876543210", otp: "12a456" },
        config,
        fetcher,
      ),
    ).rejects.toMatchObject({ code: "invalid_input" });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("rejects incomplete WABA configuration before calling the provider", async () => {
    const fetcher = vi.fn<typeof fetch>();

    await expect(
      sendFast2SmsWhatsAppOtp(
        { phone: "+919876543210", otp: "123456" },
        { ...config, templateName: "RasoiGo OTP" },
        fetcher,
      ),
    ).rejects.toMatchObject({ code: "invalid_configuration" });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("surfaces provider rejection without exposing the response body", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: { message: "contains sensitive data" },
        }),
        { status: 400 },
      ),
    );

    await expect(
      sendFast2SmsWhatsAppOtp(
        { phone: "+919876543210", otp: "123456" },
        config,
        fetcher,
      ),
    ).rejects.toMatchObject({
      code: "provider_http_error",
      status: 400,
      message: "Fast2SMS WhatsApp delivery failed.",
    });
  });
});

export type Fast2SmsWhatsAppConfig = {
  apiKey: string;
  phoneNumberId: string;
  templateName: string;
  templateLanguage: string;
};

export type SmsOtp = {
  phone: string;
  otp: string;
};

export class Fast2SmsError extends Error {
  constructor(
    readonly code:
      | "invalid_input"
      | "invalid_configuration"
      | "network_error"
      | "provider_http_error"
      | "provider_rejected",
    readonly status?: number,
  ) {
    super("Fast2SMS WhatsApp delivery failed.");
    this.name = "Fast2SmsError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export async function sendFast2SmsWhatsAppOtp(
  sms: SmsOtp,
  config: Fast2SmsWhatsAppConfig,
  fetcher: typeof fetch = fetch,
) {
  if (!/^\+91[6-9]\d{9}$/.test(sms.phone) || !/^\d{6}$/.test(sms.otp)) {
    throw new Fast2SmsError("invalid_input");
  }

  if (
    !config.apiKey.trim() ||
    !/^\d+$/.test(config.phoneNumberId) ||
    !/^[a-z0-9_]+$/.test(config.templateName) ||
    !/^[a-z]{2}(?:_[A-Z]{2})?$/.test(config.templateLanguage)
  ) {
    throw new Fast2SmsError("invalid_configuration");
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 2500);
  let response: Response;

  try {
    response = await fetcher(
      `https://www.fast2sms.com/dev/whatsapp/v26.0/${config.phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: config.apiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to: sms.phone.slice(1),
          type: "template",
          template: {
            name: config.templateName,
            language: { code: config.templateLanguage },
            components: [
              {
                type: "body",
                parameters: [{ type: "text", text: sms.otp }],
              },
              {
                type: "button",
                sub_type: "url",
                index: "0",
                parameters: [{ type: "text", text: sms.otp }],
              },
            ],
          },
        }),
        signal: controller.signal,
      },
    );
  } catch {
    throw new Fast2SmsError("network_error");
  } finally {
    clearTimeout(timeoutId);
  }

  if (!response.ok) {
    throw new Fast2SmsError("provider_http_error", response.status);
  }

  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new Fast2SmsError("provider_rejected", response.status);
  }

  if (
    !isRecord(result) ||
    !Array.isArray(result.messages) ||
    result.messages.length === 0 ||
    !isRecord(result.messages[0]) ||
    typeof result.messages[0].id !== "string"
  ) {
    throw new Fast2SmsError("provider_rejected", response.status);
  }
}

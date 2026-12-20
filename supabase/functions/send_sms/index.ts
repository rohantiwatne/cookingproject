import { Webhook } from "https://esm.sh/standardwebhooks@1.0.0";
import {
  Fast2SmsError,
  sendFast2SmsWhatsAppOtp,
  type Fast2SmsWhatsAppConfig,
} from "./fast2sms.ts";

type SmsHookPayload = {
  user?: { phone?: unknown };
  sms?: { otp?: unknown };
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readSms(payload: unknown) {
  if (!isRecord(payload)) return null;
  const user = payload.user as SmsHookPayload["user"];
  const sms = payload.sms as SmsHookPayload["sms"];
  if (!isRecord(user) || !isRecord(sms)) return null;

  const phone = user.phone;
  const otp = sms.otp;
  if (
    typeof phone !== "string" ||
    !/^\+91[6-9]\d{9}$/.test(phone) ||
    typeof otp !== "string" ||
    !/^\d{6}$/.test(otp)
  ) {
    return null;
  }

  return { phone, otp };
}

function errorResponse(status: number, message: string) {
  return new Response(
    JSON.stringify({ error: { http_code: status, message } }),
    {
      status,
      headers: { "Content-Type": "application/json" },
    },
  );
}

function verifyHookPayload(body: string, headers: Record<string, string>) {
  const configuredSecrets = Deno.env.get("SEND_SMS_HOOK_SECRET");
  if (!configuredSecrets) return null;

  for (const configuredSecret of configuredSecrets.split("|")) {
    const secret = configuredSecret.trim();
    if (!secret.startsWith("v1,whsec_")) continue;

    try {
      return new Webhook(secret.slice("v1,whsec_".length)).verify(
        body,
        headers,
      );
    } catch {
      continue;
    }
  }

  return null;
}

function getFast2SmsConfig(): Fast2SmsWhatsAppConfig | null {
  const apiKey = Deno.env.get("FAST2SMS_API_KEY");
  const phoneNumberId = Deno.env.get("FAST2SMS_WHATSAPP_PHONE_NUMBER_ID");
  const templateName = Deno.env.get("FAST2SMS_WHATSAPP_TEMPLATE_NAME");
  const templateLanguage = Deno.env.get("FAST2SMS_WHATSAPP_TEMPLATE_LANGUAGE");
  if (!apiKey || !phoneNumberId || !templateName || !templateLanguage) {
    return null;
  }
  return { apiKey, phoneNumberId, templateName, templateLanguage };
}

Deno.serve(async (request) => {
  if (request.method !== "POST") {
    return errorResponse(405, "Only POST requests are accepted.");
  }

  const body = await request.text();
  if (body.length > 20_000) {
    return errorResponse(413, "The request is too large.");
  }

  const payload = verifyHookPayload(body, Object.fromEntries(request.headers));
  if (!payload) {
    console.warn(JSON.stringify({ event: "auth_hook_signature_rejected" }));
    return errorResponse(403, "The SMS hook request could not be verified.");
  }

  const sms = readSms(payload);
  if (!sms) {
    console.warn(JSON.stringify({ event: "auth_hook_payload_rejected" }));
    return errorResponse(400, "The SMS hook request is invalid.");
  }

  const config = getFast2SmsConfig();
  if (!config) {
    console.error(
      JSON.stringify({ event: "whatsapp_provider_configuration_missing" }),
    );
    return errorResponse(500, "WhatsApp delivery is not configured.");
  }

  try {
    await sendFast2SmsWhatsAppOtp(sms, config);
  } catch (error) {
    const failure =
      error instanceof Fast2SmsError
        ? { code: error.code, status: error.status }
        : { code: "unexpected_error" };
    console.error(
      JSON.stringify({ event: "whatsapp_delivery_failed", ...failure }),
    );
    return errorResponse(502, "WhatsApp could not deliver the code.");
  }

  return Response.json({});
});

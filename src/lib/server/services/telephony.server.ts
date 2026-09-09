import { createHmac, timingSafeEqual } from "node:crypto";

import { getTelephonyConfig } from "../provider-config.server";
import {
  ProviderNotConfiguredError,
  ProviderRequestError,
  type CallAction,
  type CallStatusEvent,
  type IncomingCallEvent,
  type TelephonyService,
} from "./types";

function asRecord(payload: unknown): Record<string, unknown> {
  if (!payload || typeof payload !== "object") {
    throw new ProviderRequestError("telephony", 400, "Invalid webhook payload", false);
  }
  return payload as Record<string, unknown>;
}

function str(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function requireStr(value: unknown, field: string): string {
  const found = str(value);
  if (!found) {
    throw new ProviderRequestError("telephony", 400, `Missing webhook field: ${field}`, false);
  }
  return found;
}

function normaliseStatus(value: string | undefined): CallStatusEvent["status"] {
  switch ((value ?? "").toLowerCase()) {
    case "ringing":
    case "initiated":
      return "ringing";
    case "answered":
    case "in-progress":
    case "in_progress":
      return "answered";
    case "completed":
    case "ended":
    case "hangup":
      return "completed";
    case "no-answer":
    case "no_answer":
      return "no_answer";
    case "busy":
      return "busy";
    default:
      return "failed";
  }
}

function verifyHmac(secret: string, signature: string | null, rawBody: string): boolean {
  if (!signature) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  const provided = signature.replace(/^sha256=/i, "").trim();
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(provided, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/**
 * Generic JSON telephony adapter.
 *
 * Expects the provider to POST JSON and accepts an HMAC-SHA256 signature of the
 * raw body in `x-telephony-signature`. Responds with a normalised JSON action
 * list that a provider-side bridge translates into media commands.
 */
class GenericTelephonyAdapter implements TelephonyService {
  readonly provider: string;
  private readonly config = getTelephonyConfig();

  constructor() {
    this.provider = this.config.provider;
  }

  isConfigured() {
    return this.config.configured;
  }

  async verifyWebhook(request: Request, rawBody: string): Promise<boolean> {
    const secret = this.config.webhookSecret;
    if (!secret) return false;
    return verifyHmac(
      secret,
      request.headers.get("x-telephony-signature") ?? request.headers.get("x-signature"),
      rawBody,
    );
  }

  parseIncomingCall(payload: unknown): IncomingCallEvent {
    const body = asRecord(payload);
    return {
      providerCallId: requireStr(body["call_id"] ?? body["CallSid"], "call_id"),
      from: requireStr(body["from"] ?? body["From"], "from"),
      to: requireStr(body["to"] ?? body["To"], "to"),
      receivedAt: new Date(),
      raw: payload,
    };
  }

  parseCallStatus(payload: unknown): CallStatusEvent {
    const body = asRecord(payload);
    const duration = body["duration"] ?? body["CallDuration"];
    return {
      providerCallId: requireStr(body["call_id"] ?? body["CallSid"], "call_id"),
      status: normaliseStatus(str(body["status"] ?? body["CallStatus"])),
      durationSeconds: duration === undefined ? undefined : Number(duration) || 0,
      recordingUrl: str(body["recording_url"] ?? body["RecordingUrl"]),
      raw: payload,
    };
  }

  buildCallResponse(actions: CallAction[], options: { recordCall: boolean }): Response {
    return Response.json({ record: options.recordCall, actions });
  }

  private async call(path: string, body: unknown): Promise<void> {
    if (!this.isConfigured() || !this.config.apiBaseUrl) {
      throw new ProviderNotConfiguredError("telephony", [
        "TELEPHONY_API_KEY",
        "TELEPHONY_ACCOUNT_ID",
        "TELEPHONY_API_BASE_URL",
      ]);
    }
    const response = await fetch(`${this.config.apiBaseUrl.replace(/\/$/, "")}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.config.apiKey}`,
        "X-Account-Id": this.config.accountId ?? "",
      },
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      throw new ProviderRequestError(
        "telephony",
        response.status,
        `Telephony request failed (${response.status})`,
        response.status === 429 || response.status >= 500,
      );
    }
  }

  async transferCall(providerCallId: string, to: string) {
    await this.call("/calls/transfer", { call_id: providerCallId, to });
  }

  async endCall(providerCallId: string) {
    await this.call("/calls/hangup", { call_id: providerCallId });
  }

  async testConnection(): Promise<{ ok: boolean; detail: string }> {
    if (!this.isConfigured()) {
      return { ok: false, detail: "Credentials are not configured" };
    }
    if (!this.config.apiBaseUrl) {
      return { ok: false, detail: "TELEPHONY_API_BASE_URL is not set" };
    }
    try {
      const response = await fetch(`${this.config.apiBaseUrl.replace(/\/$/, "")}/account`, {
        headers: {
          Authorization: `Bearer ${this.config.apiKey}`,
          "X-Account-Id": this.config.accountId ?? "",
        },
      });
      return response.ok
        ? { ok: true, detail: `Connected to ${this.provider}` }
        : { ok: false, detail: `Provider responded with ${response.status}` };
    } catch (error) {
      return { ok: false, detail: error instanceof Error ? error.message : "Unknown error" };
    }
  }
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Twilio-compatible adapter: verifies an HMAC secret and answers with TwiML. */
class TwilioTelephonyAdapter extends GenericTelephonyAdapter {
  override buildCallResponse(actions: CallAction[], options: { recordCall: boolean }): Response {
    const parts: string[] = [];
    if (options.recordCall) parts.push('<Record recordingStatusCallback="/api/public/calls/status" />');
    for (const action of actions) {
      if (action.type === "speak") {
        const lang = action.language === "en" ? "en-IN" : "hi-IN";
        if (action.expectReply) {
          parts.push(
            `<Gather input="speech" language="${lang}" speechTimeout="auto" action="/api/public/calls/turn" method="POST"><Say language="${lang}">${escapeXml(action.text)}</Say></Gather>`,
          );
        } else {
          parts.push(`<Say language="${lang}">${escapeXml(action.text)}</Say>`);
        }
      } else if (action.type === "transfer") {
        if (action.message) parts.push(`<Say language="hi-IN">${escapeXml(action.message)}</Say>`);
        parts.push(`<Dial>${escapeXml(action.to)}</Dial>`);
      } else {
        if (action.message) parts.push(`<Say language="hi-IN">${escapeXml(action.message)}</Say>`);
        parts.push("<Hangup />");
      }
    }
    return new Response(`<?xml version="1.0" encoding="UTF-8"?><Response>${parts.join("")}</Response>`, {
      headers: { "Content-Type": "text/xml; charset=utf-8" },
    });
  }
}

export function getTelephonyService(): TelephonyService {
  const { provider } = getTelephonyConfig();
  switch (provider.toLowerCase()) {
    case "twilio":
    case "exotel":
    case "plivo":
      return new TwilioTelephonyAdapter();
    default:
      return new GenericTelephonyAdapter();
  }
}

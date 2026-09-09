/**
 * Provider credential configuration.
 *
 * All credentials come from environment variables and are read ONLY on the
 * server, inside handlers (never at module scope — env is injected per request
 * in the edge runtime). Nothing here is ever sent to the browser except the
 * boolean "configured" flags exposed by getProviderStatus().
 */

export type ProviderKind = "telephony" | "stt" | "llm" | "tts";

export interface TelephonyConfig {
  provider: string;
  apiKey: string | null;
  accountId: string | null;
  apiBaseUrl: string | null;
  webhookSecret: string | null;
  configured: boolean;
}

export interface ApiProviderConfig {
  provider: string;
  apiKey: string | null;
  apiBaseUrl: string | null;
  model: string | null;
  configured: boolean;
}

const env = (name: string): string | null => {
  const value = process.env[name];
  return value && value.trim().length > 0 ? value.trim() : null;
};

export function getTelephonyConfig(): TelephonyConfig {
  const apiKey = env("TELEPHONY_API_KEY");
  const accountId = env("TELEPHONY_ACCOUNT_ID");
  return {
    provider: env("TELEPHONY_PROVIDER") ?? "generic",
    apiKey,
    accountId,
    apiBaseUrl: env("TELEPHONY_API_BASE_URL"),
    webhookSecret: env("TELEPHONY_WEBHOOK_SECRET"),
    configured: Boolean(apiKey && accountId),
  };
}

export function getSttConfig(): ApiProviderConfig {
  const apiKey = env("STT_API_KEY");
  return {
    provider: env("STT_PROVIDER") ?? "lovable",
    apiKey,
    apiBaseUrl: env("STT_API_BASE_URL"),
    model: env("STT_MODEL") ?? "google/gemini-3.5-transcribe",
    // The Lovable AI Gateway is available without a user-supplied key.
    configured: Boolean(apiKey) || (env("STT_PROVIDER") ?? "lovable") === "lovable",
  };
}

export function getLlmConfig(): ApiProviderConfig {
  const apiKey = env("LLM_API_KEY") ?? env("LOVABLE_API_KEY");
  return {
    provider: env("LLM_PROVIDER") ?? "lovable",
    apiKey,
    apiBaseUrl: env("LLM_API_BASE_URL") ?? "https://ai.gateway.lovable.dev/v1",
    model: env("LLM_MODEL"),
    configured: Boolean(apiKey),
  };
}

export function getTtsConfig(): ApiProviderConfig {
  const apiKey = env("TTS_API_KEY") ?? env("LOVABLE_API_KEY");
  return {
    provider: env("TTS_PROVIDER") ?? "lovable",
    apiKey,
    apiBaseUrl: env("TTS_API_BASE_URL") ?? "https://ai.gateway.lovable.dev/v1",
    model: env("TTS_MODEL") ?? "openai/gpt-4o-mini-tts",
    configured: Boolean(apiKey),
  };
}

export interface ProviderStatus {
  kind: ProviderKind;
  provider: string;
  configured: boolean;
  requiredEnv: string[];
}

/** Safe for the dashboard: booleans and names only, never secret values. */
export function getProviderStatus(): ProviderStatus[] {
  const telephony = getTelephonyConfig();
  const stt = getSttConfig();
  const llm = getLlmConfig();
  const tts = getTtsConfig();
  return [
    {
      kind: "telephony",
      provider: telephony.provider,
      configured: telephony.configured,
      requiredEnv: ["TELEPHONY_API_KEY", "TELEPHONY_ACCOUNT_ID", "TELEPHONY_WEBHOOK_SECRET"],
    },
    { kind: "stt", provider: stt.provider, configured: stt.configured, requiredEnv: ["STT_API_KEY"] },
    { kind: "llm", provider: llm.provider, configured: llm.configured, requiredEnv: ["LLM_API_KEY"] },
    { kind: "tts", provider: tts.provider, configured: tts.configured, requiredEnv: ["TTS_API_KEY"] },
  ];
}

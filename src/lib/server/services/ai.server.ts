import { createOpenAI } from "@ai-sdk/openai";
import { streamText } from "ai";

import { getLlmConfig } from "../provider-config.server";
import {
  ProviderNotConfiguredError,
  ProviderRequestError,
  type AiService,
  type AiTurnResult,
  type CollectedLead,
  type ConversationTurn,
  type SupportedLanguage,
} from "./types";

const DEFAULT_MODEL = "openai/gpt-6-astra";
const LANGS: SupportedLanguage[] = ["hi", "hinglish", "en"];

function createRunIdFetch() {
  let runId: string | undefined;
  return async (input: RequestInfo | URL, init?: RequestInit) => {
    const headers = new Headers(init?.headers);
    if (runId && !headers.has("X-Lovable-AIG-Run-ID")) headers.set("X-Lovable-AIG-Run-ID", runId);
    const response = await fetch(input, { ...init, headers });
    runId ??= response.headers.get("X-Lovable-AIG-Run-ID")?.trim() || undefined;
    return response;
  };
}

const OUTPUT_CONTRACT = `
Respond with ONLY one JSON object (no markdown) with exactly these keys:
{
 "reply": string,            // what you will say next on the phone (short, one question at most)
 "language": "hi"|"hinglish"|"en", // language of your reply
 "intent": string,           // advertising_inquiry | services | pricing | packages | business_promotion | existing_customer | callback_request | general_information | human_request | other
 "lead": {"name":string|null,"business_name":string|null,"business_category":string|null,"location":string|null,"advertising_requirement":string|null,"budget":string|null,"preferred_callback_time":string|null},
 "leadReady": boolean,       // true only after the caller CONFIRMED the summarised details
 "callbackRequested": boolean,
 "humanRequested": boolean,
 "endCall": boolean,         // true when the conversation is naturally finished
 "summary": string|null,     // one-line English summary of the call so far
 "outcome": string|null      // lead_captured | information_provided | callback_requested | human_requested | not_interested | spam | null
}
Carry forward every lead field already known; use null for unknown fields.`;

function parseResult(text: string, fallbackLang: SupportedLanguage): AiTurnResult {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) throw new ProviderRequestError("llm", 502, "AI returned no structured reply", true);
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(match[0]) as Record<string, unknown>;
  } catch {
    throw new ProviderRequestError("llm", 502, "AI returned malformed JSON", true);
  }
  const reply = typeof data["reply"] === "string" ? data["reply"].trim() : "";
  if (!reply) throw new ProviderRequestError("llm", 502, "AI returned an empty reply", true);
  const lang = LANGS.includes(data["language"] as SupportedLanguage)
    ? (data["language"] as SupportedLanguage)
    : fallbackLang;
  const rawLead = (data["lead"] ?? {}) as Record<string, unknown>;
  const lead: CollectedLead = {};
  for (const key of [
    "name",
    "business_name",
    "business_category",
    "location",
    "advertising_requirement",
    "budget",
    "preferred_callback_time",
  ] as const) {
    const v = rawLead[key];
    lead[key] = typeof v === "string" && v.trim() ? v.trim().slice(0, 500) : null;
  }
  return {
    reply: reply.slice(0, 1200),
    language: lang,
    intent: typeof data["intent"] === "string" ? data["intent"] : "other",
    lead,
    leadReady: data["leadReady"] === true,
    callbackRequested: data["callbackRequested"] === true,
    humanRequested: data["humanRequested"] === true,
    endCall: data["endCall"] === true,
    summary: typeof data["summary"] === "string" ? data["summary"] : null,
    outcome: typeof data["outcome"] === "string" ? data["outcome"] : null,
  };
}

class GatewayAiAdapter implements AiService {
  readonly provider: string;
  private readonly config = getLlmConfig();

  constructor() {
    this.provider = this.config.provider;
  }

  isConfigured() {
    return this.config.configured;
  }

  async respond(input: {
    systemPrompt: string;
    history: ConversationTurn[];
    callerText: string;
    knownLead: CollectedLead;
    callerPhone: string;
    model?: string | null;
  }): Promise<AiTurnResult> {
    if (!this.config.apiKey) throw new ProviderNotConfiguredError("llm", ["LLM_API_KEY"]);
    const requested = input.model ?? this.config.model;
    const model = requested && requested.startsWith("openai/") ? requested : DEFAULT_MODEL;

    const openai = createOpenAI({
      apiKey: this.config.apiKey,
      baseURL: (this.config.apiBaseUrl ?? "https://ai.gateway.lovable.dev/v1").replace(/\/$/, ""),
      headers: { "Lovable-API-Key": this.config.apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
      fetch: createRunIdFetch(),
    });

    const messages = [
      ...input.history.map((t) => ({
        role: t.speaker === "caller" ? ("user" as const) : ("assistant" as const),
        content: t.text,
      })),
      { role: "user" as const, content: input.callerText },
    ];

    const system = `${input.systemPrompt}

CALLER PHONE (already known, never ask): ${input.callerPhone}
LEAD DETAILS ALREADY KNOWN (never ask again): ${JSON.stringify(input.knownLead)}
${OUTPUT_CONTRACT}`;

    let streamError: unknown = null;
    const result = streamText({
      model: openai.responses(model),
      system,
      messages,
      onError: ({ error }) => {
        streamError = error;
      },
      providerOptions: {
        openai: {
          forceReasoning: true,
          reasoningEffort: "low",
          reasoningSummary: "auto",
          store: false,
          include: ["reasoning.encrypted_content"],
        },
      },
    });

    const text = await result.text;
    if (streamError) {
      const status =
        typeof streamError === "object" && streamError && "statusCode" in streamError
          ? Number((streamError as { statusCode: unknown }).statusCode) || 502
          : 502;
      throw new ProviderRequestError(
        "llm",
        status,
        `AI request failed (${status})`,
        status === 429 || status >= 500,
      );
    }
    return parseResult(text, input.history.at(-1)?.language ?? "hi");
  }
}

export function getAiService(): AiService {
  return new GatewayAiAdapter();
}

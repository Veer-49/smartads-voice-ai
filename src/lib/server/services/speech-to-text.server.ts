import { getSttConfig } from "../provider-config.server";
import {
  ProviderNotConfiguredError,
  ProviderRequestError,
  type SpeechToTextService,
  type SupportedLanguage,
  type TranscriptionResult,
} from "./types";

const DEVANAGARI = /[\u0900-\u097F]/;
const HINGLISH_HINTS =
  /\b(hai|kya|nahi|karna|chahiye|mera|apna|bhai|paisa|kitna|acha|thik|batao|karwana)\b/i;

/** Heuristic language tag used for transcript rows and reply-language selection. */
export function detectLanguage(text: string): SupportedLanguage {
  if (DEVANAGARI.test(text)) return "hi";
  if (HINGLISH_HINTS.test(text)) return "hinglish";
  return "en";
}

/** Speech-to-text through the Lovable AI Gateway transcription endpoint. */
class GatewaySttAdapter implements SpeechToTextService {
  readonly provider: string;
  private readonly config = getSttConfig();

  constructor() {
    this.provider = this.config.provider;
  }

  isConfigured() {
    return Boolean(this.config.apiKey ?? process.env["LOVABLE_API_KEY"]);
  }

  async transcribe(audio: Blob, options?: { language?: string }): Promise<TranscriptionResult> {
    const key = this.config.apiKey ?? process.env["LOVABLE_API_KEY"];
    if (!key) throw new ProviderNotConfiguredError("stt", ["STT_API_KEY"]);
    if (audio.size < 2048) {
      throw new ProviderRequestError("stt", 400, "Audio clip is empty or too short", false);
    }

    const form = new FormData();
    form.append("model", this.config.model ?? "google/gemini-3.5-transcribe");
    form.append("file", audio, "recording.wav");
    if (options?.language) form.append("language", options.language);

    const base = this.config.apiBaseUrl ?? "https://ai.gateway.lovable.dev/v1";
    const response = await fetch(`${base.replace(/\/$/, "")}/audio/transcriptions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}` },
      body: form,
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      throw new ProviderRequestError(
        "stt",
        response.status,
        `Transcription failed (${response.status}) ${detail.slice(0, 200)}`,
        response.status === 429 || response.status >= 500,
      );
    }

    const payload = (await response.json()) as { text?: string };
    const text = (payload.text ?? "").trim();
    return { text, language: detectLanguage(text), raw: payload };
  }
}

export function getSpeechToTextService(): SpeechToTextService {
  return new GatewaySttAdapter();
}

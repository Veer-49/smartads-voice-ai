import { getTtsConfig } from "../provider-config.server";
import {
  ProviderNotConfiguredError,
  ProviderRequestError,
  type SpeechAudio,
  type TextToSpeechService,
} from "./types";

/** Hindi-capable text-to-speech through the Lovable AI Gateway speech endpoint. */
class GatewayTtsAdapter implements TextToSpeechService {
  readonly provider: string;
  private readonly config = getTtsConfig();

  constructor() {
    this.provider = this.config.provider;
  }

  isConfigured() {
    return Boolean(this.config.apiKey ?? process.env["LOVABLE_API_KEY"]);
  }

  async synthesize(
    text: string,
    options?: { language?: string; voice?: string },
  ): Promise<SpeechAudio> {
    const key = this.config.apiKey ?? process.env["LOVABLE_API_KEY"];
    if (!key) throw new ProviderNotConfiguredError("tts", ["TTS_API_KEY"]);
    if (!text.trim()) throw new ProviderRequestError("tts", 400, "Nothing to speak", false);

    const base = this.config.apiBaseUrl ?? "https://ai.gateway.lovable.dev/v1";
    const response = await fetch(`${base.replace(/\/$/, "")}/audio/speech`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: this.config.model ?? "openai/gpt-4o-mini-tts",
        input: text,
        voice: options?.voice ?? "alloy",
        response_format: "mp3",
        stream_format: "audio",
        instructions:
          options?.language === "en"
            ? "Speak clear Indian English in a calm, friendly, professional receptionist tone."
            : "Speak natural conversational Hindi in a calm, friendly, professional receptionist tone.",
      }),
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      throw new ProviderRequestError(
        "tts",
        response.status,
        `Speech synthesis failed (${response.status}) ${detail.slice(0, 200)}`,
        response.status === 429 || response.status >= 500,
      );
    }

    return {
      audio: await response.arrayBuffer(),
      contentType: response.headers.get("content-type") ?? "audio/mpeg",
    };
  }
}

export function getTextToSpeechService(): TextToSpeechService {
  return new GatewayTtsAdapter();
}

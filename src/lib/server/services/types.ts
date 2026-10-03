/**
 * Provider-agnostic service interfaces for the voice pipeline.
 *
 *   Customer speaks -> Telephony -> SpeechToText -> AIService -> TextToSpeech -> caller
 *
 * Business logic depends only on these interfaces, so a provider can be swapped
 * by adding an adapter and changing an environment variable.
 */

export type SupportedLanguage = "hi" | "hinglish" | "en";

export class ProviderNotConfiguredError extends Error {
  constructor(
    public readonly kind: string,
    public readonly requiredEnv: string[],
  ) {
    super(`${kind} provider is not configured. Missing: ${requiredEnv.join(", ")}`);
    this.name = "ProviderNotConfiguredError";
  }
}

export class ProviderRequestError extends Error {
  constructor(
    public readonly kind: string,
    public readonly status: number,
    message: string,
    public readonly retryable: boolean,
  ) {
    super(message);
    this.name = "ProviderRequestError";
  }
}

/* ------------------------------- Telephony ------------------------------- */

export interface IncomingCallEvent {
  providerCallId: string;
  from: string;
  to: string;
  receivedAt: Date;
  raw: unknown;
}

export interface CallStatusEvent {
  providerCallId: string;
  status: "ringing" | "answered" | "completed" | "failed" | "no_answer" | "busy";
  durationSeconds?: number | undefined;
  recordingUrl?: string | undefined;
  raw: unknown;
}

/** Instruction returned to the telephony provider for the current call leg. */
export type CallAction =
  | { type: "speak"; text: string; language: SupportedLanguage; expectReply: boolean }
  | { type: "transfer"; to: string; message?: string }
  | { type: "hangup"; message?: string };

export interface TelephonyService {
  readonly provider: string;
  isConfigured(): boolean;
  /** Verify the authenticity of an inbound webhook before any processing. */
  verifyWebhook(request: Request, rawBody: string): Promise<boolean>;
  parseIncomingCall(payload: unknown): IncomingCallEvent;
  parseCallStatus(payload: unknown): CallStatusEvent;
  /** Serialise call actions into the provider's own response format. */
  buildCallResponse(actions: CallAction[], options: { recordCall: boolean }): Response;
  transferCall(providerCallId: string, to: string): Promise<void>;
  endCall(providerCallId: string): Promise<void>;
  testConnection(): Promise<{ ok: boolean; detail: string }>;
}

/* ----------------------------- Speech-to-text ---------------------------- */

export interface TranscriptionResult {
  text: string;
  language: SupportedLanguage;
  raw?: unknown;
}

export interface SpeechToTextService {
  readonly provider: string;
  isConfigured(): boolean;
  transcribe(audio: Blob, options?: { language?: string }): Promise<TranscriptionResult>;
}

/* --------------------------------- AI ----------------------------------- */

export interface ConversationTurn {
  speaker: "caller" | "ai";
  text: string;
  language?: SupportedLanguage;
}

export interface CollectedLead {
  name?: string | null;
  business_name?: string | null;
  business_category?: string | null;
  location?: string | null;
  advertising_requirement?: string | null;
  budget?: string | null;
  preferred_callback_time?: string | null;
}

export interface AiTurnResult {
  reply: string;
  language: SupportedLanguage;
  intent: string;
  lead: CollectedLead;
  leadReady: boolean;
  callbackRequested: boolean;
  humanRequested: boolean;
  endCall: boolean;
  summary?: string | null;
  outcome?: string | null;
}

export interface AiService {
  readonly provider: string;
  isConfigured(): boolean;
  respond(input: {
    systemPrompt: string;
    history: ConversationTurn[];
    callerText: string;
    knownLead: CollectedLead;
    callerPhone: string;
    model?: string | null;
  }): Promise<AiTurnResult>;
}

/* ----------------------------- Text-to-speech --------------------------- */

export interface SpeechAudio {
  audio: ArrayBuffer;
  contentType: string;
}

export interface TextToSpeechService {
  readonly provider: string;
  isConfigured(): boolean;
  synthesize(text: string, options?: { language?: SupportedLanguage; voice?: string }): Promise<SpeechAudio>;
}

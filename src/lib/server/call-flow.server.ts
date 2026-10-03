/**
 * Voice call orchestration (server-only). Webhook routes call into these
 * functions. Routing is decided here via decideRouting — never by the client.
 */
import { decideRouting, getZonedNow, DEFAULT_TIMEZONE } from "../business-hours";
import { buildSystemPrompt } from "./prompt";
import { getAiService } from "./services/ai.server";
import { detectLanguage, getSpeechToTextService } from "./services/speech-to-text.server";
import { getTelephonyService } from "./services/telephony.server";
import type { TablesUpdate } from "@/integrations/supabase/types";
import {
  ProviderNotConfiguredError,
  type CallAction,
  type CollectedLead,
  type ConversationTurn,
  type SupportedLanguage,
} from "./services/types";

type Admin = (typeof import("@/integrations/supabase/client.server"))["supabaseAdmin"];

async function db(): Promise<Admin> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

const FALLBACK_HI =
  "माफ़ कीजिए, अभी तकनीकी समस्या आ रही है। हमारी टीम कार्य समय में आपसे संपर्क करेगी। धन्यवाद।";
const FALLBACK_EN =
  "Sorry, we are facing a technical issue right now. The SmartAds team will contact you during working hours. Thank you.";

export async function readPayload(request: Request): Promise<{ raw: string; data: unknown }> {
  const raw = await request.text();
  if (raw.length > 200_000) throw new Error("Payload too large");
  const type = request.headers.get("content-type") ?? "";
  if (type.includes("application/x-www-form-urlencoded")) {
    return { raw, data: Object.fromEntries(new URLSearchParams(raw)) };
  }
  try {
    return { raw, data: raw ? JSON.parse(raw) : {} };
  } catch {
    throw new Error("Invalid JSON");
  }
}

export async function loadRoutingConfig() {
  const sb = await db();
  const [settings, hours, holidays] = await Promise.all([
    sb.from("ai_settings").select("*").limit(1).maybeSingle(),
    sb.from("working_hours").select("*").order("day_of_week"),
    sb.from("holidays").select("*"),
  ]);
  if (settings.error) throw settings.error;
  if (hours.error) throw hours.error;
  if (holidays.error) throw holidays.error;
  return { settings: settings.data, hours: hours.data ?? [], holidays: holidays.data ?? [] };
}

export async function currentRouting(at?: Date) {
  const { settings, hours, holidays } = await loadRoutingConfig();
  return decideRouting({
    ...(at ? { at } : {}),
    workingHours: hours,
    holidays,
    aiEnabled: settings?.enabled ?? false,
  });
}

async function touchPhoneNumber(to: string, field: "last_webhook_at" | "last_call_at") {
  const sb = await db();
  await sb
    .from("phone_numbers")
    .update(field === "last_call_at" ? { last_call_at: new Date().toISOString(), webhook_status: "receiving", last_error: null } : { last_webhook_at: new Date().toISOString(), webhook_status: "receiving", last_error: null })
    .eq("phone_number", to);
}

/* ------------------------------ Incoming call ----------------------------- */

export async function handleIncomingCall(request: Request): Promise<Response> {
  const telephony = getTelephonyService();
  let payload: { raw: string; data: unknown };
  try {
    payload = await readPayload(request);
  } catch {
    return Response.json({ error: "Invalid payload" }, { status: 400 });
  }
  if (!(await telephony.verifyWebhook(request, payload.raw))) {
    return Response.json({ error: "Invalid webhook signature" }, { status: 401 });
  }

  const event = telephony.parseIncomingCall(payload.data);
  const sb = await db();
  await touchPhoneNumber(event.to, "last_webhook_at");

  const { settings, hours, holidays } = await loadRoutingConfig();
  const decision = decideRouting({
    workingHours: hours,
    holidays,
    aiEnabled: settings?.enabled ?? false,
  });

  // Phone number-level AI routing switch.
  const { data: number } = await sb
    .from("phone_numbers")
    .select("ai_routing_enabled")
    .eq("phone_number", event.to)
    .maybeSingle();
  let routing = decision.routing;
  if (routing === "ai" && number && !number.ai_routing_enabled) routing = "voicemail";

  // Idempotent on provider retries.
  const { data: call, error } = await sb
    .from("calls")
    .upsert(
      {
        provider_call_id: event.providerCallId,
        provider: telephony.provider,
        caller_phone: event.from,
        to_number: event.to,
        routing_type: routing,
        language: settings?.primary_language ?? "hi",
        status: "in_progress",
        start_time: event.receivedAt.toISOString(),
      },
      { onConflict: "provider_call_id" },
    )
    .select("id")
    .single();
  if (error || !call) {
    console.error("call insert failed", error);
    return telephony.buildCallResponse([{ type: "hangup", message: FALLBACK_HI }], {
      recordCall: false,
    });
  }
  await touchPhoneNumber(event.to, "last_call_at");

  const recordCall = settings?.recording_enabled ?? false;
  const teamNumber = settings?.human_transfer_number ?? null;

  if (routing === "human") {
    if (!teamNumber) {
      await sb
        .from("calls")
        .update({ error_message: "No team number configured (AI Voice Agent → Human Transfer number)" })
        .eq("id", call.id);
      return telephony.buildCallResponse(
        [{ type: "hangup", message: "SmartAds में कॉल करने के लिए धन्यवाद। कृपया थोड़ी देर बाद पुनः कॉल करें।" }],
        { recordCall },
      );
    }
    return telephony.buildCallResponse([{ type: "transfer", to: teamNumber }], { recordCall });
  }

  if (routing === "voicemail" || !settings) {
    await sb.from("calls").update({ outcome: "callback_requested", follow_up_required: true }).eq("id", call.id);
    await sb.from("follow_ups").insert({
      call_id: call.id,
      phone: event.from,
      notes: `Missed call — ${decision.reason}`,
    });
    return telephony.buildCallResponse(
      [{ type: "hangup", message: "SmartAds में कॉल करने के लिए धन्यवाद। हमारी टीम कार्य समय में आपसे संपर्क करेगी।" }],
      { recordCall },
    );
  }

  const lang = (settings.primary_language as SupportedLanguage) ?? "hi";
  if (settings.transcript_enabled) {
    await sb.from("call_transcripts").insert({ call_id: call.id, speaker: "ai", text: settings.greeting, language: lang });
  }
  return telephony.buildCallResponse(
    [{ type: "speak", text: settings.greeting, language: lang, expectReply: true }],
    { recordCall },
  );
}

/* ------------------------------ Conversation turn ------------------------- */

export async function handleCallTurn(request: Request): Promise<Response> {
  const telephony = getTelephonyService();
  let payload: { raw: string; data: unknown };
  try {
    payload = await readPayload(request);
  } catch {
    return Response.json({ error: "Invalid payload" }, { status: 400 });
  }
  if (!(await telephony.verifyWebhook(request, payload.raw))) {
    return Response.json({ error: "Invalid webhook signature" }, { status: 401 });
  }
  const body = (payload.data ?? {}) as Record<string, unknown>;
  const providerCallId = String(body["call_id"] ?? body["CallSid"] ?? "");
  if (!providerCallId) return Response.json({ error: "Missing call_id" }, { status: 400 });

  const sb = await db();
  const { data: call } = await sb.from("calls").select("*").eq("provider_call_id", providerCallId).maybeSingle();
  if (!call) return Response.json({ error: "Unknown call" }, { status: 404 });

  const { settings } = await loadRoutingConfig();
  if (!settings) {
    return telephony.buildCallResponse([{ type: "hangup", message: FALLBACK_HI }], { recordCall: false });
  }
  const recordCall = settings.recording_enabled;

  // 1. Caller speech → text (provider transcript, or our STT on an audio URL).
  let callerText = String(body["SpeechResult"] ?? body["speech_text"] ?? body["text"] ?? "").trim();
  const audioUrl = typeof body["audio_url"] === "string" ? body["audio_url"] : null;
  try {
    if (!callerText && audioUrl && audioUrl.startsWith("https://")) {
      const audio = await fetch(audioUrl);
      if (!audio.ok) throw new Error(`Audio fetch failed (${audio.status})`);
      const result = await getSpeechToTextService().transcribe(await audio.blob());
      callerText = result.text;
    }
  } catch (error) {
    console.error("STT failure", error);
    await sb.from("calls").update({ error_message: "Speech-to-text failed" }).eq("id", call.id);
  }

  if (!callerText) {
    const lang = (call.language as SupportedLanguage) ?? "hi";
    return telephony.buildCallResponse(
      [
        {
          type: "speak",
          text: lang === "en" ? "Sorry, I couldn't hear you. Could you please repeat?" : "माफ़ कीजिए, आपकी आवाज़ साफ़ नहीं आई। क्या आप दोबारा बता सकते हैं?",
          language: lang,
          expectReply: true,
        },
      ],
      { recordCall },
    );
  }

  const callerLang = detectLanguage(callerText);
  if (settings.transcript_enabled) {
    await sb.from("call_transcripts").insert({ call_id: call.id, speaker: "caller", text: callerText, language: callerLang });
  }

  // Max call duration guard.
  const elapsed = (Date.now() - new Date(call.start_time).getTime()) / 1000;
  if (elapsed > settings.max_call_duration) {
    const msg = callerLang === "en" ? "Thank you for calling SmartAds. Our team will get back to you. Goodbye." : "SmartAds में कॉल करने के लिए धन्यवाद। हमारी टीम आपसे संपर्क करेगी। नमस्ते।";
    await sb.from("call_transcripts").insert({ call_id: call.id, speaker: "ai", text: msg, language: callerLang });
    return telephony.buildCallResponse([{ type: "hangup", message: msg }], { recordCall });
  }

  const [{ data: history }, { data: knowledge }, { data: existingLead }] = await Promise.all([
    sb.from("call_transcripts").select("speaker,text,language").eq("call_id", call.id).order("timestamp"),
    sb.from("business_information").select("*").limit(1).maybeSingle(),
    sb.from("leads").select("*").eq("call_id", call.id).maybeSingle(),
  ]);

  const turns: ConversationTurn[] = (history ?? [])
    .slice(0, -1)
    .map((t) => ({ speaker: t.speaker === "caller" ? "caller" : "ai", text: t.text, language: t.language as SupportedLanguage }));
  const knownLead: CollectedLead = existingLead
    ? {
        name: existingLead.name,
        business_name: existingLead.business_name,
        business_category: existingLead.business_category,
        location: existingLead.location,
        advertising_requirement: existingLead.advertising_requirement,
        budget: existingLead.budget,
        preferred_callback_time: existingLead.preferred_callback_time,
      }
    : {};

  try {
    const ai = await getAiService().respond({
      systemPrompt: buildSystemPrompt(settings, knowledge),
      history: turns,
      callerText,
      knownLead,
      callerPhone: call.caller_phone,
      model: settings.llm_model,
    });

    if (settings.transcript_enabled) {
      await sb.from("call_transcripts").insert({ call_id: call.id, speaker: "ai", text: ai.reply, language: ai.language });
    }

    const merged: CollectedLead = { ...knownLead };
    for (const [k, v] of Object.entries(ai.lead)) if (v) merged[k as keyof CollectedLead] = v;
    const hasLeadData = Object.values(merged).some(Boolean);

    let leadId = existingLead?.id ?? null;
    if (settings.lead_collection_enabled && hasLeadData) {
      if (leadId) {
        await sb.from("leads").update(merged).eq("id", leadId);
      } else if (ai.leadReady || merged.name || merged.business_name) {
        const { data: lead } = await sb
          .from("leads")
          .insert({ ...merged, call_id: call.id, phone: call.caller_phone, source: "ai_call" })
          .select("id")
          .single();
        leadId = lead?.id ?? null;
      }
    }

    const callUpdate: TablesUpdate<"calls"> & Record<string, unknown> = { language: ai.language };
    if (ai.summary) callUpdate["summary"] = ai.summary;
    if (ai.outcome) callUpdate["outcome"] = ai.outcome;
    if (merged.name) callUpdate["caller_name"] = merged.name;
    if (leadId) callUpdate["lead_captured"] = true;

    if (settings.callback_enabled && (ai.callbackRequested || ai.humanRequested)) {
      const { data: existingFu } = await sb.from("follow_ups").select("id").eq("call_id", call.id).maybeSingle();
      const fu = {
        call_id: call.id,
        lead_id: leadId,
        customer_name: merged.name ?? null,
        business_name: merged.business_name ?? null,
        phone: call.caller_phone,
        callback_time: merged.preferred_callback_time ?? null,
        callback_date: getZonedNow(new Date(), DEFAULT_TIMEZONE).date,
      };
      if (existingFu) await sb.from("follow_ups").update(fu).eq("id", existingFu.id);
      else await sb.from("follow_ups").insert(fu);
      callUpdate["follow_up_required"] = true;
    }
    await sb.from("calls").update(callUpdate as TablesUpdate<"calls">).eq("id", call.id);

    const actions: CallAction[] = [];
    if (ai.humanRequested && settings.human_transfer_enabled && settings.human_transfer_number) {
      actions.push({ type: "transfer", to: settings.human_transfer_number, message: ai.reply });
      await sb.from("calls").update({ routing_type: "human", outcome: "human_requested" }).eq("id", call.id);
    } else if (ai.endCall) {
      actions.push({ type: "hangup", message: ai.reply });
    } else {
      actions.push({ type: "speak", text: ai.reply, language: ai.language, expectReply: true });
    }
    return telephony.buildCallResponse(actions, { recordCall });
  } catch (error) {
    console.error("AI turn failure", error);
    const message =
      error instanceof ProviderNotConfiguredError ? "AI provider not configured" : error instanceof Error ? error.message : "AI failure";
    await sb.from("calls").update({ error_message: message, outcome: "technical_failure", follow_up_required: true }).eq("id", call.id);
    const { data: existingFu } = await sb.from("follow_ups").select("id").eq("call_id", call.id).maybeSingle();
    if (!existingFu) {
      await sb.from("follow_ups").insert({ call_id: call.id, phone: call.caller_phone, notes: "AI could not continue the call — please call back." });
    }
    const text = callerLang === "en" ? FALLBACK_EN : FALLBACK_HI;
    return telephony.buildCallResponse([{ type: "hangup", message: text }], { recordCall });
  }
}

/* ------------------------------ Status updates ---------------------------- */

export async function handleCallStatus(request: Request): Promise<Response> {
  const telephony = getTelephonyService();
  let payload: { raw: string; data: unknown };
  try {
    payload = await readPayload(request);
  } catch {
    return Response.json({ error: "Invalid payload" }, { status: 400 });
  }
  if (!(await telephony.verifyWebhook(request, payload.raw))) {
    return Response.json({ error: "Invalid webhook signature" }, { status: 401 });
  }
  const event = telephony.parseCallStatus(payload.data);
  const sb = await db();
  const { data: call } = await sb
    .from("calls")
    .select("id,outcome,start_time,routing_type")
    .eq("provider_call_id", event.providerCallId)
    .maybeSingle();
  if (!call) return Response.json({ error: "Unknown call" }, { status: 404 });

  const { settings } = await loadRoutingConfig();
  const update: TablesUpdate<"calls"> & Record<string, unknown> = {};
  const terminal = ["completed", "failed", "no_answer", "busy"].includes(event.status);
  update["status"] = event.status === "answered" ? "in_progress" : event.status;
  if (terminal) {
    update["end_time"] = new Date().toISOString();
    update["duration"] =
      event.durationSeconds ?? Math.max(0, Math.round((Date.now() - new Date(call.start_time).getTime()) / 1000));
    if (!call.outcome) {
      update["outcome"] = event.status === "completed" ? "caller_disconnected" : "technical_failure";
    }
    if (event.status === "no_answer" || event.status === "busy") update["status"] = "missed";
  }
  if (event.recordingUrl && settings?.recording_enabled) update["recording_url"] = event.recordingUrl;
  await sb.from("calls").update(update as TablesUpdate<"calls">).eq("id", call.id);
  return Response.json({ ok: true });
}

/* ------------------------------ External transcript ----------------------- */

export async function handleTranscript(request: Request): Promise<Response> {
  const telephony = getTelephonyService();
  let payload: { raw: string; data: unknown };
  try {
    payload = await readPayload(request);
  } catch {
    return Response.json({ error: "Invalid payload" }, { status: 400 });
  }
  if (!(await telephony.verifyWebhook(request, payload.raw))) {
    return Response.json({ error: "Invalid webhook signature" }, { status: 401 });
  }
  const body = (payload.data ?? {}) as Record<string, unknown>;
  const providerCallId = String(body["call_id"] ?? "");
  const entries = Array.isArray(body["entries"]) ? body["entries"] : [body];
  const sb = await db();
  const { data: call } = await sb.from("calls").select("id").eq("provider_call_id", providerCallId).maybeSingle();
  if (!call) return Response.json({ error: "Unknown call" }, { status: 404 });

  const rows = entries
    .map((e) => e as Record<string, unknown>)
    .filter((e) => typeof e["text"] === "string" && (e["speaker"] === "caller" || e["speaker"] === "ai"))
    .slice(0, 200)
    .map((e) => ({
      call_id: call.id,
      speaker: String(e["speaker"]),
      text: String(e["text"]).slice(0, 4000),
      language: ["hi", "hinglish", "en"].includes(String(e["language"])) ? String(e["language"]) : detectLanguage(String(e["text"])),
      timestamp: typeof e["timestamp"] === "string" ? e["timestamp"] : new Date().toISOString(),
    }));
  if (!rows.length) return Response.json({ error: "No valid transcript entries" }, { status: 400 });
  const { error } = await sb.from("call_transcripts").insert(rows);
  if (error) return Response.json({ error: "Database error" }, { status: 500 });
  return Response.json({ ok: true, inserted: rows.length });
}

export function webhookErrorResponse(error: unknown): Response {
  console.error("webhook failure", error);
  const message = error instanceof Error && /Missing webhook field|Invalid webhook/.test(error.message) ? error.message : "Internal error";
  const status = message === "Internal error" ? 500 : 400;
  return Response.json({ error: message }, { status });
}

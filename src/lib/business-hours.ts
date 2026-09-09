/**
 * Pure, dependency-free business-hour + routing logic.
 *
 * This module is intentionally free of database and network access so it can be
 * unit tested. The backend is the ONLY place routing is decided; the frontend
 * never computes routing.
 */

export const DEFAULT_TIMEZONE = "Asia/Kolkata";

export type RoutingType = "human" | "ai" | "voicemail";

export interface WorkingHourRow {
  day_of_week: number; // 0 = Sunday ... 6 = Saturday
  is_open: boolean;
  open_time: string; // "HH:MM" or "HH:MM:SS"
  close_time: string; // "HH:MM" or "HH:MM:SS"
  timezone: string;
  ai_after_hours_enabled: boolean;
}

export interface HolidayRow {
  name: string;
  holiday_date: string; // "YYYY-MM-DD"
  ai_enabled: boolean;
  human_unavailable: boolean;
}

export interface ZonedNow {
  /** "YYYY-MM-DD" in the target timezone */
  date: string;
  /** 0 = Sunday ... 6 = Saturday, in the target timezone */
  dayOfWeek: number;
  /** minutes since midnight in the target timezone */
  minutes: number;
  /** "HH:MM" in the target timezone */
  time: string;
}

const WEEKDAY_INDEX: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

/** Resolve a UTC instant into calendar fields for a given IANA timezone. */
export function getZonedNow(at: Date = new Date(), timeZone = DEFAULT_TIMEZONE): ZonedNow {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const parts = formatter.formatToParts(at);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";

  const year = get("year");
  const month = get("month");
  const day = get("day");
  // Intl can return "24" for midnight with hour12: false.
  const hour = get("hour") === "24" ? 0 : Number(get("hour"));
  const minute = Number(get("minute"));

  return {
    date: `${year}-${month}-${day}`,
    dayOfWeek: WEEKDAY_INDEX[get("weekday")] ?? 0,
    minutes: hour * 60 + minute,
    time: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
  };
}

/** "18:00" / "18:00:00" -> 1080 */
export function parseTimeToMinutes(value: string): number {
  const [hours = "0", minutes = "0"] = value.split(":");
  return Number(hours) * 60 + Number(minutes);
}

export interface RoutingDecision {
  routing: RoutingType;
  isBusinessOpen: boolean;
  reason: string;
  timezone: string;
  localDate: string;
  localTime: string;
  dayOfWeek: number;
  holidayName: string | null;
  aiEnabled: boolean;
}

export interface RoutingInput {
  at?: Date;
  workingHours: WorkingHourRow[];
  holidays: HolidayRow[];
  /** Global AI Voice Agent kill switch from ai_settings. */
  aiEnabled: boolean;
  timezone?: string;
}

/**
 * Decide who answers an incoming call.
 *
 * Rules (all evaluated in the configured timezone, Asia/Kolkata by default):
 *  - Holiday matching today: the holiday row decides (team unavailable? AI enabled?).
 *  - Day marked closed, or current time outside open/close: AI answers when enabled.
 *  - Otherwise: the human team answers.
 *  - If AI should answer but AI is disabled, calls fall back to voicemail.
 */
export function decideRouting(input: RoutingInput): RoutingDecision {
  const timezone = input.timezone ?? input.workingHours[0]?.timezone ?? DEFAULT_TIMEZONE;
  const now = getZonedNow(input.at ?? new Date(), timezone);

  const base = {
    timezone,
    localDate: now.date,
    localTime: now.time,
    dayOfWeek: now.dayOfWeek,
    aiEnabled: input.aiEnabled,
  };

  const holiday = input.holidays.find((h) => h.holiday_date === now.date) ?? null;

  if (holiday) {
    const aiAnswers = holiday.human_unavailable && holiday.ai_enabled && input.aiEnabled;
    if (holiday.human_unavailable) {
      return {
        ...base,
        holidayName: holiday.name,
        isBusinessOpen: false,
        routing: aiAnswers ? "ai" : "voicemail",
        reason: aiAnswers
          ? `Holiday (${holiday.name}) — AI Voice Agent answering`
          : `Holiday (${holiday.name}) — team unavailable and AI answering is off`,
      };
    }
    return {
      ...base,
      holidayName: holiday.name,
      isBusinessOpen: true,
      routing: "human",
      reason: `Holiday (${holiday.name}) — team still available`,
    };
  }

  const schedule = input.workingHours.find((row) => row.day_of_week === now.dayOfWeek);

  if (!schedule || !schedule.is_open) {
    const aiAnswers = (schedule?.ai_after_hours_enabled ?? true) && input.aiEnabled;
    return {
      ...base,
      holidayName: null,
      isBusinessOpen: false,
      routing: aiAnswers ? "ai" : "voicemail",
      reason: aiAnswers
        ? "Closed day — AI Voice Agent answering"
        : "Closed day — AI answering is off",
    };
  }

  const open = parseTimeToMinutes(schedule.open_time);
  const close = parseTimeToMinutes(schedule.close_time);
  const isOpen = now.minutes >= open && now.minutes < close;

  if (isOpen) {
    return {
      ...base,
      holidayName: null,
      isBusinessOpen: true,
      routing: "human",
      reason: `Business hours (${schedule.open_time.slice(0, 5)}–${schedule.close_time.slice(0, 5)}) — routing to the SmartAds team`,
    };
  }

  const aiAnswers = schedule.ai_after_hours_enabled && input.aiEnabled;
  return {
    ...base,
    holidayName: null,
    isBusinessOpen: false,
    routing: aiAnswers ? "ai" : "voicemail",
    reason: aiAnswers
      ? "Outside business hours — AI Voice Agent answering"
      : "Outside business hours — AI answering is off",
  };
}

export const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

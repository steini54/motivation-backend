export const languages = {
  de: "Deutsch",
  it: "Italienisch",
  fr: "Französisch",
  en: "Englisch",
} as const;

export type Language = keyof typeof languages;
export type AudioFormat = "m4a" | "webm" | "ogg" | "mp4";
export type Recording = { audioBase64: string; format: AudioFormat };
export type LanguagePair = {
  sourceLanguage: Language;
  targetLanguage: Language;
};
export type TranslationRequest = LanguagePair & (
  { mode: "text"; text: string } | ({ mode: "voice" } & Recording)
);
export type TranslationResult = LanguagePair & {
  sourceText: string;
  translation: string;
  sprechschrift: string;
};

export type PartnerLanguage = Exclude<Language, "de">;
export type AccessSummary = {
  remaining: Record<PartnerLanguage, number>;
  subscribed: boolean;
  hasBilling: boolean;
  nativeBillingEnabled?: boolean;
  nativeSubscribed?: boolean;
  price: { amount: number; currency: string; interval: "day" | "week" | "month" | "year"; count: number } | null;
};

export const MAX_TEXT_LENGTH = 500;
export const MAX_AUDIO_BYTES = 2 * 1024 * 1024;
export const MAX_RECORD_SECONDS = 30;

const productionApiUrl = "https://velyx-api-production.up.railway.app";
const configuredApiUrl = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, "");
const apiUrl = configuredApiUrl && (__DEV__ || configuredApiUrl.startsWith("https://"))
  ? configuredApiUrl
  : productionApiUrl;

const errors: Record<string, string> = {
  empty_text: "Gib einen kurzen Satz ein.",
  text_too_long: "Dein Satz ist zu lang. Kürze ihn bitte.",
  invalid_pair: "Wähle Deutsch und Italienisch, Französisch oder Englisch.",
  invalid_audio: "Die Aufnahme konnte nicht gelesen werden. Sprich den Satz noch einmal.",
  no_speech: "Es wurde keine Sprache erkannt. Sprich den Satz noch einmal.",
  payload_too_large: "Die Aufnahme ist zu groß. Versuche es mit einem kürzeren Satz.",
  provider_unconfigured: "Der Übersetzungsdienst ist noch nicht eingerichtet.",
  provider_busy: "Der Übersetzungsdienst ist ausgelastet. Versuche es gleich noch einmal.",
  network: "Die Verbindung ist fehlgeschlagen. Prüfe sie und versuche es erneut.",
  timeout: "Die Übersetzung dauert zu lange. Versuche es erneut.",
};

export class TranslationError extends Error {
  constructor(readonly code: string) {
    super(errors[code] || "Die Übersetzung ist gerade nicht möglich. Versuche es erneut.");
  }
}

async function apiRequest(endpoint: string, method: "POST" | "GET", accessToken?: string, body?: object, timeout = 60_000) {
  if (!apiUrl) throw new TranslationError("provider_unconfigured");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(`${apiUrl}${endpoint}`, {
      method,
      headers: {
        "X-VELYX-Guest": await getGuestKey(),
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: body && JSON.stringify(body),
      signal: controller.signal,
    });
    const result = await response.json().catch(() => null);
    if (!response.ok) throw new TranslationError(result?.error?.code || "server_error");
    return result;
  } catch (error) {
    if (error instanceof TranslationError) throw error;
    throw new TranslationError(controller.signal.aborted ? "timeout" : "network");
  } finally {
    clearTimeout(timer);
  }
}
import { getGuestKey } from "./trialStorage";


export async function translate(request: TranslationRequest, accessToken?: string): Promise<TranslationResult> {
  const result = await apiRequest("/v1/translate", "POST", accessToken, request);
  if (
    result?.sourceLanguage !== request.sourceLanguage ||
    result?.targetLanguage !== request.targetLanguage ||
    ![result?.sourceText, result?.translation, result?.sprechschrift]
      .every((value) => typeof value === "string" && value.trim())
  ) throw new TranslationError("invalid_result");
  return result;
}

export function getAccessSummary(accessToken?: string): Promise<AccessSummary> {
  return apiRequest("/v1/access", "GET", accessToken, undefined, 15_000);
}

export async function getBillingLink(kind: "checkout" | "portal", accessToken: string) {
  const result = await apiRequest(`/v1/billing/${kind}`, "POST", accessToken);
  const url = new URL(result?.url);
  const expectedHost = kind === "checkout" ? "checkout.stripe.com" : "billing.stripe.com";
  if (url.protocol !== "https:" || url.hostname !== expectedHost) throw new TranslationError("billing_unavailable");
  return url.href;
}
